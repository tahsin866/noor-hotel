import { Request, Response, NextFunction } from 'express';
import { QuotationService } from './quotation.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { AuthRequest } from '../../types';

const svc = new QuotationService();

export class QuotationController {
  static async getAll(req: Request, res: Response, next: NextFunction) {
    try { const { page, limit, status } = req.query as any; const r = svc.getAll(parseInt(page) || 1, parseInt(limit) || 10, status); ApiResponse.paginated(res, r.items, r.total, parseInt(page) || 1, parseInt(limit) || 10); } catch (e) { next(e); }
  }
  static async getById(req: Request, res: Response, next: NextFunction) {
    try { ApiResponse.success(res, svc.getById(parseInt(String(req.params.id)))); } catch (e) { next(e); }
  }
  static async create(req: AuthRequest, res: Response, next: NextFunction) {
    try { ApiResponse.created(res, svc.create({ ...req.body, user_id: req.user!.userId })); } catch (e) { next(e); }
  }
  static async updateStatus(req: Request, res: Response, next: NextFunction) {
    try { ApiResponse.success(res, svc.updateStatus(parseInt(String(req.params.id)), req.body.status)); } catch (e) { next(e); }
  }
}
