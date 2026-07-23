import initSqlJs, { Database as SqlJsDatabase, SqlValue } from 'sql.js';
import path from 'path';
import fs from 'fs';
import { config } from './index';
import logger from './logger';

let db: SqlJsDatabase;
let dbPath: string;
let isInMemory: boolean;

function saveDatabase(): void {
  if (isInMemory) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}

class DatabaseWrapper {
  private db: SqlJsDatabase;

  constructor(database: SqlJsDatabase) {
    this.db = database;
  }

  exec(sql: string): void {
    this.db.exec(sql);
    saveDatabase();
  }

  pragma(_pragma: string): void {
    try {
      this.db.run(`PRAGMA ${_pragma}`);
    } catch {
      // pragma may not be supported in sql.js
    }
  }

  prepare(sql: string) {
    const dbInstance = this.db;
    return {
      all(...params: unknown[]) {
        const stmt = dbInstance.prepare(sql);
        stmt.bind(params as SqlValue[]);
        const results: Record<string, unknown>[] = [];
        while (stmt.step()) {
          results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
      },
      get(...params: unknown[]) {
        const stmt = dbInstance.prepare(sql);
        stmt.bind(params as SqlValue[]);
        let result: Record<string, unknown> | undefined;
        if (stmt.step()) {
          result = stmt.getAsObject();
        }
        stmt.free();
        return result;
      },
      run(...params: unknown[]) {
        dbInstance.run(sql, params as SqlValue[]);
        const lastId = dbInstance.exec('SELECT last_insert_rowid() as id')[0]?.values[0][0];
        const changes = dbInstance.getRowsModified();
        saveDatabase();
        return { lastInsertRowid: lastId as number, changes };
      },
    };
  }

  close(): void {
    saveDatabase();
    this.db.close();
  }
}

let wrapper: DatabaseWrapper;

export async function initDB(): Promise<DatabaseWrapper> {
  const SQL = await initSqlJs();
  dbPath = path.resolve(config.database.path);
  isInMemory = config.database.path === ':memory:';

  if (!isInMemory && fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  wrapper = new DatabaseWrapper(db);
  return wrapper;
}

export function getDb(): DatabaseWrapper {
  if (!wrapper) {
    throw new Error('Database not initialized. Call initDB() first.');
  }
  return wrapper;
}

export function initializeDatabase(): void {
  logger.info('Initializing database...');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'staff' CHECK(role IN ('admin', 'staff')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- =============================================
    -- ERP TABLES
    -- =============================================

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      unit TEXT NOT NULL DEFAULT 'pcs',
      unit_price REAL NOT NULL DEFAULT 0,
      vat_rate REAL NOT NULL DEFAULT 15,
      description TEXT,
      party_id INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (party_id) REFERENCES parties(id)
    );

    CREATE TABLE IF NOT EXISTS product_meals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      meal_type TEXT NOT NULL CHECK(meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
      quantity REAL NOT NULL DEFAULT 0,
      unit_price REAL NOT NULL DEFAULT 0,
      delivered_quantity REAL NOT NULL DEFAULT 0,
      description TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS parties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'both' CHECK(type IN ('supplier', 'customer', 'both')),
      contact_person TEXT,
      email TEXT,
      phone TEXT,
      address TEXT,
      has_agreement INTEGER DEFAULT 0,
      agreement_type TEXT DEFAULT NULL,
      agreement_start_date TEXT DEFAULT NULL,
      agreement_end_date TEXT DEFAULT NULL,
      agreement_value REAL DEFAULT NULL,
      agreement_notes TEXT DEFAULT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS rfqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rfq_number TEXT NOT NULL UNIQUE,
      party_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'pending', 'sent', 'quoted', 'cancelled')),
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (party_id) REFERENCES parties(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS rfq_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rfq_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity REAL NOT NULL,
      unit_price REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (rfq_id) REFERENCES rfqs(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS quotations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_number TEXT NOT NULL UNIQUE,
      rfq_id INTEGER NOT NULL,
      party_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'sent', 'accepted', 'rejected')),
      total_amount REAL NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (rfq_id) REFERENCES rfqs(id),
      FOREIGN KEY (party_id) REFERENCES parties(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS quotation_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quotation_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity REAL NOT NULL,
      unit_price REAL NOT NULL,
      vat_rate REAL NOT NULL DEFAULT 15,
      total REAL NOT NULL,
      FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS purchase_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      po_number TEXT NOT NULL UNIQUE,
      quotation_id INTEGER NOT NULL,
      party_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      meal_type TEXT NOT NULL DEFAULT 'lunch' CHECK(meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'pending', 'confirmed', 'partially_delivered', 'fully_delivered', 'closed', 'cancelled')),
      total_amount REAL NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (quotation_id) REFERENCES quotations(id),
      FOREIGN KEY (party_id) REFERENCES parties(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS purchase_order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      po_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity REAL NOT NULL,
      unit_price REAL NOT NULL,
      delivered_quantity REAL NOT NULL DEFAULT 0,
      meal_type TEXT NOT NULL DEFAULT 'lunch' CHECK(meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
      FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      delivery_number TEXT NOT NULL UNIQUE,
      po_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'dispatched', 'delivered', 'cancelled')),
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (po_id) REFERENCES purchase_orders(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS delivery_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      delivery_id INTEGER NOT NULL,
      po_item_id INTEGER NOT NULL,
      quantity REAL NOT NULL,
      FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE,
      FOREIGN KEY (po_item_id) REFERENCES purchase_order_items(id)
    );

    CREATE TABLE IF NOT EXISTS challans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      challan_number TEXT NOT NULL UNIQUE,
      delivery_id INTEGER,
      po_id INTEGER,
      product_id INTEGER,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      address TEXT,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'pending', 'dispatched', 'confirmed', 'cancelled')),
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (delivery_id) REFERENCES deliveries(id),
      FOREIGN KEY (po_id) REFERENCES purchase_orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS challan_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      challan_id INTEGER NOT NULL,
      po_item_id INTEGER,
      product_meal_id INTEGER,
      quantity REAL NOT NULL,
      FOREIGN KEY (challan_id) REFERENCES challans(id) ON DELETE CASCADE,
      FOREIGN KEY (po_item_id) REFERENCES purchase_order_items(id),
      FOREIGN KEY (product_meal_id) REFERENCES product_meals(id)
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL UNIQUE,
      party_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'sent', 'paid', 'partially_paid', 'overdue', 'cancelled')),
      subtotal REAL NOT NULL DEFAULT 0,
      total_vat REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL DEFAULT 0,
      amount_paid REAL NOT NULL DEFAULT 0,
      amount_due REAL NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (party_id) REFERENCES parties(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity REAL NOT NULL,
      unit_price REAL NOT NULL,
      vat_rate REAL NOT NULL,
      vat_amount REAL NOT NULL,
      total REAL NOT NULL,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS invoice_challans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL,
      challan_id INTEGER NOT NULL,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
      FOREIGN KEY (challan_id) REFERENCES challans(id)
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      payment_number TEXT NOT NULL UNIQUE,
      invoice_id INTEGER NOT NULL,
      party_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      method TEXT NOT NULL DEFAULT 'cash' CHECK(method IN ('cash', 'bank_transfer', 'cheque', 'card')),
      date TEXT NOT NULL,
      reference TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (invoice_id) REFERENCES invoices(id),
      FOREIGN KEY (party_id) REFERENCES parties(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Migration: add meal_type to existing purchase_orders if missing
  try {
    db.exec("ALTER TABLE purchase_orders ADD COLUMN meal_type TEXT NOT NULL DEFAULT 'lunch'");
  } catch { /* column already exists */ }

  // Migration: add meal_type to existing purchase_order_items if missing
  try {
    db.exec("ALTER TABLE purchase_order_items ADD COLUMN meal_type TEXT NOT NULL DEFAULT 'lunch'");
  } catch { /* column already exists */ }

  // Migration: add party_id to existing products if missing
  try {
    db.exec("ALTER TABLE products ADD COLUMN party_id INTEGER REFERENCES parties(id)");
  } catch { /* column already exists */ }

  // Migration: add description to existing product_meals if missing
  try {
    db.exec("ALTER TABLE product_meals ADD COLUMN description TEXT");
  } catch { /* column already exists */ }

  // Migration: add agreement fields to existing parties if missing
  try { db.exec("ALTER TABLE parties ADD COLUMN has_agreement INTEGER DEFAULT 0"); } catch { /* column already exists */ }
  try { db.exec("ALTER TABLE parties ADD COLUMN agreement_type TEXT DEFAULT NULL"); } catch { /* column already exists */ }
  try { db.exec("ALTER TABLE parties ADD COLUMN agreement_start_date TEXT DEFAULT NULL"); } catch { /* column already exists */ }
  try { db.exec("ALTER TABLE parties ADD COLUMN agreement_end_date TEXT DEFAULT NULL"); } catch { /* column already exists */ }
  try { db.exec("ALTER TABLE parties ADD COLUMN agreement_value REAL DEFAULT NULL"); } catch { /* column already exists */ }
  try { db.exec("ALTER TABLE parties ADD COLUMN agreement_notes TEXT DEFAULT NULL"); } catch { /* column already exists */ }

  // Migration: add delivered_quantity to existing product_meals if missing
  try { db.exec("ALTER TABLE product_meals ADD COLUMN delivered_quantity REAL NOT NULL DEFAULT 0"); } catch { /* column already exists */ }

  // Migration: add customer_po_number to existing products if missing
  try { db.exec("ALTER TABLE products ADD COLUMN customer_po_number TEXT"); } catch { /* column already exists */ }

  // Migration: add address and product_id to existing challans if missing
  try { db.exec("ALTER TABLE challans ADD COLUMN address TEXT"); } catch { /* column already exists */ }
  try { db.exec("ALTER TABLE challans ADD COLUMN product_id INTEGER REFERENCES products(id)"); } catch { /* column already exists */ }
  try { db.exec("ALTER TABLE challan_items ADD COLUMN product_meal_id INTEGER REFERENCES product_meals(id)"); } catch { /* column already exists */ }

  // Migration: recreate challans/challan_items to fix NOT NULL constraints
  // SQLite ALTER TABLE can't change constraints, so we must drop and recreate
  try {
    try { db.exec("DROP TABLE IF EXISTS challan_items_new"); } catch {}
    try { db.exec("DROP TABLE IF EXISTS challans_new"); } catch {}

    const tableCheck = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='challans'");
    if (tableCheck.length > 0 && tableCheck[0].values.length > 0) {
      const existingChallans = db.exec("SELECT * FROM challans");
      const chRows = existingChallans.length > 0 ? existingChallans[0] : null;
      const chCols = chRows ? chRows.columns : [];

      const existingChallanItems = db.exec("SELECT * FROM challan_items");
      const ciRows = existingChallanItems.length > 0 ? existingChallanItems[0] : null;
      const ciCols = ciRows ? ciRows.columns : [];

      db.exec("DROP TABLE IF EXISTS challan_items");
      db.exec("DROP TABLE IF EXISTS challans");

      db.exec(`CREATE TABLE challans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        challan_number TEXT NOT NULL UNIQUE,
        delivery_id INTEGER,
        po_id INTEGER,
        product_id INTEGER,
        user_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        address TEXT,
        status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'pending', 'dispatched', 'confirmed', 'cancelled')),
        notes TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (delivery_id) REFERENCES deliveries(id),
        FOREIGN KEY (po_id) REFERENCES purchase_orders(id),
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )`);

      db.exec(`CREATE TABLE challan_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        challan_id INTEGER NOT NULL,
        po_item_id INTEGER,
        product_meal_id INTEGER,
        quantity REAL NOT NULL,
        FOREIGN KEY (challan_id) REFERENCES challans(id) ON DELETE CASCADE,
        FOREIGN KEY (po_item_id) REFERENCES purchase_order_items(id),
        FOREIGN KEY (product_meal_id) REFERENCES product_meals(id)
      )`);

      if (chRows && chRows.values.length > 0) {
        const cols = chCols.join(', ');
        const placeholders = chCols.map(() => '?').join(', ');
        for (const row of chRows.values) {
          try { db.run(`INSERT INTO challans (${cols}) VALUES (${placeholders})`, row); } catch {}
        }
        logger.info(`Migration: recreated challans table, restored ${chRows.values.length} rows`);
      }

      if (ciRows && ciRows.values.length > 0) {
        const cols = ciCols.join(', ');
        const placeholders = ciCols.map(() => '?').join(', ');
        for (const row of ciRows.values) {
          try { db.run(`INSERT INTO challan_items (${cols}) VALUES (${placeholders})`, row); } catch {}
        }
        logger.info(`Migration: recreated challan_items table, restored ${ciRows.values.length} rows`);
      }
    }
  } catch (e) { logger.warn('Challans migration error:', e); }

  // Backfill: restore missing challan_items from product_meals for challans with product_id
  try {
    const result = db.exec(`
      SELECT c.id, c.product_id FROM challans c
      LEFT JOIN challan_items ci ON ci.challan_id = c.id
      WHERE c.product_id IS NOT NULL AND ci.id IS NULL
    `);
    const rows = result.length > 0 ? result[0] : null;
    if (rows && rows.values.length > 0) {
      let backfilled = 0;
      for (const row of rows.values) {
        const challanId = row[0] as number;
        const productId = row[1] as number;
        const mealsResult = db.exec(`SELECT id, delivered_quantity FROM product_meals WHERE product_id = ${productId} AND delivered_quantity > 0`);
        if (mealsResult.length > 0) {
          for (const meal of mealsResult[0].values) {
            const mealId = meal[0] as number;
            const qty = meal[1] as number;
            try {
              db.run(`INSERT INTO challan_items (challan_id, product_meal_id, quantity) VALUES (?, ?, ?)`, [challanId, mealId, qty]);
              backfilled++;
            } catch {}
          }
        }
      }
      if (backfilled > 0) {
        logger.info(`Migration: backfilled ${backfilled} missing challan_items from product_meals`);
      }
    }
  } catch (e) { logger.warn('Challan items backfill error:', e); }

  // Migration: recreate deliveries and delivery_items to support products flow
  // po_id becomes nullable, product_id added, delivery_items gets product_meal_id
  try {
    const tableCheck = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='deliveries'");
    if (tableCheck.length > 0 && tableCheck[0].values.length > 0) {
      const existingDeliveries = db.exec("SELECT * FROM deliveries");
      const dRows = existingDeliveries.length > 0 ? existingDeliveries[0] : null;
      const dCols = dRows ? dRows.columns : [];

      // Save existing delivery_items
      const existingItems = db.exec("SELECT * FROM delivery_items");
      const diRows = existingItems.length > 0 ? existingItems[0] : null;
      const diCols = diRows ? diRows.columns : [];

      db.exec("DROP TABLE IF EXISTS delivery_items");
      db.exec("DROP TABLE IF EXISTS deliveries");

      db.exec(`CREATE TABLE deliveries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        delivery_number TEXT NOT NULL UNIQUE,
        po_id INTEGER,
        product_id INTEGER,
        user_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'dispatched', 'delivered', 'cancelled')),
        notes TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (po_id) REFERENCES purchase_orders(id),
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )`);

      db.exec(`CREATE TABLE delivery_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        delivery_id INTEGER NOT NULL,
        po_item_id INTEGER,
        product_meal_id INTEGER,
        quantity REAL NOT NULL,
        FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE,
        FOREIGN KEY (po_item_id) REFERENCES purchase_order_items(id),
        FOREIGN KEY (product_meal_id) REFERENCES product_meals(id)
      )`);

      if (dRows && dRows.values.length > 0) {
        for (const row of dRows.values) {
          try {
            db.run('INSERT INTO deliveries (id, delivery_number, po_id, product_id, user_id, date, status, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [row[0], row[1], row[2] || null, row[3] || null, row[4], row[5], row[6], row[7], row[8], row[9]]);
          } catch {}
        }
        logger.info(`Migration: recreated deliveries table, restored ${dRows.values.length} rows`);
      }

      if (diRows && diRows.values.length > 0) {
        for (const row of diRows.values) {
          try {
            db.run('INSERT INTO delivery_items (id, delivery_id, po_item_id, product_meal_id, quantity) VALUES (?, ?, ?, ?, ?)',
              [row[0], row[1], row[2] || null, row[3] || null, row[4]]);
          } catch {}
        }
        logger.info(`Migration: recreated delivery_items table, restored ${diRows.values.length} rows`);
      }
    }
  } catch (e) { logger.warn('Delivery migration error:', e); }

  saveDatabase();
  logger.info('Database initialized successfully.');
}

export default { initDB, getDb, initializeDatabase };
