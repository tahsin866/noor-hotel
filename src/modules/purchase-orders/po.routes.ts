import { Router } from 'express';
import { PoController } from './po.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createPoSchema, updatePoSchema } from './po.validation';

const router = Router();
router.use(authenticate);
router.get('/', PoController.getAll);
router.get('/:id', PoController.getById);
router.post('/', validate(createPoSchema), PoController.create);
router.patch('/:id/status', validate(updatePoSchema), PoController.updateStatus);

export default router;
