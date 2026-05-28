import { Router } from 'express';
import * as expertController from '../controllers/expert.controller';
import { authMiddleware, requireRole } from '../middlewares/auth.middleware';
import { UserRole } from '@prisma/client';

const router = Router();

router.get('/pending', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.getPendingFossils);
router.put('/fossils/:id/approve', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.approveFossil);
router.put('/fossils/:id/reject', authMiddleware, requireRole(['EXPERTO', 'SUPER_ADMIN']), expertController.rejectFossil);

export default router;
