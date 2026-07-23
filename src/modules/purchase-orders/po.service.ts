import { PoModel } from './po.model';
const model = new PoModel();

export class PoService {
  getAll(page: number, limit: number, status?: string) { return model.findAll(page, limit, status); }
  getById(id: number) { const r = model.findById(id); if (!r) throw new Error('PO not found'); return r; }
  create(data: Parameters<PoModel['create']>[0]) { return model.create(data); }
  updateStatus(id: number, status: string) { return model.updateStatus(id, status); }
}
