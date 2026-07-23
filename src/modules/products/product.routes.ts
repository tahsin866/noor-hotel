import { Router } from 'express';
import { ProductController } from './product.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createProductSchema, updateProductSchema } from './product.validation';

const router = Router();
router.use(authenticate);
router.get('/export', ProductController.exportExcel);
router.post('/import', ProductController.importExcel);
router.get('/', ProductController.getAll);
router.get('/:id', ProductController.getById);
router.post('/', validate(createProductSchema), ProductController.create);
router.put('/:id', validate(updateProductSchema), ProductController.update);
router.delete('/:id', ProductController.delete);

export default router;
