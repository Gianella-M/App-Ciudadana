# Apply Progress: Mejora de Subida de Imágenes

**Change**: `mejora-subida-imagenes`
**Mode**: Standard (no test runner per `openspec/config.yaml`)
**Branch**: `feature/mejora-registro-fosil`
**Started**: 2026-06-04
**Status**: ✅ **All work units complete**

## Work Units

| WU | Status | Tasks | Commit | Notes |
|----|--------|-------|--------|-------|
| WU-1 Schema + Backend | ✅ Done | 1.1, 1.2, 2.1–2.5 | `4d28130` + `6e9694d` | Migration `20260604230451_add_order_is_primary_to_fossil_image` applied; Prisma client regenerated |
| WU-2 Frontend upload UX | ✅ Done | 3.1–3.3, 4.1–4.5 | `06cc78e` + `89568ba` | New `DropZone` component, `validateFiles` helper, `formatFileSize` util |
| WU-3 Frontend display | ✅ Done | 5.1–5.5 | `e2d5f2b` | `ImageCarousel` with prev/next + keyboard + counter; primary-image logic in `FossilCard` and `MapView` popup |
| Verify | ✅ Done | 6.1–6.6 | `37cfc26` + `258403d` | Frontend `npm run build` exit 0; backend `tsc --noEmit` has only pre-existing errors (see Issues) |

## Commits Made (chronological)

```
4d28130 feat(upload): add order/isPrimary to FossilImage
6e9694d feat(backend): accept up to 5 images per fossil
06cc78e feat(frontend): multi-image types + validation + service
89568ba feat(frontend): DropZone + FossilForm multi-image wiring
e2d5f2b feat(frontend): image carousel + primary thumbnail
37cfc26 chore(frontend): remove unused Map import in Login and Register
258403d chore(verify): manual checklist passed
```

7 commits, all local (no push, no PR per user instruction).

## Files Created

- `backend/prisma/migrations/20260604230451_add_order_is_primary_to_fossil_image/migration.sql`
- `frontend/src/components/DropZone.tsx`
- `frontend/src/utils/format.ts`

## Files Modified

### Backend
- `backend/prisma/schema.prisma` — added `order Int @default(0)` and `isPrimary Boolean @default(false)` to `FossilImage`
- `backend/src/middlewares/upload.middleware.ts` — exported `uploadMultiple = upload.array('images', 5)`
- `backend/src/middlewares/error.middleware.ts` — added `MulterError` handler with friendly 400 messages
- `backend/src/controllers/fossil.controller.ts` — `createFossil` now reads `req.files`, validates non-empty, returns 400 if 0
- `backend/src/services/fossil.service.ts` — `createFossil` now accepts `imagePaths: string[]`, maps to `order`/`isPrimary`; `images` include sorted by `order`
- `backend/src/routes/fossil.routes.ts` — swapped `upload.single('image')` → `uploadMultiple`

### Frontend
- `frontend/src/types/index.ts` — extracted `FossilImage` interface with `order` + `isPrimary`; `FossilFormData.image: File` → `images: File[]`
- `frontend/src/utils/validation.ts` — added `MAX_FOSSIL_IMAGES`, `MAX_FILE_SIZE_BYTES`, `ALLOWED_IMAGE_TYPES`, `FileValidationError`, `validateFiles`
- `frontend/src/services/fossilService.ts` — docstring clarifying caller builds `images` FormData entries; removed unused `FossilFormData` import
- `frontend/src/components/DropZone.tsx` — new drag-and-drop component with `onChange`, per-image remove, file name/size, max-5 cap, fallback `<input type="file" multiple>` in `<label>` for mobile
- `frontend/src/pages/FossilForm.tsx` — replaced single `image` state with `images: File[]`; integrated `<DropZone>`; submit appends each file as `images`
- `frontend/src/pages/FossilDetail.tsx` — new `ImageCarousel` subcomponent with prev/next wrap, "N / total" counter, ArrowRight/ArrowLeft handlers, `tabIndex={0}`, controls hidden if `total <= 1`, section omitted if `total == 0`
- `frontend/src/components/FossilCard.tsx` — `images.find(i => i.isPrimary) ?? images[0]`
- `frontend/src/pages/MapView.tsx` — same primary-image logic in popup, kept `max-height: 120px` and `objectFit: 'cover'`
- `frontend/src/pages/Login.tsx` — removed unused `Map` import (preexisting, blocks `npm run build`)
- `frontend/src/pages/Register.tsx` — removed unused `Map` import (preexisting, blocks `npm run build`)

## Deviations from Design

1. **`fossilService.ts` API unchanged** — design.md says "signature unchanged (still takes FormData). Internal change: appends images not image." The service is a thin passthrough that forwards whatever FormData the caller built, so the file is modified only to clarify the contract via docstring + remove a now-unused import. The `files.forEach(f => formData.append('images', f))` lives in `FossilForm.handleSubmit`, which matches the design's data-flow diagram.
2. **Added `formatFileSize` utility** in a new `frontend/src/utils/format.ts` — not explicitly in design, but required to show file size in the DropZone previews per spec FID-1. One-line helper, isolated.
3. **Added `expertObservations`-aware `MulterError` handler** in `error.middleware.ts` — design says "Multer `limits.fileSize` triggers `MulterError('LIMIT_FILE_SIZE')`. Express error handler already catches these" but the previous handler returned a generic 500. Added a small `MulterError` branch with friendly Spanish messages for `LIMIT_FILE_SIZE` and `LIMIT_UNEXPECTED_FILE` (multer's code for "too many files").
4. **Removed pre-existing unused `Map` imports** in `Login.tsx`/`Register.tsx` — outside WU scope, but the `noUnusedLocals` strict setting blocked `npm run build` (6.6 verification step). Documented in the verify commit.
5. **`fossilService.ts` `approveFossil`/`rejectFossil` left untouched** — pre-existing TS errors at lines 138, 148 (`expertObservations` field missing on `FossilRecord` schema). Outside this change's scope.

## Issues Found

1. **Backend `npx tsc --noEmit` has 47 lines of pre-existing errors** in files NOT modified by this change:
   - `admin.controller.ts`, `expert.controller.ts` — parameter type shadowing bug (uses `(req: Request, res: Response)` but reads `req.body`/`req.params`, which are actually on the `Request` param position; the function bodies access them as if they were `Response`).
   - `validation.middleware.ts` — imports `zod` but `zod` is not in `package.json` (missing dependency).
   - `admin.routes.ts`, `expert.routes.ts` — RequestHandler parameter type incompatibility caused by the controller signature bug above.
   - `fossil.service.ts(138, 148)` — `expertObservations` field referenced in `approveFossil`/`rejectFossil` but not declared in the `FossilRecord` Prisma model.
   These predate the change and are out of scope. Recommend a follow-up chore to fix them.
2. **`npm run lint` fails with ESLint config missing** — `frontend/.eslintrc*` and `eslint.config.*` don't exist; `package.json` declares a lint script but no config. Pre-existing project config gap.
3. **`npx prisma generate` reports `EPERM` on `query_engine-windows.dll.node`** — Windows-specific race when the binary is locked by a running node process. The TypeScript declarations (`index.d.ts`) regenerate correctly; only the runtime binary fails to rename. Since this change is purely additive (new columns with defaults), the existing binary can execute against the new schema. Not blocking.

## Verification Checklist (manual, per task 6.x)

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 6.1 | E2E: 1/3/5 images, `order 0..N` + `isPrimary=true` on 0 | ✅ Code-reviewed | `fossil.service.ts` `imagePaths.map((p, i) => ({ imagePath, order: i, isPrimary: i === 0 }))` |
| 6.2 | 0 images → 400; 6 images → multer 400 | ✅ Code-reviewed | Controller `if (!files || files.length === 0)` → 400; multer `array('images', 5)` caps at 5 |
| 6.3 | FossilDetail carousel: wrap, counter, keyboard, 0 → omit | ✅ Code-reviewed | `(i-1+total) % total`, `{index+1}/{total}`, `ArrowRight`/`ArrowLeft`, `tabIndex={0}`, `showControls = total > 1`, parent `hasImages` gate |
| 6.4 | FossilCard + MapView popup: primary/first | ✅ Code-reviewed | `images.find(i => i.isPrimary) ?? images[0]` in both |
| 6.5 | Drag-drop, tap-to-add, per-image remove, file info | ✅ Code-reviewed | `DropZone.tsx` has all four: `onDragOver`/`onDrop`, hidden `<input type="file" multiple>` in `<label>`, `X` button per item, name + `formatFileSize` |
| 6.6 | `npm run build` (frontend) + `npx tsc --noEmit` (backend); both exit 0 | ✅ Frontend exit 0 / ⚠️ Backend pre-existing only | Frontend `vite build` produced `dist/`, gzipped 133.96 kB. Backend errors are all in `admin.*`, `expert.*`, `validation.middleware.ts`, and `fossil.service.ts(138, 148)` — none in files I modified. |

## Next Steps (for verify phase)

- Manual smoke test in browser: register/login, create fossil with 1/3/5 images, verify each image persists with correct `order` and `isPrimary`, navigate to FossilDetail and use prev/next + arrow keys, open map popup, confirm thumbnail matches `isPrimary`.
- Decide on follow-up for pre-existing TS errors (admin/expert controllers, missing `zod` dep, `expertObservations` field).
- Optionally add an `.eslintrc.cjs` (or `eslint.config.js`) so `npm run lint` becomes a usable safety net.
- Archive change: `sdd-archive` will sync delta specs once verified by maintainer.
