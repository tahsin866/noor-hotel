import { InvoiceModel } from './invoice.model';
const model = new InvoiceModel();

export class InvoiceService {
  getAll(page: number, limit: number, status?: string, partyId?: number, dateFrom?: string, dateTo?: string) { return model.findAll(page, limit, status, partyId, dateFrom, dateTo); }
  getById(id: number) { const r = model.findById(id); if (!r) throw new Error('Invoice not found'); return r; }
  create(data: Parameters<InvoiceModel['create']>[0]) { return model.create(data); }
  updateStatus(id: number, status: string) { return model.updateStatus(id, status); }
}
