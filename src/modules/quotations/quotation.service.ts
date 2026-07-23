import { QuotationModel } from './quotation.model';
const model = new QuotationModel();

export class QuotationService {
  getAll(page: number, limit: number, status?: string) { return model.findAll(page, limit, status); }
  getById(id: number) { const r = model.findById(id); if (!r) throw new Error('Quotation not found'); return r; }
  create(data: Parameters<QuotationModel['create']>[0]) { return model.create(data); }
  updateStatus(id: number, status: string) { return model.updateStatus(id, status); }
}
