import { Router } from 'express';
import { PaymentController } from './payment.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createPaymentSchema } from './payment.validation';

const router = Router();
router.use(authenticate);
router.get('/', PaymentController.getAll);
router.get('/:id', PaymentController.getById);
router.post('/', validate(createPaymentSchema), PaymentController.create);

export default router;
