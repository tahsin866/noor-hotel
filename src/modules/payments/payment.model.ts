import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { Payment } from '../../types/erp';
import { nextNumber } from '../../utils/helpers';

export class PaymentModel {
  findAll(page = 1, limit = 10, invoiceId?: number) {
    const db = getDb();
    let where = 'WHERE 1=1'; const params: unknown[] = [];
    if (invoiceId) { where += ' AND pay.invoice_id = ?'; params.push(invoiceId); }
    const offset = (page - 1) * limit;
    const items = db.prepare(`SELECT pay.*, p.name as party_name, inv.invoice_number FROM payments pay JOIN parties p ON pay.party_id = p.id JOIN invoices inv ON pay.invoice_id = inv.id ${where} ORDER BY pay.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as (Payment & { party_name: string; invoice_number: string })[];
    const countRow = db.prepare(`SELECT COUNT(*) as total FROM payments pay ${where}`).get(...params) as { total: number };
    return { items, total: countRow.total };
  }

  findById(id: number) {
    return getDb().prepare('SELECT pay.*, p.name as party_name, inv.invoice_number FROM payments pay JOIN parties p ON pay.party_id = p.id JOIN invoices inv ON pay.invoice_id = inv.id WHERE pay.id = ?').get(id) as unknown as (Payment & { party_name: string; invoice_number: string }) | undefined;
  }

  create(data: { invoice_id: number; party_id: number; user_id: number; amount: number; method: string; date: string; reference?: string | null; notes?: string | null }) {
    const db = getDb();
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(data.invoice_id) as { status: string; amount_due: number; party_id: number } | undefined;
    if (!invoice) throw ApiError.notFound('Invoice not found');
    if (invoice.status === 'cancelled') throw ApiError.badRequest('Invoice is cancelled');
    if (invoice.status === 'paid') throw ApiError.badRequest('Invoice is already fully paid');
    if (invoice.party_id !== data.party_id) throw ApiError.badRequest('Payment party does not match invoice party');
    if (data.amount > invoice.amount_due) throw ApiError.badRequest(`Amount exceeds due. Outstanding: ${invoice.amount_due}`);

    const paymentNumber = nextNumber('PAY', 'payments');
    const result = db.prepare('INSERT INTO payments (payment_number, invoice_id, party_id, user_id, amount, method, date, reference, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(paymentNumber, data.invoice_id, data.party_id, data.user_id, data.amount, data.method, data.date, data.reference || null, data.notes || null);

    // Real-time balance update
    const newPaid = (invoice.amount_due > 0 ? 0 : 0) + data.amount;
    db.prepare("UPDATE invoices SET amount_paid = amount_paid + ?, amount_due = amount_due - ?, updated_at = datetime('now') WHERE id = ?").run(data.amount, data.amount, data.invoice_id);

    const updatedInvoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(data.invoice_id) as { amount_due: number; total_amount: number };
    if (updatedInvoice.amount_due <= 0) {
      db.prepare("UPDATE invoices SET status = 'paid', updated_at = datetime('now') WHERE id = ?").run(data.invoice_id);
    } else {
      db.prepare("UPDATE invoices SET status = 'partially_paid', updated_at = datetime('now') WHERE id = ?").run(data.invoice_id);
    }

    return this.findById(result.lastInsertRowid)!;
  }
}
