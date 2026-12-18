/**
 * One-off migration: local disk images -> Cloudinary.
 *
 * What it does:
 *   1. Reads every FossilImage whose imagePath is NOT an absolute URL
 *      (i.e. legacy local filenames like `images-123-456.jpg`).
 *   2. Resolves the file under UPLOAD_DIR (default: backend/src/uploads,
 *      override with MIGRATION_UPLOAD_DIR).
 *   3. Uploads it to Cloudinary with public_id = filename (no extension),
 *      so re-runs OVERWRITE the same asset instead of duplicating it.
 *   4. Updates FossilImage.imagePath with the secure_url.
 *   5. Prints a JSON report (also written to prisma/migration-report-*.json).
 *
 * Resumable: rows already pointing to https?:// are skipped, so an
 * interrupted run can simply be executed again.
 *
 * NEVER deletes local files — keep them as backup until verified.
 *
 * Usage (from backend/):
 *   DATABASE_URL=... CLOUDINARY_CLOUD_NAME=... CLOUDINARY_API_KEY=... \
 *   CLOUDINARY_API_SECRET=... npx ts-node prisma/migrate-images-to-cloudinary.ts
 *
 * Optional env:
 *   MIGRATION_UPLOAD_DIR=/abs/path/to/uploads
 *   CLOUDINARY_FOLDER=fosiles-urbanos   (default)
 */
import { PrismaClient } from '@prisma/client';
import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

const UPLOAD_DIR =
  process.env.MIGRATION_UPLOAD_DIR ||
  path.join(__dirname, '..', 'src', 'uploads');
const FOLDER = process.env.CLOUDINARY_FOLDER || 'fosiles-urbanos';
const REPORT_PATH = path.join(
  __dirname,
  `migration-report-${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
);

const isAbsoluteUrl = (p: string) => /^https?:\/\//i.test(p);

interface ReportEntry {
  fossilImageId: string;
  fossilId: string;
  imagePath: string;
  status: 'uploaded' | 'skipped-already-remote' | 'missing-file' | 'error';
  error?: string;
}

async function main() {
  const { cloudName, apiKey, apiSecret } = {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  };
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required',
    );
  }
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });

  const images = await prisma.fossilImage.findMany({
    select: { id: true, fossilId: true, imagePath: true },
    orderBy: { createdAt: 'asc' },
  });

  const report: ReportEntry[] = [];
  let uploaded = 0;
  let skipped = 0;
  let missing = 0;
  let errors = 0;

  for (const img of images) {
    if (isAbsoluteUrl(img.imagePath)) {
      skipped++;
      report.push({
        fossilImageId: img.id,
        fossilId: img.fossilId,
        imagePath: img.imagePath,
        status: 'skipped-already-remote',
      });
      continue;
    }

    // imagePath is a bare filename — never allow path traversal.
    const safeName = path.basename(img.imagePath);
    const filePath = path.join(UPLOAD_DIR, safeName);

    if (!fs.existsSync(filePath)) {
      missing++;
      report.push({
        fossilImageId: img.id,
        fossilId: img.fossilId,
        imagePath: img.imagePath,
        status: 'missing-file',
      });
      continue;
    }

    try {
      const publicId = `${FOLDER}/${path.parse(safeName).name}`;
      const result = await cloudinary.uploader.upload(filePath, {
        public_id: publicId,
        resource_type: 'image',
        overwrite: true, // idempotent re-runs: same asset, no duplicates
      });
      await prisma.fossilImage.update({
        where: { id: img.id },
        data: { imagePath: result.secure_url },
      });
      uploaded++;
      report.push({
        fossilImageId: img.id,
        fossilId: img.fossilId,
        imagePath: img.imagePath,
        status: 'uploaded',
      });
      console.log(`✔ ${img.imagePath} -> ${result.secure_url}`);
    } catch (e: any) {
      errors++;
      report.push({
        fossilImageId: img.id,
        fossilId: img.fossilId,
        imagePath: img.imagePath,
        status: 'error',
        error: e?.message ?? String(e),
      });
      console.error(`✖ ${img.imagePath}: ${e?.message ?? e}`);
    }
  }

  const summary = {
    total: images.length,
    uploaded,
    skippedAlreadyRemote: skipped,
    missingFile: missing,
    errors,
    uploadDir: UPLOAD_DIR,
    finishedAt: new Date().toISOString(),
  };
  fs.writeFileSync(REPORT_PATH, JSON.stringify({ summary, report }, null, 2));
  console.log('\n=== MIGRATION REPORT ===');
  console.log(JSON.stringify(summary, null, 2));
  console.log(`Report written to ${REPORT_PATH}`);

  if (missing > 0 || errors > 0) {
    console.warn(
      '⚠️  There are missing files or errors — review the report before considering the migration complete.',
    );
  }
}

main()
  .catch((e) => {
    console.error('Migration failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
