import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { PurchaseOrder, PurchaseOrderItem } from '../../types/erp';
import { nextNumber } from '../../utils/helpers';

export class PoModel {
  findAll(page = 1, limit = 10, status?: string) {
    const db = getDb();
    let where = 'WHERE 1=1'; const params: unknown[] = [];
    if (status) { where += ' AND po.status = ?'; params.push(status); }
    const offset = (page - 1) * limit;
    const items = db.prepare(`SELECT po.*, p.name as party_name, q.quote_number, (SELECT COALESCE(SUM(quantity),0) FROM purchase_order_items WHERE po_id = po.id) as total_quantity FROM purchase_orders po JOIN parties p ON po.party_id = p.id JOIN quotations q ON po.quotation_id = q.id ${where} ORDER BY po.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as (PurchaseOrder & { party_name: string; quote_number: string; total_quantity: number })[];
    const countRow = db.prepare(`SELECT COUNT(*) as total FROM purchase_orders po ${where}`).get(...params) as { total: number };
    return { items, total: countRow.total };
  }

  findById(id: number) {
    const po = getDb().prepare('SELECT po.*, p.name as party_name, q.quote_number, (SELECT COALESCE(SUM(quantity),0) FROM purchase_order_items WHERE po_id = po.id) as total_quantity FROM purchase_orders po JOIN parties p ON po.party_id = p.id JOIN quotations q ON po.quotation_id = q.id WHERE po.id = ?').get(id) as unknown as (PurchaseOrder & { party_name: string; quote_number: string; total_quantity: number }) | undefined;
    if (!po) return undefined;
    const items = getDb().prepare('SELECT poi.*, pr.name as product_name, pr.code as product_code FROM purchase_order_items poi JOIN products pr ON poi.product_id = pr.id WHERE poi.po_id = ?').all(id) as unknown as (PurchaseOrderItem & { product_name: string; product_code: string })[];
    return { ...po, items };
  }

  create(data: { quotation_id: number; party_id: number; user_id: number; date: string; notes?: string; po_number?: string; items: { product_id: number; quantity: number; unit_price: number; meal_type?: string }[] }) {
    const db = getDb();
    const quote = db.prepare('SELECT * FROM quotations WHERE id = ?').get(data.quotation_id) as { status: string; total_amount: number } | undefined;
    if (!quote) throw ApiError.notFound('Quotation not found');
    if (quote.status !== 'accepted') throw ApiError.badRequest('PO requires an accepted Quotation');

    const poNumber = data.po_number && data.po_number.trim() ? data.po_number.trim() : nextNumber('PO', 'purchase_orders');
    const result = db.prepare('INSERT INTO purchase_orders (po_number, quotation_id, party_id, user_id, date, meal_type, total_amount, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(poNumber, data.quotation_id, data.party_id, data.user_id, data.date, 'lunch', quote.total_amount, 'draft', data.notes || null);
    const poId = result.lastInsertRowid;

    for (const qi of data.items) {
      db.prepare('INSERT INTO purchase_order_items (po_id, product_id, quantity, unit_price, delivered_quantity, meal_type) VALUES (?, ?, ?, ?, 0, ?)').run(poId, qi.product_id, qi.quantity, qi.unit_price, qi.meal_type || 'lunch');
    }

    return this.findById(poId)!;
  }

  updateStatus(id: number, status: string) {
    const po = this.findById(id); if (!po) throw ApiError.notFound('PO not found');
    getDb().prepare("UPDATE purchase_orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    return this.findById(id)!;
  }
}
