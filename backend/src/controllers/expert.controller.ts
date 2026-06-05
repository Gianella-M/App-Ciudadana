import { Response } from 'express';
import * as fossilService from '../services/fossil.service';
import { AuthRequest } from '../middlewares/auth.middleware';

/**
 * WU2 + WU3 — expert.controller.
 *
 * WU2 changes:
 *   - Use `AuthRequest` (provides `req.userId` from auth middleware)
 *   - Pass `req.userId` as `expertId` to the service
 *   - Read `comment` from `req.body` (NOT `observations`)
 *   - reject returns 400 when comment is missing/empty (boundary check)
 *   - Service errors propagate as 400 with the thrown error message
 *   - NotFound errors (e.g. fossil does not exist) propagate as 404
 *
 * WU3 additions:
 *   - getStats: returns { pending, approved, rejected } from server-side
 *     Prisma counts (avoids client-side .filter() on paginated batches).
 *   - editFossil: edits one of the 7 whitelisted fields on a PENDIENTE
 *     fossil. Status is NOT writable.
 */

export const getPendingFossils = async (req: AuthRequest, res: Response) => {
  try {
    const fossils = await fossilService.getPendingFossils();
    res.json({ success: true, data: fossils });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFossilById = async (req: AuthRequest, res: Response) => {
  try {
    const fossil = await fossilService.getFossilById(req.params.id);
    res.json({ success: true, data: fossil });
  } catch (error: any) {
    const status = isNotFoundError(error) ? 404 : 400;
    res.status(status).json({ success: false, message: error.message });
  }
};

function isNotFoundError(error: any): boolean {
  const msg = error?.message ?? '';
  return (
    msg.includes('Record to update not found') ||
    msg.includes('Fósil no encontrado') ||
    msg.includes('No existe') ||
    msg.includes('not found')
  );
}

export const approveFossil = async (req: AuthRequest, res: Response) => {
  try {
    const { comment } = req.body;
    const fossil = await fossilService.approveFossil(
      req.params.id,
      req.userId as string,
      comment,
    );
    res.json({ success: true, data: fossil });
  } catch (error: any) {
    const status = isNotFoundError(error) ? 404 : 400;
    res.status(status).json({ success: false, message: error.message });
  }
};

export const rejectFossil = async (req: AuthRequest, res: Response) => {
  try {
    const { comment } = req.body;
    if (!comment || typeof comment !== 'string' || comment.trim() === '') {
      return res
        .status(400)
        .json({ success: false, message: 'Se requiere un comentario para rechazar un fósil' });
    }
    const fossil = await fossilService.rejectFossil(
      req.params.id,
      req.userId as string,
      comment,
    );
    res.json({ success: true, data: fossil });
  } catch (error: any) {
    const status = isNotFoundError(error) ? 404 : 400;
    res.status(status).json({ success: false, message: error.message });
  }
};

// =====================================================================
// WU3: new endpoints — getStats and editFossil
// =====================================================================

/**
 * GET /api/experts/stats
 *
 * Returns { pending, approved, rejected } counts from server-side
 * Prisma queries. The expert dashboard binds these directly to the
 * stat cards — no client-side .filter() allowed (per design.md).
 */
export const getStats = async (req: AuthRequest, res: Response) => {
  try {
    const stats = await fossilService.getStats();
    res.json({ success: true, data: stats });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * PUT /api/experts/fossils/:id
 *
 * Edits one or more of the 7 whitelisted fields on a PENDIENTE fossil.
 * Non-editable fields (status, userId, etc.) are stripped from req.body
 * before reaching the service.
 *
 * Error mapping:
 *   - 'Fósil no encontrado' / 'not found' → 404
 *   - 'Solo se pueden editar fósiles en estado PENDIENTE' → 400
 *   - any other service error → 400
 */
export const editFossil = async (req: AuthRequest, res: Response) => {
  try {
    const data = fossilService.extractEditableFields(req.body);
    const fossil = await fossilService.updateFossilByExpert(
      req.params.id,
      data,
    );
    res.json({ success: true, data: fossil });
  } catch (error: any) {
    const status = isNotFoundError(error) ? 404 : 400;
    res.status(status).json({ success: false, message: error.message });
  }
};
