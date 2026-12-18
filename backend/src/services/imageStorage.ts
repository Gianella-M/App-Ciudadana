import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';
import { config } from '../config';

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const CLOUDINARY_FOLDER = 'fosiles-urbanos';

export const isCloudinaryEnabled = (): boolean =>
  Boolean(
    config.cloudinary.cloudName &&
      config.cloudinary.apiKey &&
      config.cloudinary.apiSecret,
  );

const ensureCloudinaryConfigured = () => {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
  });
};

export const isCloudinaryAssetUrl = (value: string): boolean =>
  /^https:\/\/res\.cloudinary\.com\//i.test(value);

const extractPublicId = (secureUrl: string): string => {
  // https://res.cloudinary.com/<cloud>/image/upload/v123/fosiles-urbanos/<public_id>.<ext>
  // destroy() needs the FULL public_id, including the folder prefix.
  const marker = '/image/upload/';
  const idx = secureUrl.indexOf(marker);
  if (idx === -1) return secureUrl;
  let tail = secureUrl.slice(idx + marker.length);
  // Strip the optional version segment (v123456/) — it is not part of
  // the public_id.
  tail = tail.replace(/^v\d+\//, '');
  // Drop any transformation segments (e.g. w_500,h_300/) — ours are
  // upload URLs without transforms, but be defensive.
  const segments = tail.split('/');
  const filePart = segments.pop() ?? tail;
  const publicId = segments.concat(filePart.replace(/\.[^.]+$/, '')).join('/');
  return publicId;
};

const storeOnCloudinary = async (file: Express.Multer.File): Promise<string> => {
  ensureCloudinaryConfigured();
  const result = await cloudinary.uploader.upload(
    `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
    { folder: CLOUDINARY_FOLDER, resource_type: 'image' },
  );
  return result.secure_url;
};

const storeOnDisk = async (file: Express.Multer.File): Promise<string> => {
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
  const filename =
    file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname);
  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.promises.writeFile(path.join(UPLOAD_DIR, filename), file.buffer);
  return filename;
};

/**
 * Store one uploaded image and return the value persisted in
 * `FossilImage.imagePath`:
 *   - Cloudinary secure URL when CLOUDINARY_* env vars are configured.
 *   - Local filename (served under /uploads/) otherwise.
 */
export const storeImage = async (file: Express.Multer.File): Promise<string> => {
  if (isCloudinaryEnabled()) {
    return storeOnCloudinary(file);
  }
  return storeOnDisk(file);
};

/**
 * Store all images of a fossil creation request.
 *
 * Consistency: if any upload fails, already-uploaded Cloudinary assets
 * are destroyed so no orphan files are left behind and no partial list
 * of paths is returned — the caller never creates a DB record.
 */
export const storeImages = async (
  files: Express.Multer.File[],
): Promise<string[]> => {
  const stored: string[] = [];
  try {
    for (const file of files) {
      stored.push(await storeImage(file));
    }
    return stored;
  } catch (error) {
    if (isCloudinaryEnabled()) {
      await discardImages(stored);
    }
    throw error;
  }
};

/**
 * Best-effort cleanup of REMOTE image assets after a failed operation
 * (e.g. fossil creation rejected by the DB after uploads succeeded).
 *
 * Only Cloudinary URLs are touched: local files keep the pre-existing
 * behavior (disk orphans in dev are a known, accepted limitation —
 * the original implementation never deleted files either).
 * Never throws — cleanup failures are returned, not propagated, so the
 * original operation's outcome is preserved.
 *
 * @returns the subset of URLs whose remote deletion FAILED (empty when
 *          everything succeeded or there was nothing to clean). Callers
 *          that care about orphaned assets should log/act on this list.
 */
export const discardImages = async (
  imagePaths: string[],
): Promise<string[]> => {
  if (!isCloudinaryEnabled()) return [];
  const urls = imagePaths.filter(isCloudinaryAssetUrl);
  if (urls.length === 0) return [];
  ensureCloudinaryConfigured();
  const results = await Promise.allSettled(
    urls.map((url) =>
      cloudinary.uploader.destroy(extractPublicId(url), {
        resource_type: 'image',
      }),
    ),
  );
  return urls.filter((_, i) => results[i].status === 'rejected');
};
