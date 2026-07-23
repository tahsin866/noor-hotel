import { DeliveryModel } from './delivery.model';
const model = new DeliveryModel();

export class DeliveryService {
  getAll(page: number, limit: number, status?: string) { return model.findAll(page, limit, status); }
  getById(id: number) { const r = model.findById(id); if (!r) throw new Error('Delivery not found'); return r; }
  create(data: Parameters<DeliveryModel['create']>[0]) { return model.create(data); }
  updateStatus(id: number, status: string) { return model.updateStatus(id, status); }
}
