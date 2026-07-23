import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { Invoice, InvoiceItem, InvoiceChallan, InvoiceWithItems } from '../../types/erp';
import { nextNumber, calculateVAT } from '../../utils/helpers';

export class InvoiceModel {
  findAll(page = 1, limit = 10, status?: string, partyId?: number, dateFrom?: string, dateTo?: string) {
    const db = getDb();
    let where = 'WHERE 1=1'; const params: unknown[] = [];
    if (status) { where += ' AND i.status = ?'; params.push(status); }
    if (partyId) { where += ' AND i.party_id = ?'; params.push(partyId); }
    if (dateFrom) { where += ' AND i.date >= ?'; params.push(dateFrom); }
    if (dateTo) { where += ' AND i.date <= ?'; params.push(dateTo); }
    const offset = (page - 1) * limit;
    const items = db.prepare(`SELECT i.*, p.name as party_name FROM invoices i JOIN parties p ON i.party_id = p.id ${where} ORDER BY i.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as (Invoice & { party_name: string })[];
    const countRow = db.prepare(`SELECT COUNT(*) as total FROM invoices i ${where}`).get(...params) as { total: number };
    return { items, total: countRow.total };
  }

  findById(id: number) {
    const inv = getDb().prepare('SELECT i.*, p.name as party_name FROM invoices i JOIN parties p ON i.party_id = p.id WHERE i.id = ?').get(id) as unknown as (Invoice & { party_name: string }) | undefined;
    if (!inv) return undefined;
    const items = getDb().prepare('SELECT ii.*, pr.name as product_name, pr.code as product_code FROM invoice_items ii JOIN products pr ON ii.product_id = pr.id WHERE ii.invoice_id = ?').all(id) as unknown as (InvoiceItem & { product_name: string; product_code: string })[];
    const challans = getDb().prepare(`
      SELECT ic.*, c.challan_number, c.date as challan_date, c.status as challan_status, c.address, c.notes as challan_notes,
        po.po_number, pr.name as product_name, pa.name as party_name
      FROM invoice_challans ic
      JOIN challans c ON ic.challan_id = c.id
      LEFT JOIN purchase_orders po ON c.po_id = po.id
      LEFT JOIN products pr ON c.product_id = pr.id
      LEFT JOIN parties pa ON pr.party_id = pa.id
      WHERE ic.invoice_id = ?
    `).all(id) as unknown as (InvoiceChallan & { challan_number: string; challan_date: string; challan_status: string; address: string; challan_notes: string; po_number: string | null; product_name: string | null; party_name: string | null })[];
    return { ...inv, items, challans };
  }

  create(data: { party_id: number; user_id: number; date: string; due_date: string; challan_ids: number[]; notes?: string }) {
    const db = getDb();

    // Validate all challans exist and are confirmed, belong to same party
    let partyId: number | null = null;
    const challanData: { id: number; po_id: number }[] = [];

    for (const chId of data.challan_ids) {
      const ch = db.prepare(`
        SELECT c.*, po.party_id as po_party_id, pa.id as product_party_id
        FROM challans c
        LEFT JOIN purchase_orders po ON c.po_id = po.id
        LEFT JOIN products pr ON c.product_id = pr.id
        LEFT JOIN parties pa ON pr.party_id = pa.id
        WHERE c.id = ?
      `).get(chId) as { status: string; po_id: number | null; po_party_id: number | null; product_party_id: number | null } | undefined;
      if (!ch) throw ApiError.notFound(`Challan ${chId} not found`);
      if (!['dispatched', 'confirmed'].includes(ch.status)) throw ApiError.badRequest(`Challan ${chId} must be dispatched before invoicing`);
      const chPartyId = ch.po_party_id ?? ch.product_party_id;
      if (chPartyId === null) throw ApiError.badRequest(`Challan ${chId} has no associated party`);
      if (partyId === null) partyId = chPartyId;
      if (chPartyId !== partyId) throw ApiError.badRequest('All challans must belong to the same party');
      challanData.push({ id: chId, po_id: ch.po_id ?? 0 });
    }

    // Check no duplicate challans
    for (const chId of data.challan_ids) {
      const existing = db.prepare('SELECT id FROM invoice_challans WHERE challan_id = ?').get(chId);
      if (existing) throw ApiError.badRequest(`Challan ${chId} is already invoiced`);
    }

    const invoiceNumber = nextNumber('INV', 'invoices');

    // Aggregate items from all challans (one-time data entry principle)
    const itemMap = new Map<number, { product_id: number; quantity: number; unit_price: number; vat_rate: number }>();
    for (const chData of challanData) {
      const chItems = db.prepare(`
        SELECT ci.*,
          COALESCE(poi.unit_price, pm.unit_price) as unit_price,
          COALESCE(poi.product_id, pr.id) as product_id
        FROM challan_items ci
        LEFT JOIN purchase_order_items poi ON ci.po_item_id = poi.id
        LEFT JOIN product_meals pm ON ci.product_meal_id = pm.id
        LEFT JOIN products pr ON pm.product_id = pr.id
        WHERE ci.challan_id = ?
      `).all(chData.id) as { product_id: number; quantity: number; unit_price: number }[];

      for (const ci of chItems) {
        const product = db.prepare('SELECT * FROM products WHERE id = ?').get(ci.product_id) as { vat_rate: number } | undefined;
        const vatRate = product?.vat_rate ?? 15;
        const existing = itemMap.get(ci.product_id);
        if (existing) {
          existing.quantity += ci.quantity;
        } else {
          itemMap.set(ci.product_id, { product_id: ci.product_id, quantity: ci.quantity, unit_price: ci.unit_price, vat_rate: vatRate });
        }
      }
    }

    let subtotal = 0;
    let totalVat = 0;

    const invItems: { product_id: number; quantity: number; unit_price: number; vat_rate: number; vat_amount: number; total: number }[] = [];
    for (const [, item] of itemMap) {
      const lineSubtotal = item.quantity * item.unit_price;
      const vatAmount = calculateVAT(lineSubtotal, item.vat_rate);
      const lineTotal = lineSubtotal + vatAmount;
      subtotal += lineSubtotal;
      totalVat += vatAmount;
      invItems.push({ ...item, vat_amount: vatAmount, total: lineTotal });
    }

    const totalAmount = subtotal + totalVat;

    const result = db.prepare('INSERT INTO invoices (invoice_number, party_id, user_id, date, due_date, subtotal, total_vat, total_amount, amount_paid, amount_due, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)').run(invoiceNumber, data.party_id, data.user_id, data.date, data.due_date, subtotal, totalVat, totalAmount, totalAmount, data.notes || null);
    const invId = result.lastInsertRowid;

    for (const item of invItems) {
      db.prepare('INSERT INTO invoice_items (invoice_id, product_id, quantity, unit_price, vat_rate, vat_amount, total) VALUES (?, ?, ?, ?, ?, ?, ?)').run(invId, item.product_id, item.quantity, item.unit_price, item.vat_rate, item.vat_amount, item.total);
    }

    for (const chId of data.challan_ids) {
      db.prepare('INSERT INTO invoice_challans (invoice_id, challan_id) VALUES (?, ?)').run(invId, chId);
    }

    return this.findById(invId)!;
  }

  updateStatus(id: number, status: string) {
    const inv = this.findById(id); if (!inv) throw ApiError.notFound('Invoice not found');
    getDb().prepare("UPDATE invoices SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    return this.findById(id)!;
  }
}
