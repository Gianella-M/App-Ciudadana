import { Response, Request } from 'express';
import * as fossilService from '../services/fossil.service';
import { AuthRequest } from '../middlewares/auth.middleware';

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

    const filenames = files.map((f) => f.filename);
    const fossil = await fossilService.createFossil(req.userId!, data, filenames);
    res.status(201).json({ success: true, data: fossil });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getFossils = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 10;
    const result = await fossilService.getFossils(page, pageSize);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFossilById = async (req: Request, res: Response) => {
  try {
    const fossil = await fossilService.getFossilById(req.params.id);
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

export const getMyFossils = async (req: AuthRequest, res: Response) => {
  try {
    const fossils = await fossilService.getMyFossils(req.userId!);
    res.json({ success: true, data: fossils });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFossil = async (req: Request, res: Response) => {
  try {
    const fossil = await fossilService.updateFossil(req.params.id, req.body);
    res.json({ success: true, data: fossil });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteFossil = async (req: Request, res: Response) => {
  try {
    await fossilService.deleteFossil(req.params.id);
    res.json({ success: true, message: 'Fósil eliminado correctamente' });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};
