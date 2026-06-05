# Design: Mejora de Subida de Imágenes

## Technical Approach

Replace single-file upload with multi-image (max 5) using native HTML5 drag-and-drop — no new dependencies. Backend switches `upload.single('image')` → `upload.array('images', 5)`. Prisma schema gets `order` and `isPrimary` on `FossilImage`. FossilDetail gains an index-based carousel. The existing one-to-many schema relation (`FossilImage[]`) was already modeled — we're just wiring it end-to-end.

## Architecture Decisions

| Decision | Options Considered | Choice | Rationale |
|----------|-------------------|--------|-----------|
| Drag-and-drop | react-dropzone vs native HTML5 DnD | Native HTML5 (`dragover`/`drop` events) | No npm dependency. 5-file limit makes complex DnD lib overkill. Tap-to-add `<input>` fallback covers mobile. |
| Image reorder during upload | Drag-to-reorder grid vs fixed order | Fixed insertion order (no reorder) | Explicitly out of scope per proposal. `order` field is set sequentially (0..N) for future reorder feature. |
| Primary image selection | Radio/checkbox per image vs first image = primary | First image auto-primary; `isPrimary` flag reserved for future UI | Meets success criteria with zero UX complexity. Schema field exists for future explicit selection. |
| Carousel implementation | Swiper.js / react-slideshow vs custom state | Custom `useState(imageIndex)` with prev/next buttons | Only need prev/next — not touch swipe or dots. One component, no dependency. |
| Multer error handling | Multer middleware built-in vs custom error filter | Multer `limits` + custom error wrapping in controller | Multer `fileFilter` already rejects wrong types. Add array-count check in controller for empty uploads. |

## Data Flow

```
User selects/drops files (1-5)
  │
  ▼
FossilForm state: images[] ──→ DropZone component (previews, remove, file info)
  │
  │  handleSubmit: builds FormData, appends each file as "images"
  ▼
fossilService.createFossil(FormData) ──multipart/form-data──→ POST /api/fossils
                                                                    │
                                                          upload.array('images', 5)
                                                                    │
                                                          req.files → controller
                                                                    │
                                              service.createFossil(userId, data, filenames[])
                                                                    │
                                      Prisma nested create: images: { create: [
                                        { imagePath, order: 0, isPrimary: true },
                                        { imagePath, order: 1, isPrimary: false }, ...
                                      ]}
```

Frontend receive path (`/uploads/{filename}`) via `VITE_API_URL` as before — no change needed. Backend serves static files from `src/uploads/` via `express.static`.

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `frontend/src/components/DropZone.tsx` | **Create** | Drag-drop area, file grid with previews, file name/size, per-image remove button. Accepts `images: File[]` + `onChange` callback. |
| `frontend/src/pages/FossilForm.tsx` | Modify | Replace single `<input>` + `<img>` with `<DropZone>`. Change `image: File \| null` → `images: File[]`. Append each file in `handleSubmit`. |
| `frontend/src/types/index.ts` | Modify | `FossilFormData.image: File` → `images: File[]`. `FossilRecord.images` type gains `order: number` + `isPrimary: boolean`. |
| `frontend/src/utils/validation.ts` | Modify | Add `validateFiles(files: File[]): { valid, errors[] }` — checks count ≤5, cumulative size, per-file type. |
| `frontend/src/services/fossilService.ts` | Modify | `createFossil` signature unchanged (still takes `FormData`). Internal change: appends `images` not `image`. |
| `frontend/src/pages/FossilDetail.tsx` | Modify | Replace single `<img>` with carousel: `useState(index)`, prev/next buttons, image counter "2/5". Uses `isPrimary` for initial index. |
| `frontend/src/components/FossilCard.tsx` | Modify | `images[0]` → primary image: `images.find(i => i.isPrimary) ?? images[0]`. |
| `frontend/src/pages/MapView.tsx` | Modify | Same primary-image logic for popup thumbnail. |
| `backend/prisma/schema.prisma` | Modify | Add `order Int @default(0)` + `isPrimary Boolean @default(false)` to `FossilImage`. |
| `backend/src/middlewares/upload.middleware.ts` | Modify | Export `uploadMultiple = upload.array('images', 5)` alongside existing `upload`. |
| `backend/src/routes/fossil.routes.ts` | Modify | `upload.single('image')` → `uploadMultiple`. |
| `backend/src/controllers/fossil.controller.ts` | Modify | `req.file` → `req.files as Express.Multer.File[]`. Validate non-empty. Return 400 if 0 files. Extract `filenames[]` from array. |
| `backend/src/services/fossil.service.ts` | Modify | `createFossil(imagePath: string)` → `createFossil(imagePaths: string[])`. `images: { create: { imagePath } }` → `images: { create: imagePaths.map((p, i) => ({ imagePath: p, order: i, isPrimary: i === 0 })) }`. |

## Interfaces / Contracts

**Frontend → Backend (FormData)**:
```
title, description, ageRange, placeType, latitude, longitude, address,
buildingRelation, fossilType, internetConsultation, materialType,
comments, consent  (same string fields as before)
images             ← was "image" (single), now "images" (multiple File entries)
```

**Backend response** (unchanged shape, richer `images`):
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "images": [
      { "id": "uuid", "imagePath": "images-123.jpg", "order": 0, "isPrimary": true, "fossilId": "uuid", "createdAt": "..." },
      { "id": "uuid", "imagePath": "images-456.jpg", "order": 1, "isPrimary": false, "fossilId": "uuid", "createdAt": "..." }
    ]
  }
}
```

**Prisma migration**: `npx prisma migrate dev --name add_order_isPrimary_to_fossil_image`

## Error Handling Strategy

| Layer | Error | Handling |
|-------|-------|----------|
| Frontend validation | Wrong type, >5MB per file, >5 files, cumulative >25MB | `validateFiles()` returns `{ valid, errors: [{ file, message }] }`, shown as red alert below drop zone |
| Multer middleware | Wrong MIME, file too large | `fileFilter` rejects with `Error`. Multer `limits.fileSize` triggers `MulterError('LIMIT_FILE_SIZE')`. Express error handler already catches these. |
| Controller | Empty `req.files` (0 images) | `if (!files || files.length === 0)` → 400 `{ success: false, message: 'Se requiere al menos una imagen' }` |
| Controller | >5 files (defense in depth) | Multer `array('images', 5)` already hard-caps. Extra check: 400 if `files.length > 5`. |
| Service | Prisma create failure | Wrapped in try/catch → propagates to controller's 400 response |
| Carousel | Out-of-range index | Clamp index: `Math.max(0, Math.min(index, images.length - 1))` |

## Testing Strategy

No test runner exists in either frontend or backend (per `config.yaml`). Manual verification via the checklist in the verify phase. Type checking serves as the primary safety net: `npx tsc --noEmit` (backend) and `npm run lint` (frontend) must pass.

## Migration / Rollout

1. Run Prisma migration (`add_order_isPrimary_to_fossil_image`) — additive, defaults preserve existing data
2. Deploy backend (new route middleware, controller, service) — backward-compatible if frontend still sends single `image`
3. Deploy frontend — switches to `images[]` field name
4. Rollback: revert commits + `npx prisma migrate reset` (dev) or write down-migration

## Open Questions

- [ ] Should the carousel auto-play or only respond to user interaction? (proposal says prev/next only — confirm)
- [ ] Should we add a "remove all" button in the drop zone or is individual remove sufficient?
