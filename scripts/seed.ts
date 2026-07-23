import { initDB, initializeDatabase, getDb } from '../src/config/database';
import bcrypt from 'bcryptjs';

async function seed(): Promise<void> {
  await initDB();
  initializeDatabase();
  const db = getDb();

  // Seed admin user
  const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get('mohammod@noorhotel.com');
  if (!existingUser) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run('Mohammod', 'mohammod@noorhotel.com', hashedPassword, 'admin');
    console.log('Admin user created: mohammod@noorhotel.com / admin123');
  }

  // Seed sample products
  const existingProduct = db.prepare('SELECT * FROM products LIMIT 1').get();
  if (!existingProduct) {
    const products = [
      ['Office Chair', 'PRD-001', 'pcs', 5000, 15, 'Ergonomic office chair'],
      ['Desktop Computer', 'PRD-002', 'pcs', 45000, 15, 'Intel i5 desktop'],
      ['A4 Paper', 'PRD-003', 'ream', 350, 15, '80gsm A4 paper'],
      ['Printer Toner', 'PRD-004', 'pcs', 1200, 15, 'HP compatible toner'],
      ['Desk Lamp', 'PRD-005', 'pcs', 800, 15, 'LED desk lamp'],
    ];
    for (const p of products) {
      db.prepare('INSERT INTO products (name, code, unit, unit_price, vat_rate, description) VALUES (?, ?, ?, ?, ?, ?)').run(...p);
    }
    console.log('5 sample products created.');
  }

  // Seed sample parties
  const existingParty = db.prepare('SELECT * FROM parties LIMIT 1').get();
  if (!existingParty) {
    const parties = [
      ['Tech Supply BD', 'supplier', 'Rahim', 'rahim@techsupply.com', '+8801712345678', 'Dhaka, Bangladesh'],
      ['Office World', 'supplier', 'Kamal', 'kamal@officeworld.com', '+8801812345678', 'Chittagong, Bangladesh'],
      ['ABC Corporation', 'customer', 'Sara', 'sara@abccorp.com', '+8801912345678', 'Sylhet, Bangladesh'],
    ];
    for (const p of parties) {
      db.prepare('INSERT INTO parties (name, type, contact_person, email, phone, address) VALUES (?, ?, ?, ?, ?, ?)').run(...p);
    }
    console.log('3 sample parties created.');
  }

  console.log('\nSeed complete!');
  db.close();
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1); });
