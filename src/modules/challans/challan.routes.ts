import { Router } from 'express';
import { ChallanController } from './challan.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createChallanSchema, updateChallanSchema } from './challan.validation';

const router = Router();
router.use(authenticate);
router.get('/', ChallanController.getAll);
router.get('/:id', ChallanController.getById);
router.post('/', validate(createChallanSchema), ChallanController.create);
router.patch('/:id/status', validate(updateChallanSchema), ChallanController.updateStatus);

export default router;
