import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { RFQ, RFQItem } from '../../types/erp';
import { nextNumber } from '../../utils/helpers';

export class RfqModel {
  findAll(page = 1, limit = 10, status?: string) {
    const db = getDb();
    let where = 'WHERE 1=1'; const params: unknown[] = [];
    if (status) { where += ' AND r.status = ?'; params.push(status); }
    const offset = (page - 1) * limit;
    const items = db.prepare(`SELECT r.*, p.name as party_name FROM rfqs r JOIN parties p ON r.party_id = p.id ${where} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as (RFQ & { party_name: string })[];
    const countRow = db.prepare(`SELECT COUNT(*) as total FROM rfqs r ${where}`).get(...params) as { total: number };
    return { items, total: countRow.total };
  }

  findById(id: number) {
    const rfq = getDb().prepare('SELECT r.*, p.name as party_name FROM rfqs r JOIN parties p ON r.party_id = p.id WHERE r.id = ?').get(id) as unknown as (RFQ & { party_name: string }) | undefined;
    if (!rfq) return undefined;
    const rfqItems = getDb().prepare('SELECT ri.*, pr.name as product_name, pr.code as product_code FROM rfq_items ri JOIN products pr ON ri.product_id = pr.id WHERE ri.rfq_id = ?').all(id) as unknown as (RFQItem & { product_name: string; product_code: string })[];
    return { ...rfq, items: rfqItems };
  }

  create(data: { party_id: number; user_id: number; date: string; notes?: string; items: { product_id: number; quantity: number; unit_price: number }[] }) {
    const db = getDb();
    const rfqNumber = nextNumber('RFQ', 'rfqs');
    const result = db.prepare('INSERT INTO rfqs (rfq_number, party_id, user_id, date, status, notes) VALUES (?, ?, ?, ?, ?, ?)').run(rfqNumber, data.party_id, data.user_id, data.date, 'draft', data.notes || null);
    const rfqId = result.lastInsertRowid;
    for (const item of data.items) {
      db.prepare('INSERT INTO rfq_items (rfq_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)').run(rfqId, item.product_id, item.quantity, item.unit_price);
    }
    return this.findById(rfqId)!;
  }

  updateStatus(id: number, status: string) {
    const rfq = this.findById(id); if (!rfq) throw ApiError.notFound('RFQ not found');
    getDb().prepare("UPDATE rfqs SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    return this.findById(id)!;
  }
}
