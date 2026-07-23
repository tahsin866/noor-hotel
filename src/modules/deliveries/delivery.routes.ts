import { Router } from 'express';
import { DeliveryController } from './delivery.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createDeliverySchema, updateDeliverySchema } from './delivery.validation';

const router = Router();
router.use(authenticate);
router.get('/', DeliveryController.getAll);
router.get('/:id', DeliveryController.getById);
router.post('/', validate(createDeliverySchema), DeliveryController.create);
router.patch('/:id/status', validate(updateDeliverySchema), DeliveryController.updateStatus);

export default router;
