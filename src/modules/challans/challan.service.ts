import { ChallanModel } from './challan.model';
const model = new ChallanModel();

export class ChallanService {
  getAll(page: number, limit: number, status?: string) { return model.findAll(page, limit, status); }
  getById(id: number) { const r = model.findById(id); if (!r) throw new Error('Challan not found'); return r; }
  create(data: Parameters<ChallanModel['create']>[0]) { return model.create(data); }
  updateStatus(id: number, status: string) { return model.updateStatus(id, status); }
  findByPoId(poId: number) { return model.findByPoId(poId); }
}
