import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { authMiddleware, requireRole } from '../middlewares/auth.middleware';
import { UserRole } from '@prisma/client';

const router = Router();

router.get('/stats', authMiddleware, requireRole(['SUPER_ADMIN']), adminController.getStats);
router.get('/users', authMiddleware, requireRole(['SUPER_ADMIN']), adminController.getAllUsers);
router.put('/users/:id/role', authMiddleware, requireRole(['SUPER_ADMIN']), adminController.updateUserRole);

export default router;
