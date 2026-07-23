import { Router } from 'express';
import { InvoiceController } from './invoice.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createInvoiceSchema, updateInvoiceSchema } from './invoice.validation';

const router = Router();
router.use(authenticate);
router.get('/', InvoiceController.getAll);
router.get('/:id', InvoiceController.getById);
router.post('/', validate(createInvoiceSchema), InvoiceController.create);
router.patch('/:id/status', validate(updateInvoiceSchema), InvoiceController.updateStatus);

export default router;
