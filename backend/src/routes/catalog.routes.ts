import { Router } from 'express';
import * as catalogController from '../controllers/catalog.controller';
import { authMiddleware, requireRole } from '../middlewares/auth.middleware';
import { UserRole } from '@prisma/client';

const router = Router();

// Public endpoints - for form dropdowns
router.get('/fossil-types/active', catalogController.getActiveFossilTypes);
router.get('/material-types/active', catalogController.getActiveMaterialTypes);
router.get('/place-types/active', catalogController.getActivePlaceTypes);
router.get('/building-relations/active', catalogController.getActiveBuildingRelations);

// Admin endpoints - for catalog management (SUPER_ADMIN only)
router.get('/fossil-types', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.getAllFossilTypes);
router.get('/fossil-types/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.getFossilTypeById);
router.post('/fossil-types', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.createFossilType);
router.put('/fossil-types/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.updateFossilType);
router.delete('/fossil-types/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.deleteFossilType);

router.get('/material-types', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.getAllMaterialTypes);
router.get('/material-types/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.getMaterialTypeById);
router.post('/material-types', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.createMaterialType);
router.put('/material-types/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.updateMaterialType);
router.delete('/material-types/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.deleteMaterialType);

router.get('/place-types', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.getAllPlaceTypes);
router.get('/place-types/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.getPlaceTypeById);
router.post('/place-types', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.createPlaceType);
router.put('/place-types/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.updatePlaceType);
router.delete('/place-types/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.deletePlaceType);

router.get('/building-relations', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.getAllBuildingRelations);
router.get('/building-relations/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.getBuildingRelationById);
router.post('/building-relations', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.createBuildingRelation);
router.put('/building-relations/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.updateBuildingRelation);
router.delete('/building-relations/:id', authMiddleware, requireRole(['SUPER_ADMIN']), catalogController.deleteBuildingRelation);

export default router;