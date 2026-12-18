/**
 * Utility to get the correct base URL for images.
 * VITE_API_URL includes '/api' but images are served from '/uploads' at root.
 */
export const getImageUrl = (imagePath: string): string => {
  // Absolute URLs (e.g. Cloudinary) are returned as-is.
  if (/^https?:\/\//i.test(imagePath)) {
    return imagePath;
  }
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  // Remove '/api' suffix to get the base server URL
  const baseUrl = apiUrl.replace(/\/api\/?$/, '');
  return `${baseUrl}/uploads/${imagePath}`;
};

/**
 * Returns the placeholder image URL for fossils without images.
 */
export const getPlaceholderImageUrl = (): string => {
  return '/placeholder-fossil.png';
};
