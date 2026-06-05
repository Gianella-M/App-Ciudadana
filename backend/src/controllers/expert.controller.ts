import { Response } from 'express';
import * as fossilService from '../services/fossil.service';
import { AuthRequest } from '../middlewares/auth.middleware';

/**
 * WU2 — expert.controller rewrite.
 *
 * Changes from pre-WU2:
 *   - Use `AuthRequest` (provides `req.userId` from auth middleware)
 *   - Pass `req.userId` as `expertId` to the service
 *   - Read `comment` from `req.body` (NOT `observations`)
 *   - reject returns 400 when comment is missing/empty (boundary check)
 *   - Service errors propagate as 400 with the thrown error message
 *   - NotFound errors (e.g. fossil does not exist) propagate as 404
 */

export const getPendingFossils = async (req: AuthRequest, res: Response) => {
  try {
    const fossils = await fossilService.getPendingFossils();
    res.json({ success: true, data: fossils });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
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
