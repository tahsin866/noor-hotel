import { Request, Response, NextFunction } from 'express';
import { ProductService } from './product.service';
import { ApiResponse } from '../../utils/ApiResponse';

const svc = new ProductService();

export class ProductController {
  static async getAll(req: Request, res: Response, next: NextFunction) {
    try { const { page, limit, search, status } = req.query as any; const r = svc.getAll(parseInt(page) || 1, parseInt(limit) || 10, search, status); ApiResponse.paginated(res, r.items, r.total, parseInt(page) || 1, parseInt(limit) || 10); } catch (e) { next(e); }
  }
  static async getById(req: Request, res: Response, next: NextFunction) {
    try { ApiResponse.success(res, svc.getById(parseInt(String(req.params.id)))); } catch (e) { next(e); }
  }
  static async create(req: Request, res: Response, next: NextFunction) {
    try { ApiResponse.created(res, svc.create(req.body)); } catch (e) { next(e); }
  }
  static async update(req: Request, res: Response, next: NextFunction) {
    try { ApiResponse.success(res, svc.update(parseInt(String(req.params.id)), req.body)); } catch (e) { next(e); }
  }
  static async delete(req: Request, res: Response, next: NextFunction) {
    try { svc.delete(parseInt(String(req.params.id))); ApiResponse.success(res, null, 'Deleted'); } catch (e) { next(e); }
  }
  static async exportExcel(_req: Request, res: Response, next: NextFunction) {
    try {
      const buffer = svc.exportExcel();
      res.setHeader('Content-Disposition', 'attachment; filename="products.xlsx"');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.send(buffer);
    } catch (e) { next(e); }
  }
  static async importExcel(req: Request, res: Response, next: NextFunction) {
    try { ApiResponse.success(res, svc.importExcel(req.body.rows || []), 'Import completed'); } catch (e) { next(e); }
  }
}
