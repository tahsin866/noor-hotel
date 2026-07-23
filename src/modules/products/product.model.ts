import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { Product, ProductMeal } from '../../types/erp';
import { nextNumber } from '../../utils/helpers';

export class ProductModel {
  findAll(page = 1, limit = 10, search?: string, status?: string) {
    const db = getDb();
    let where = 'WHERE 1=1';
    const params: unknown[] = [];
    if (search) { where += ' AND (p.name LIKE ? OR p.code LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    const havingExtra = status && status !== 'all' ? '' : '';
    if (status && status !== 'all') {
      if (status === 'pending') {
        where += ' AND COALESCE((SELECT SUM(pm.delivered_quantity) FROM product_meals pm WHERE pm.product_id = p.id),0) = 0';
      } else if (status === 'partial') {
        where += ' AND COALESCE((SELECT SUM(pm.delivered_quantity) FROM product_meals pm WHERE pm.product_id = p.id),0) > 0 AND COALESCE((SELECT SUM(pm.delivered_quantity) FROM product_meals pm WHERE pm.product_id = p.id),0) < COALESCE((SELECT SUM(pm.quantity) FROM product_meals pm WHERE pm.product_id = p.id),0)';
      } else if (status === 'delivered') {
        where += ' AND COALESCE((SELECT SUM(pm.delivered_quantity) FROM product_meals pm WHERE pm.product_id = p.id),0) > 0';
      }
    }
    const offset = (page - 1) * limit;
    const items = db.prepare(`
      SELECT p.*, pa.name as party_name,
        COALESCE((SELECT SUM(pm.quantity * pm.unit_price) FROM product_meals pm WHERE pm.product_id = p.id), 0) as meals_subtotal,
        COALESCE((SELECT SUM(pm.quantity) FROM product_meals pm WHERE pm.product_id = p.id), 0) as total_ordered,
        COALESCE((SELECT SUM(pm.delivered_quantity) FROM product_meals pm WHERE pm.product_id = p.id), 0) as total_delivered
      FROM products p LEFT JOIN parties pa ON p.party_id = pa.id ${where} ORDER BY p.name LIMIT ? OFFSET ?
    `).all(...params, limit, offset) as unknown as (Product & { party_name: string | null; meals_subtotal: number; total_ordered: number; total_delivered: number })[];
    const countRow = db.prepare(`SELECT COUNT(*) as total FROM products p LEFT JOIN parties pa ON p.party_id = pa.id ${where}`).get(...params) as { total: number };
    return { items, total: countRow.total };
  }

  findById(id: number) {
    const p = getDb().prepare(`
      SELECT p.*, pa.name as party_name,
        COALESCE((SELECT SUM(pm.quantity * pm.unit_price) FROM product_meals pm WHERE pm.product_id = p.id), 0) as meals_subtotal
      FROM products p LEFT JOIN parties pa ON p.party_id = pa.id WHERE p.id = ?
    `).get(id) as unknown as (Product & { party_name: string | null; meals_subtotal: number }) | undefined;
    if (!p) return undefined;
    const meals = getDb().prepare('SELECT * FROM product_meals WHERE product_id = ? ORDER BY id').all(id) as unknown as ProductMeal[];
    return { ...p, meals };
  }

  findByCode(code: string) {
    return getDb().prepare('SELECT * FROM products WHERE code = ?').get(code) as unknown as Product | undefined;
  }

  create(data: { name: string; code?: string; unit: string; unit_price: number; vat_rate: number; description?: string | null; customer_po_number?: string | null; party_id?: number | null; meals?: { meal_type: string; quantity: number; unit_price: number; description?: string }[] }) {
    const db = getDb();
    const code = data.code && data.code.trim() ? data.code.trim() : nextNumber('PRD', 'products');
    if (this.findByCode(code)) throw ApiError.conflict('Product code already exists');
    const result = db.prepare('INSERT INTO products (name, code, unit, unit_price, vat_rate, description, customer_po_number, party_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(data.name, code, data.unit, data.unit_price, data.vat_rate, data.description || null, data.customer_po_number || null, data.party_id || null);
    const productId = result.lastInsertRowid;

    if (data.meals && data.meals.length > 0) {
      for (const m of data.meals) {
        db.prepare('INSERT INTO product_meals (product_id, meal_type, quantity, unit_price, description) VALUES (?, ?, ?, ?, ?)').run(productId, m.meal_type, m.quantity, m.unit_price, m.description || null);
      }
    }

    return this.findById(productId)!;
  }

  update(id: number, data: Record<string, unknown>) {
    const item = this.findById(id);
    if (!item) throw ApiError.notFound('Product not found');
    const db = getDb();
    const meals = data.meals as { id?: number; meal_type: string; quantity: number; unit_price: number; description?: string }[] | undefined;
    const fields: string[] = []; const values: unknown[] = [];
    for (const [key, val] of Object.entries(data)) {
      if (key !== 'meals' && val !== undefined) { fields.push(`${key} = ?`); values.push(val); }
    }
    if (fields.length > 0) {
      fields.push("updated_at = datetime('now')"); values.push(id);
      db.prepare(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    }

    if (meals) {
      db.prepare('DELETE FROM product_meals WHERE product_id = ?').run(id);
      for (const m of meals) {
        db.prepare('INSERT INTO product_meals (product_id, meal_type, quantity, unit_price, description) VALUES (?, ?, ?, ?, ?)').run(id, m.meal_type, m.quantity, m.unit_price, m.description || null);
      }
    }

    return this.findById(id)!;
  }

  findAllAll() {
    return getDb().prepare('SELECT * FROM products ORDER BY name').all() as unknown as Product[];
  }

  bulkCreate(items: Omit<Product, 'id' | 'created_at' | 'updated_at'>[]) {
    let imported = 0;
    let skipped = 0;
    const errors: { row: number; message: string }[] = [];
    items.forEach((item, idx) => {
      const code = item.code && item.code.trim() ? item.code.trim() : nextNumber('PRD', 'products');
      if (this.findByCode(code)) { skipped++; return; }
      try {
        getDb().prepare('INSERT INTO products (name, code, unit, unit_price, vat_rate, description, customer_po_number, party_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(item.name, code, item.unit, item.unit_price, item.vat_rate, item.description || null, (item as any).customer_po_number || null, item.party_id || null);
        imported++;
      } catch (e: any) {
        errors.push({ row: idx + 1, message: e.message || 'Unknown error' });
      }
    });
    return { imported, skipped, errors };
  }

  delete(id: number) {
    const item = this.findById(id);
    if (!item) throw ApiError.notFound('Product not found');
    getDb().prepare('DELETE FROM products WHERE id = ?').run(id);
    return item;
  }
}
