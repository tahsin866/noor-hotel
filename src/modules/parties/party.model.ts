import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { Party } from '../../types/erp';

export class PartyModel {
  findAll(page = 1, limit = 10, type?: string) {
    const db = getDb();
    let where = 'WHERE 1=1';
    const params: unknown[] = [];
    if (type) { where += ' AND type = ?'; params.push(type); }
    const offset = (page - 1) * limit;
    const items = db.prepare(`SELECT * FROM parties ${where} ORDER BY name LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as Party[];
    const countRow = db.prepare(`SELECT COUNT(*) as total FROM parties ${where}`).get(...params) as { total: number };
    return { items, total: countRow.total };
  }

  findById(id: number) { return getDb().prepare('SELECT * FROM parties WHERE id = ?').get(id) as unknown as Party | undefined; }

  create(data: Omit<Party, 'id' | 'created_at' | 'updated_at'>) {
    const result = getDb().prepare('INSERT INTO parties (name, type, contact_person, email, phone, address, has_agreement, agreement_type, agreement_start_date, agreement_end_date, agreement_value, agreement_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      data.name, data.type, data.contact_person || null, data.email || null, data.phone || null, data.address || null,
      data.has_agreement || 0, data.agreement_type || null, data.agreement_start_date || null, data.agreement_end_date || null, data.agreement_value || null, data.agreement_notes || null
    );
    return this.findById(result.lastInsertRowid)!;
  }

  update(id: number, data: Record<string, unknown>) {
    const item = this.findById(id); if (!item) throw ApiError.notFound('Party not found');
    const fields: string[] = []; const values: unknown[] = [];
    for (const [key, val] of Object.entries(data)) { if (val !== undefined) { fields.push(`${key} = ?`); values.push(val); } }
    if (fields.length === 0) return item;
    fields.push("updated_at = datetime('now')"); values.push(id);
    getDb().prepare(`UPDATE parties SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id)!;
  }

  delete(id: number) {
    const item = this.findById(id); if (!item) throw ApiError.notFound('Party not found');
    getDb().prepare('DELETE FROM parties WHERE id = ?').run(id); return item;
  }
}
