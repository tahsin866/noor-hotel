import { Router } from 'express';
import { RfqController } from './rfq.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createRfqSchema, updateRfqSchema } from './rfq.validation';

const router = Router();
router.use(authenticate);
router.get('/', RfqController.getAll);
router.get('/:id', RfqController.getById);
router.post('/', validate(createRfqSchema), RfqController.create);
router.patch('/:id/status', validate(updateRfqSchema), RfqController.updateStatus);

export default router;
