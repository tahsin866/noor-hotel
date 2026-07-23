import { Router } from 'express';
import { PartyController } from './party.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createPartySchema, updatePartySchema } from './party.validation';

const router = Router();
router.use(authenticate);
router.get('/', PartyController.getAll);
router.get('/:id', PartyController.getById);
router.post('/', validate(createPartySchema), PartyController.create);
router.put('/:id', validate(updatePartySchema), PartyController.update);
router.delete('/:id', PartyController.delete);

export default router;
