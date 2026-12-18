import multer from 'multer';
import path from 'path';
import { Request } from 'express';

// Files are kept in memory (buffers) so the storage backend can be
// chosen per environment: Cloudinary when configured, local disk
// otherwise. See src/services/imageStorage.ts.
const storage = multer.memoryStorage();

const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Solo se permiten imágenes (JPEG, PNG, WebP)'));
  }
};

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter,
});

/**
 * Acepta hasta 5 imágenes por request, enviadas bajo el campo `images`.
 * Usado por el endpoint de creación de fósiles.
 */
export const uploadMultiple = upload.array('images', 5);
