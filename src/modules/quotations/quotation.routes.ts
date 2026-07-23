import { Router } from 'express';
import { QuotationController } from './quotation.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createQuotationSchema, updateQuotationSchema } from './quotation.validation';

const router = Router();
router.use(authenticate);
router.get('/', QuotationController.getAll);
router.get('/:id', QuotationController.getById);
router.post('/', validate(createQuotationSchema), QuotationController.create);
router.patch('/:id/status', validate(updateQuotationSchema), QuotationController.updateStatus);

export default router;
