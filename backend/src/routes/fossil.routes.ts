import { Router } from 'express';
import * as fossilController from '../controllers/fossil.controller';
import { authMiddleware, optionalAuthMiddleware } from '../middlewares/auth.middleware';
import { uploadMultiple } from '../middlewares/upload.middleware';

const router = Router();

router.post('/', authMiddleware, uploadMultiple, fossilController.createFossil);
router.get('/', optionalAuthMiddleware, fossilController.getFossils);
router.get('/approved', fossilController.getApprovedFossils);
router.get('/my', authMiddleware, fossilController.getMyFossils);
router.get('/:id', optionalAuthMiddleware, fossilController.getFossilById);
router.get('/:id/observations', optionalAuthMiddleware, fossilController.getFossilObservations);
router.put('/:id', authMiddleware, fossilController.updateFossil);
router.delete('/:id', authMiddleware, fossilController.deleteFossil);

export default router;
