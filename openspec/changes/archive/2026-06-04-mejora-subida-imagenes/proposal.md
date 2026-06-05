# Proposal: Mejora de Subida de Imágenes

## Intent

The fossil registration form currently accepts a single image with no drag-and-drop, no file info display, and no ability to remove/replace before submit. Citizens need multiple angles to document fossils properly. The Prisma schema already supports one-to-many (`FossilImage[]`) — we're just not using it yet.

## Scope

### In Scope
- Multi-image upload (max 5) with drag-and-drop in FossilForm
- File info display (name, size) per selected image
- Individual image remove before submit
- Backend: switch from `upload.single()` to `upload.array()`, create multiple `FossilImage` records
- Schema: add `order` and `isPrimary` fields to `FossilImage`
- FossilDetail: simple prev/next carousel for multiple images
- FossilCard/MapView: use primary image (first) — existing behavior preserved

### Out of Scope
- Image editing (crop, rotate, filters)
- Cloud storage / CDN migration
- Backend storage rearchitecture
- Image reorder after upload (future iteration)
- Image captions or alt text

## Capabilities

### New Capabilities
- `fossil-image-upload`: Multi-image upload UX (drag-drop, file info, remove) + backend array handling + schema order/isPrimary fields
- `fossil-image-gallery`: Image carousel/gallery in FossilDetail and primary image logic in FossilCard/MapView

### Modified Capabilities
None (no existing specs to modify)

## Approach

Use **Approach #2 from exploration** — Multi-Image Upload with native HTML5 drag-and-drop (no react-dropzone dependency). The Prisma `FossilImage` model already has a one-to-many relation; we add `order Int @default(0)` and `isPrimary Boolean @default(false)` via migration. Backend switches from `upload.single('image')` to `upload.array('images', 5)`. Frontend replaces the single `<input>` with a drop zone component that handles `dragover`/`drop` events natively. Display uses index-based carousel with prev/next buttons — no library needed.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `frontend/src/pages/FossilForm.tsx` | Modified | Drop zone, multi-file, previews, remove |
| `frontend/src/types/index.ts` | Modified | `FossilFormData.image` → `images: File[]` |
| `frontend/src/utils/validation.ts` | Modified | Array validation, max 5, cumulative size |
| `frontend/src/services/fossilService.ts` | Modified | Send `images[]` instead of `image` |
| `frontend/src/pages/FossilDetail.tsx` | Modified | Image carousel with prev/next |
| `frontend/src/components/FossilCard.tsx` | Modified | Use `isPrimary` or first image |
| `frontend/src/pages/MapView.tsx` | Modified | Use primary/first image in popup |
| `backend/src/middlewares/upload.middleware.ts` | Modified | `upload.array('images', 5)` |
| `backend/src/controllers/fossil.controller.ts` | Modified | `req.files` array handling |
| `backend/src/services/fossil.service.ts` | Modified | Loop to create multiple FossilImage records |
| `backend/src/routes/fossil.routes.ts` | Modified | Wire `upload.array` middleware |
| `backend/prisma/schema.prisma` | Modified | Add `order`, `isPrimary` to FossilImage |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Storage growth (5×5MB per fossil) | Medium | Monitor disk, set per-request 5-file cap |
| Drag-drop unusable on mobile | Medium | Tap-to-add fallback via `<input>` label (existing pattern) |
| Type rename `image` → `images` breaks form state | Low | Update form state + submit logic together in same task |
| No automated tests | High | Manual testing checklist in verify phase |

## Rollback Plan

1. Revert the commit — all changes are additive, no data migration for existing single-image fossils
2. Schema migration rollback: `npx prisma migrate reset` (dev only) or write a down-migration removing `order`/`isPrimary`
3. Backend reverts to `upload.single('image')`, frontend reverts to single file input
4. Existing fossils with one image remain fully compatible

## Dependencies

- Prisma migration for `order`/`isPrimary` fields (must run before backend deploy)
- No new npm dependencies required

## Success Criteria

- [ ] User can select/drag up to 5 images into the fossil form
- [ ] Each selected image shows file name and size
- [ ] User can remove individual images before submit
- [ ] Drag-and-drop works on desktop browsers
- [ ] Backend accepts and stores up to 5 images per fossil
- [ ] FossilDetail displays images in a prev/next carousel
- [ ] FossilCard and MapView show the primary (first) image