import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { authMiddleware, requireRole } from '../middlewares/auth.middleware';
import { UserRole } from '@prisma/client';

const router = Router();

router.get('/stats', authMiddleware, requireRole(['SUPER_ADMIN']), adminController.getStats);
router.get('/fossils/rejected', authMiddleware, requireRole(['SUPER_ADMIN']), adminController.getRejectedFossils);
router.get('/users', authMiddleware, requireRole(['SUPER_ADMIN']), adminController.getAllUsers);
router.post('/users', authMiddleware, requireRole(['SUPER_ADMIN']), adminController.createUser);
router.put('/users/:id/role', authMiddleware, requireRole(['SUPER_ADMIN']), adminController.updateUserRole);
router.put('/users/:id/active', authMiddleware, requireRole(['SUPER_ADMIN']), adminController.toggleUserActive);

export default router;
