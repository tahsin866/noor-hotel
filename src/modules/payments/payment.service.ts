import { PaymentModel } from './payment.model';
const model = new PaymentModel();

export class PaymentService {
  getAll(page: number, limit: number, invoiceId?: number) { return model.findAll(page, limit, invoiceId); }
  getById(id: number) { const r = model.findById(id); if (!r) throw new Error('Payment not found'); return r; }
  create(data: Parameters<PaymentModel['create']>[0]) { return model.create(data); }
}
