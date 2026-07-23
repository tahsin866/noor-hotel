import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { Challan, ChallanItem } from '../../types/erp';
import { nextNumber } from '../../utils/helpers';

export class ChallanModel {
  findAll(page = 1, limit = 10, status?: string) {
    const db = getDb();
    let where = 'WHERE 1=1'; const params: unknown[] = [];
    if (status) { where += ' AND c.status = ?'; params.push(status); }
    const offset = (page - 1) * limit;
    const items = db.prepare(`
      SELECT c.*, d.delivery_number, po.po_number, pr.name as product_name, pa.id as party_id, pa.name as party_name,
        COALESCE((SELECT SUM(ci.quantity * COALESCE(
          (SELECT COALESCE(poi.unit_price, 0) FROM purchase_order_items poi WHERE poi.id = ci.po_item_id),
          (SELECT COALESCE(pm2.unit_price, 0) FROM product_meals pm2 WHERE pm2.id = ci.product_meal_id),
          0
        )) FROM challan_items ci WHERE ci.challan_id = c.id), 0) as total_amount
      FROM challans c
      LEFT JOIN deliveries d ON c.delivery_id = d.id
      LEFT JOIN purchase_orders po ON c.po_id = po.id
      LEFT JOIN products pr ON c.product_id = pr.id
      LEFT JOIN parties pa ON pr.party_id = pa.id
      ${where} ORDER BY c.created_at DESC LIMIT ? OFFSET ?
    `).all(...params, limit, offset) as unknown as (Challan & { delivery_number?: string; po_number?: string; product_name?: string; party_id?: number; party_name?: string; total_amount: number })[];
    const countRow = db.prepare(`SELECT COUNT(*) as total FROM challans c ${where}`).get(...params) as { total: number };
    return { items, total: countRow.total };
  }

  findById(id: number) {
    const c = getDb().prepare(`
      SELECT c.*, d.delivery_number, po.po_number, pr.name as product_name, pa.name as party_name, pr.code as product_code
      FROM challans c
      LEFT JOIN deliveries d ON c.delivery_id = d.id
      LEFT JOIN purchase_orders po ON c.po_id = po.id
      LEFT JOIN products pr ON c.product_id = pr.id
      LEFT JOIN parties pa ON pr.party_id = pa.id
      WHERE c.id = ?
    `).get(id) as unknown as (Challan & { delivery_number?: string; po_number?: string; product_name?: string; party_name?: string; product_code?: string }) | undefined;
    if (!c) return undefined;

    const items = getDb().prepare(`
      SELECT ci.*, pr.name as product_name, pm.meal_type, pm.unit_price, pm.quantity as ordered_qty, pm.delivered_quantity
      FROM challan_items ci
      LEFT JOIN purchase_order_items poi ON ci.po_item_id = poi.id
      LEFT JOIN products pr ON (poi.product_id IS NOT NULL AND poi.product_id = pr.id) OR (ci.product_meal_id IS NOT NULL AND pr.id = (SELECT pm2.product_id FROM product_meals pm2 WHERE pm2.id = ci.product_meal_id))
      LEFT JOIN product_meals pm ON ci.product_meal_id = pm.id
      WHERE ci.challan_id = ?
    `).all(id) as unknown as (ChallanItem & { product_name?: string; meal_type?: string; unit_price?: number; ordered_qty?: number; delivered_quantity?: number })[];
    return { ...c, items };
  }

  create(data: { delivery_id?: number; product_id?: number; user_id: number; date: string; address?: string; notes?: string; items: { po_item_id?: number; product_meal_id?: number; quantity: number }[] }) {
    const db = getDb();
    const challanNumber = nextNumber('CHL', 'challans');

    let deliveryId = data.delivery_id || null;
    let poId = null;

    if (data.product_id) {
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(data.product_id) as { id: number } | undefined;
      if (!product) throw ApiError.notFound('Product (PO) not found');

      for (const item of data.items) {
        if (item.product_meal_id) {
          const meal = db.prepare('SELECT * FROM product_meals WHERE id = ? AND product_id = ?').get(item.product_meal_id, data.product_id) as { quantity: number; delivered_quantity: number } | undefined;
          if (!meal) throw ApiError.badRequest(`Meal item ${item.product_meal_id} not found in this PO`);
          const remaining = meal.quantity - meal.delivered_quantity;
          if (item.quantity > remaining) throw ApiError.badRequest(`Cannot deliver ${item.quantity}. Only ${remaining} remaining.`);
        }
      }
    } else if (data.delivery_id) {
      const delivery = db.prepare('SELECT * FROM deliveries WHERE id = ?').get(data.delivery_id) as { po_id: number; status: string } | undefined;
      if (!delivery) throw ApiError.notFound('Delivery not found');
      if (delivery.status === 'cancelled') throw ApiError.badRequest('Delivery is cancelled');
      poId = delivery.po_id;

      for (const item of data.items) {
        if (item.po_item_id) {
          const poItem = db.prepare('SELECT * FROM purchase_order_items WHERE id = ? AND po_id = ?').get(item.po_item_id, delivery.po_id) as { quantity: number; delivered_quantity: number } | undefined;
          if (!poItem) throw ApiError.badRequest(`PO item ${item.po_item_id} not found in this PO`);
          const remaining = poItem.quantity - poItem.delivered_quantity;
          if (item.quantity > remaining) throw ApiError.badRequest(`Cannot deliver ${item.quantity}. Only ${remaining} remaining.`);
        }
      }
    } else {
      throw ApiError.badRequest('Either delivery_id or product_id is required');
    }

    const result = db.prepare('INSERT INTO challans (challan_number, delivery_id, po_id, product_id, user_id, date, address, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      challanNumber, deliveryId, poId, data.product_id || null, data.user_id, data.date, data.address || null, 'draft', data.notes || null
    );
    const chId = result.lastInsertRowid;

    for (const item of data.items) {
      db.prepare('INSERT INTO challan_items (challan_id, po_item_id, product_meal_id, quantity) VALUES (?, ?, ?, ?)').run(
        chId, item.po_item_id || null, item.product_meal_id || null, item.quantity
      );

      if (item.product_meal_id) {
        db.prepare('UPDATE product_meals SET delivered_quantity = delivered_quantity + ? WHERE id = ?').run(item.quantity, item.product_meal_id);
      } else if (item.po_item_id) {
        db.prepare('UPDATE purchase_order_items SET delivered_quantity = delivered_quantity + ? WHERE id = ?').run(item.quantity, item.po_item_id);
      }
    }

    return this.findById(chId)!;
  }

  updateStatus(id: number, status: string) {
    const c = this.findById(id); if (!c) throw ApiError.notFound('Challan not found');
    getDb().prepare("UPDATE challans SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    return this.findById(id)!;
  }

  findByPoId(poId: number) {
    return getDb().prepare('SELECT * FROM challans WHERE po_id = ? AND status != ?').all(poId, 'cancelled') as unknown as Challan[];
  }
}
