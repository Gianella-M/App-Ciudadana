import { Router } from 'express';
import * as expertController from '../controllers/expert.controller';
import { authMiddleware, requireRole } from '../middlewares/auth.middleware';
import { UserRole } from '@prisma/client';

const router = Router();

router.get('/pending', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.getPendingFossils);
router.get('/fossils/:id', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.getFossilById);
router.put('/fossils/:id/approve', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.approveFossil);
router.put('/fossils/:id/reject', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.rejectFossil);
// WU3: new endpoints — server-side stats + expert edit
router.get('/stats', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.getStats);
router.put('/fossils/:id', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.editFossil);
// Expert observations — scientific notes, independent of validation.
// Reading goes through GET /fossils/:id/observations (public, role-filtered).
router.post('/fossils/:id/observations', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.createObservation);
router.put('/observations/:id', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.updateObservation);
router.put('/observations/:id/unpublish', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.unpublishObservation);

export default router;
