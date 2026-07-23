import { Request, Response, NextFunction } from 'express';
import { PaymentService } from './payment.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { AuthRequest } from '../../types';

const svc = new PaymentService();

export class PaymentController {
  static async getAll(req: Request, res: Response, next: NextFunction) {
    try { const { page, limit, invoice_id } = req.query as any; const r = svc.getAll(parseInt(page) || 1, parseInt(limit) || 10, invoice_id ? parseInt(invoice_id) : undefined); ApiResponse.paginated(res, r.items, r.total, parseInt(page) || 1, parseInt(limit) || 10); } catch (e) { next(e); }
  }
  static async getById(req: Request, res: Response, next: NextFunction) {
    try { ApiResponse.success(res, svc.getById(parseInt(String(req.params.id)))); } catch (e) { next(e); }
  }
  static async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const invoice = (await import('../../config/database')).getDb().prepare('SELECT * FROM invoices WHERE id = ?').get(req.body.invoice_id) as { party_id: number } | undefined;
      ApiResponse.created(res, svc.create({ ...req.body, party_id: invoice!.party_id, user_id: req.user!.userId }));
    } catch (e) { next(e); }
  }
}
