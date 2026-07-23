import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { Delivery, DeliveryItem } from '../../types/erp';
import { nextNumber } from '../../utils/helpers';

export class DeliveryModel {
  findAll(page = 1, limit = 10, status?: string) {
    const db = getDb();
    let where = 'WHERE 1=1'; const params: unknown[] = [];
    if (status) { where += ' AND d.status = ?'; params.push(status); }
    const offset = (page - 1) * limit;
    const items = db.prepare(`
      SELECT d.*, p.name as product_name, p.code as product_code, pr.name as party_name,
        (SELECT COUNT(*) FROM delivery_items di WHERE di.delivery_id = d.id) as item_count,
        (SELECT COALESCE(SUM(di.quantity), 0) FROM delivery_items di WHERE di.delivery_id = d.id) as total_qty,
        (SELECT GROUP_CONCAT(pm.meal_type || ': ' || di.quantity, ', ') FROM delivery_items di LEFT JOIN product_meals pm ON di.product_meal_id = pm.id WHERE di.delivery_id = d.id) as items_summary
      FROM deliveries d
      LEFT JOIN products p ON d.product_id = p.id
      LEFT JOIN parties pr ON p.party_id = pr.id
      ${where} ORDER BY d.created_at DESC LIMIT ? OFFSET ?
    `).all(...params, limit, offset) as unknown as (Delivery & { product_name?: string; product_code?: string; party_name?: string; item_count?: number; total_qty?: number; items_summary?: string })[];
    const countRow = db.prepare(`SELECT COUNT(*) as total FROM deliveries d ${where}`).get(...params) as { total: number };
    return { items, total: countRow.total };
  }

  findById(id: number) {
    const d = getDb().prepare(`
      SELECT d.*, p.name as product_name, p.code as product_code, pr.name as party_name
      FROM deliveries d
      LEFT JOIN products p ON d.product_id = p.id
      LEFT JOIN parties pr ON p.party_id = pr.id
      WHERE d.id = ?
    `).get(id) as unknown as (Delivery & { product_name?: string; product_code?: string; party_name?: string }) | undefined;
    if (!d) return undefined;
    const items = getDb().prepare(`
      SELECT di.*, pm.meal_type, pm.unit_price, pm.quantity as ordered_qty
      FROM delivery_items di
      LEFT JOIN product_meals pm ON di.product_meal_id = pm.id
      WHERE di.delivery_id = ?
    `).all(id) as unknown as (DeliveryItem & { product_name?: string; meal_type?: string; unit_price?: number; ordered_qty?: number })[];
    // Enrich with product names
    const enrichedItems = items.map(it => {
      if (it.product_meal_id) {
        const meal = getDb().prepare(`
          SELECT pr.name as product_name FROM product_meals pm
          JOIN products pr ON pm.product_id = pr.id
          WHERE pm.id = ?
        `).get(it.product_meal_id) as { product_name?: string } | undefined;
        return { ...it, product_name: meal?.product_name || '-' };
      }
      return it;
    });
    return { ...d, items: enrichedItems };
  }

  create(data: { product_id: number; user_id: number; date: string; notes?: string; items: { product_meal_id: number; quantity: number }[] }) {
    const db = getDb();
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(data.product_id) as { id: number } | undefined;
    if (!product) throw ApiError.notFound('Product (PO) not found');

    for (const item of data.items) {
      const meal = db.prepare('SELECT * FROM product_meals WHERE id = ? AND product_id = ?').get(item.product_meal_id, data.product_id) as { quantity: number; delivered_quantity: number } | undefined;
      if (!meal) throw ApiError.badRequest(`Meal item ${item.product_meal_id} not found in this PO`);
      const remaining = meal.quantity - meal.delivered_quantity;
      if (item.quantity > remaining) throw ApiError.badRequest(`Cannot deliver ${item.quantity}. Only ${remaining} remaining.`);
    }

    const deliveryNumber = nextNumber('DEL', 'deliveries');
    const result = db.prepare('INSERT INTO deliveries (delivery_number, product_id, user_id, date, notes) VALUES (?, ?, ?, ?, ?)').run(deliveryNumber, data.product_id, data.user_id, data.date, data.notes || null);
    const delId = result.lastInsertRowid;

    for (const item of data.items) {
      db.prepare('INSERT INTO delivery_items (delivery_id, product_meal_id, quantity) VALUES (?, ?, ?)').run(delId, item.product_meal_id, item.quantity);
      db.prepare('UPDATE product_meals SET delivered_quantity = delivered_quantity + ? WHERE id = ?').run(item.quantity, item.product_meal_id);
    }

    this.updateProductStatus(data.product_id);
    return this.findById(delId)!;
  }

  updateStatus(id: number, status: string) {
    const d = this.findById(id); if (!d) throw ApiError.notFound('Delivery not found');
    getDb().prepare("UPDATE deliveries SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    if (status === 'cancelled' && d.product_id) {
      const items = getDb().prepare('SELECT * FROM delivery_items WHERE delivery_id = ?').all(id) as { product_meal_id: number | null; quantity: number }[];
      for (const item of items) {
        if (item.product_meal_id) {
          getDb().prepare('UPDATE product_meals SET delivered_quantity = delivered_quantity - ? WHERE id = ?').run(item.quantity, item.product_meal_id);
        }
      }
      this.updateProductStatus(d.product_id);
    }
    return this.findById(id)!;
  }

  private updateProductStatus(productId: number) {
    const db = getDb();
    const meals = db.prepare('SELECT * FROM product_meals WHERE product_id = ?').all(productId) as { quantity: number; delivered_quantity: number }[];
    const allDelivered = meals.length > 0 && meals.every(i => i.delivered_quantity >= i.quantity);
    const anyDelivered = meals.some(i => i.delivered_quantity > 0);
    const newStatus = allDelivered ? 'delivered' : anyDelivered ? 'partial' : 'pending';
    db.prepare("UPDATE products SET updated_at = datetime('now') WHERE id = ?").run(productId);
  }
}
