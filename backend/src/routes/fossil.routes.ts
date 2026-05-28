import { Router } from 'express';
import * as fossilController from '../controllers/fossil.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { upload } from '../middlewares/upload.middleware';

const router = Router();

router.post('/', authMiddleware, upload.single('image'), fossilController.createFossil);
router.get('/', fossilController.getFossils);
router.get('/approved', fossilController.getApprovedFossils);
router.get('/my', authMiddleware, fossilController.getMyFossils);
router.get('/:id', fossilController.getFossilById);
router.put('/:id', authMiddleware, fossilController.updateFossil);
router.delete('/:id', authMiddleware, fossilController.deleteFossil);

export default router;
