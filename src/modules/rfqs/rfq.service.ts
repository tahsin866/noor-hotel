import { RfqModel } from './rfq.model';
const model = new RfqModel();

export class RfqService {
  getAll(page: number, limit: number, status?: string) { return model.findAll(page, limit, status); }
  getById(id: number) { const r = model.findById(id); if (!r) throw new Error('RFQ not found'); return r; }
  create(data: Parameters<RfqModel['create']>[0]) { return model.create(data); }
  updateStatus(id: number, status: string) { return model.updateStatus(id, status); }
}
