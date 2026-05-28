import { Response } from 'express';
import * as fossilService from '../services/fossil.service';

export const getPendingFossils = async (req: Request, res: Response) => {
  try {
    const fossils = await fossilService.getPendingFossils();
    res.json({ success: true, data: fossils });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const approveFossil = async (req: Request, res: Response) => {
  try {
    const { observations } = req.body;
    const fossil = await fossilService.approveFossil(req.params.id, observations);
    res.json({ success: true, data: fossil });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const rejectFossil = async (req: Request, res: Response) => {
  try {
    const { observations } = req.body;
    if (!observations) {
      return res.status(400).json({ success: false, message: 'Se requieren observaciones para rechazar' });
    }
    const fossil = await fossilService.rejectFossil(req.params.id, observations);
    res.json({ success: true, data: fossil });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};
