import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { Quotation, QuotationItem } from '../../types/erp';
import { nextNumber, calculateVAT } from '../../utils/helpers';

export class QuotationModel {
  findAll(page = 1, limit = 10, status?: string) {
    const db = getDb();
    let where = 'WHERE 1=1'; const params: unknown[] = [];
    if (status) { where += ' AND q.status = ?'; params.push(status); }
    const offset = (page - 1) * limit;
    const items = db.prepare(`SELECT q.*, p.name as party_name, r.rfq_number FROM quotations q JOIN parties p ON q.party_id = p.id JOIN rfqs r ON q.rfq_id = r.id ${where} ORDER BY q.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as (Quotation & { party_name: string; rfq_number: string })[];
    const countRow = db.prepare(`SELECT COUNT(*) as total FROM quotations q ${where}`).get(...params) as { total: number };
    return { items, total: countRow.total };
  }

  findById(id: number) {
    const q = getDb().prepare('SELECT q.*, p.name as party_name, r.rfq_number FROM quotations q JOIN parties p ON q.party_id = p.id JOIN rfqs r ON q.rfq_id = r.id WHERE q.id = ?').get(id) as unknown as (Quotation & { party_name: string; rfq_number: string }) | undefined;
    if (!q) return undefined;
    const items = getDb().prepare('SELECT qi.*, pr.name as product_name, pr.code as product_code FROM quotation_items qi JOIN products pr ON qi.product_id = pr.id WHERE qi.quotation_id = ?').all(id) as unknown as (QuotationItem & { product_name: string; product_code: string })[];
    return { ...q, items };
  }

  create(data: { rfq_id: number; party_id: number; user_id: number; date: string; notes?: string; items: { product_id: number; quantity: number; unit_price: number; vat_rate: number }[] }) {
    const db = getDb();
    const rfq = db.prepare('SELECT * FROM rfqs WHERE id = ?').get(data.rfq_id) as { status: string } | undefined;
    if (!rfq) throw ApiError.notFound('RFQ not found');
    if (rfq.status === 'cancelled') throw ApiError.badRequest('Cannot create quotation for cancelled RFQ');

    const quoteNumber = nextNumber('QUO', 'quotations');
    let totalAmount = 0;
    const itemData = data.items.map(item => {
      const lineTotal = item.quantity * item.unit_price;
      const vat = calculateVAT(lineTotal, item.vat_rate);
      totalAmount += lineTotal + vat;
      return { ...item, total: lineTotal + vat };
    });

    const result = db.prepare('INSERT INTO quotations (quote_number, rfq_id, party_id, user_id, date, total_amount, notes) VALUES (?, ?, ?, ?, ?, ?, ?)').run(quoteNumber, data.rfq_id, data.party_id, data.user_id, data.date, totalAmount, data.notes || null);
    const qId = result.lastInsertRowid;

    for (const item of itemData) {
      db.prepare('INSERT INTO quotation_items (quotation_id, product_id, quantity, unit_price, vat_rate, total) VALUES (?, ?, ?, ?, ?, ?)').run(qId, item.product_id, item.quantity, item.unit_price, item.vat_rate, item.total);
    }

    return this.findById(qId)!;
  }

  updateStatus(id: number, status: string) {
    const q = this.findById(id); if (!q) throw ApiError.notFound('Quotation not found');
    getDb().prepare("UPDATE quotations SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    if (status === 'accepted') {
      getDb().prepare("UPDATE rfqs SET status = 'quoted', updated_at = datetime('now') WHERE id = ?").run(q.rfq_id);
    }
    return this.findById(id)!;
  }
}
