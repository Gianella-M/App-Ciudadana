export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): boolean => {
  return password.length >= 6;
};

export const validateCoordinates = (lat: number, lng: number): boolean => {
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
};

export const validateFile = (file: File): { valid: boolean; error?: string } => {
  const maxSize = 5 * 1024 * 1024; // 5MB
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: 'Solo se permiten imágenes JPEG, PNG o WebP' };
  }

  if (file.size > maxSize) {
    return { valid: false, error: 'La imagen no puede superar los 5MB' };
  }

  return { valid: true };
};

export const MAX_FOSSIL_IMAGES = 5;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export interface FileValidationError {
  file: string;
  message: string;
}

/**
 * Valida un array de archivos para subida múltiple.
 * - Máximo 5 archivos
 * - Tipos permitidos: JPEG, PNG, WebP
 * - Tamaño individual: hasta 5MB
 * Retorna los archivos válidos y los errores por archivo rechazado.
 */
export const validateFiles = (
  files: File[]
): { valid: File[]; errors: FileValidationError[] } => {
  const errors: FileValidationError[] = [];
  const valid: File[] = [];

  if (files.length > MAX_FOSSIL_IMAGES) {
    errors.push({
      file: `${files.length} archivos`,
      message: `Máximo ${MAX_FOSSIL_IMAGES} imágenes por fósil`,
    });
    return { valid, errors };
  }

  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      errors.push({ file: file.name, message: 'Tipo no permitido (JPEG, PNG o WebP)' });
      continue;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      errors.push({ file: file.name, message: 'Supera el tamaño máximo de 5MB' });
      continue;
    }
    valid.push(file);
  }

  return { valid, errors };
};
