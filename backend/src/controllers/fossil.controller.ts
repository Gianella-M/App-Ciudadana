import { Response, Request } from 'express';
import * as fossilService from '../services/fossil.service';
import * as observationService from '../services/observation.service';
import { AuthRequest } from '../middlewares/auth.middleware';
import { storeImages, discardImages } from '../services/imageStorage';
import { ApprovalStatus, UserRole } from '@prisma/client';

export const createFossil = async (req: AuthRequest, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, message: 'Se requiere al menos una imagen' });
    }

    const data = {
      ...req.body,
      latitude: parseFloat(req.body.latitude),
      longitude: parseFloat(req.body.longitude),
      internetConsultation: req.body.internetConsultation === 'true',
      consent: req.body.consent === 'true',
      // Handle catalog IDs
      fossilTypeId: req.body.fossilTypeId || undefined,
      materialTypeId: req.body.materialTypeId || undefined,
      placeTypeId: req.body.placeTypeId || undefined,
      buildingRelationId: req.body.buildingRelationId || undefined,
    };

    const imagePaths = await storeImages(files);
    let fossil;
    try {
      fossil = await fossilService.createFossil(req.userId!, data, imagePaths);
    } catch (error) {
      // The DB rejected the fossil after the images were already
      // uploaded — destroy the remote assets so they don't orphan.
      await discardImages(imagePaths);
      throw error;
    }
    res.status(201).json({ success: true, data: fossil });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const STAFF_ROLES: UserRole[] = [
  UserRole.EXPERTO,
  UserRole.SUPER_ADMIN,
  UserRole.OPERADOR,
];

export const getFossils = async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 10;
    // Rejected fossils are hidden from anonymous/citizen listings.
    // Staff roles (resolved from the optional JWT) still see them.
    const includeRejected = !!req.userRole && STAFF_ROLES.includes(req.userRole);
    const result = await fossilService.getFossils(page, pageSize, { includeRejected });
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFossilById = async (req: AuthRequest, res: Response) => {
  try {
    const fossil = await fossilService.getFossilById(req.params.id);
    // Rejected fossils are only visible to their owner and to staff.
    // Everyone else gets a 404 so the record's existence is not revealed.
    if (fossil.status === ApprovalStatus.RECHAZADO) {
      const isStaff = !!req.userRole && STAFF_ROLES.includes(req.userRole);
      const isOwner = !!req.userId && fossil.userId === req.userId;
      if (!isStaff && !isOwner) {
        return res.status(404).json({ success: false, message: 'Fósil no encontrado' });
      }
    }
    res.json({ success: true, data: fossil });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message });
  }
};

export const getApprovedFossils = async (req: Request, res: Response) => {
  try {
    const fossils = await fossilService.getApprovedFossils();
    res.json({ success: true, data: fossils });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * GET /api/fossils/:id/observations
 *
 * Public endpoint (optional auth). Returns the fossil's expert
 * observations ordered oldest-first. Anonymous users, CIUDADANO and
 * OPERADOR only receive `isPublic = true` records; EXPERTO and
 * SUPER_ADMIN receive all of them. The expert relation never includes
 * email — only id/firstName/lastName.
 */
export const getFossilObservations = async (req: AuthRequest, res: Response) => {
  try {
    const observations = await observationService.getFossilObservations(
      req.params.id,
      { userId: req.userId, role: req.userRole },
    );
    res.json({ success: true, data: observations });
  } catch (error: any) {
    const status = isNotFoundError(error) ? 404 : 500;
    res.status(status).json({ success: false, message: error.message });
  }
};

export const getMyFossils = async (req: AuthRequest, res: Response) => {
  try {
    const fossils = await fossilService.getMyFossils(req.userId!);
    res.json({ success: true, data: fossils });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

function isNotFoundError(error: any): boolean {
  const msg = error?.message ?? '';
  return msg.includes('no encontrado') || msg.includes('not found');
}

function isForbiddenError(error: any): boolean {
  return (error?.message ?? '').includes('permisos');
}

export const updateFossil = async (req: AuthRequest, res: Response) => {
  try {
    const data = fossilService.extractCitizenEditableFields(req.body);
    const fossil = await fossilService.updateFossil(req.params.id, data, {
      userId: req.userId as string,
      role: req.userRole,
    });
    res.json({ success: true, data: fossil });
  } catch (error: any) {
    const status = isNotFoundError(error) ? 404 : isForbiddenError(error) ? 403 : 400;
    res.status(status).json({ success: false, message: error.message });
  }
};

export const deleteFossil = async (req: AuthRequest, res: Response) => {
  try {
    await fossilService.deleteFossil(req.params.id, {
      userId: req.userId as string,
      role: req.userRole,
    });
    res.json({ success: true, message: 'Fósil eliminado correctamente' });
  } catch (error: any) {
    const status = isNotFoundError(error) ? 404 : isForbiddenError(error) ? 403 : 400;
    res.status(status).json({ success: false, message: error.message });
  }
};
