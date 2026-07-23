import { PartyModel } from './party.model';
const model = new PartyModel();

export class PartyService {
  getAll(page: number, limit: number, type?: string) { return model.findAll(page, limit, type); }
  getById(id: number) { const r = model.findById(id); if (!r) throw new Error('Party not found'); return r; }
  create(data: Parameters<PartyModel['create']>[0]) { return model.create(data); }
  update(id: number, data: Record<string, unknown>) { return model.update(id, data); }
  delete(id: number) { return model.delete(id); }
}
