import { Request, Response, NextFunction } from 'express';
import multer from 'multer';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack);

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Error de validación',
      error: err.message,
    });
  }

  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      message: 'No autorizado',
    });
  }

  // Multer errors: file too large, too many files, wrong mimetype
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Una o más imágenes superan el tamaño máximo de 5MB'
        : err.code === 'LIMIT_UNEXPECTED_FILE'
        ? 'Máximo 5 imágenes por fósil'
        : err.message;
    return res.status(400).json({ success: false, message });
  }

  res.status(500).json({
    success: false,
    message: 'Error interno del servidor',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
};

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada',
  });
};
