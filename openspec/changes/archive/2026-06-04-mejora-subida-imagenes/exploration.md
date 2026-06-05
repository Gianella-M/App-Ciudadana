## Exploration: Mejora de Subida de Imágenes

### Current State

**Frontend (FossilForm.tsx):**
- Single image upload via hidden `<input type="file">` triggered by a label
- No drag-and-drop support
- No file info display (name, size, dimensions)
- No ability to remove/replace selected image before submit
- Preview is a static `<img>` with no controls
- Validation exists (`validateFile` in utils/validation.ts) for type and 5MB limit
- `FossilFormData` type defines `image: File` (singular)
- On submit, creates `FormData` and appends the single `image` field

**Backend (upload.middleware.ts):**
- Multer with `diskStorage` to `src/uploads/`
- Filename: `{fieldname}-{timestamp}-{random}.{ext}`
- File filter: jpeg/jpg/png/webp only
- Size limit: 5MB
- Single file upload: `upload.single('image')` in routes

**Backend (fossil.controller.ts + fossil.service.ts):**
- Controller expects exactly one file (`req.file`), returns 400 if missing
- Service creates one `FossilImage` record per fossil via `images: { create: { imagePath } }`
- No endpoint for adding images after creation
- No endpoint for deleting individual images
- Deleting a fossil cascades to delete all FossilImage records (Prisma `onDelete: Cascade`)

**Display (FossilCard, FossilDetail, MapView):**
- All three hardcode `fossil.images[0]` — only the first image is ever shown
- FossilCard: thumbnail in card header (h-48, object-cover)
- FossilDetail: single full-width image (max-h-96, object-cover)
- MapView popup: small thumbnail (max-h-120, object-cover)
- No image gallery, carousel, or lightbox anywhere

**Prisma Schema (FossilImage):**
- `FossilImage` model is a **one-to-many** relation (`FossilImage[]` on FossilRecord)
- Schema already supports multiple images per fossil
- Fields: `id`, `imagePath`, `fossilId`, `createdAt`
- Missing: `order`/`position`, `caption`, `isPrimary`, `fileSize`, `dimensions`, `alt`

### Affected Areas

| File | Why Affected |
|------|-------------|
| `frontend/src/pages/FossilForm.tsx` | Upload UI — needs drag-drop, multi-select, file info, remove/replace |
| `frontend/src/types/index.ts` | `FossilFormData.image` is singular `File`, needs `images: File[]` |
| `frontend/src/utils/validation.ts` | `validateFile` handles one file, needs array support |
| `frontend/src/services/fossilService.ts` | `createFossil` sends single `image`, needs multiple `images[]` |
| `frontend/src/components/FossilCard.tsx` | Hardcoded `images[0]`, needs gallery thumbnail or primary image logic |
| `frontend/src/pages/FossilDetail.tsx` | Single image display, needs carousel/gallery |
| `frontend/src/pages/MapView.tsx` | Popup shows `images[0]`, needs primary image |
| `backend/src/middlewares/upload.middleware.ts` | `upload.single()` needs `upload.array()` or `upload.fields()` |
| `backend/src/controllers/fossil.controller.ts` | Expects single `req.file`, needs `req.files` array handling |
| `backend/src/services/fossil.service.ts` | Creates single image, needs loop for multiple |
| `backend/src/routes/fossil.routes.ts` | `upload.single('image')` needs change to array |
| `backend/prisma/schema.prisma` | FossilImage model needs optional metadata fields |

### Approaches

#### 1. Minimal Enhancement — Single Image UX Only
Keep single-image constraint but improve the UX:
- Add drag-and-drop zone (custom, no library)
- Show file info (name, size)
- Add remove/replace button
- Better preview with aspect ratio

- **Pros:** Small change, no backend changes, no schema changes, low risk
- **Cons:** Doesn't solve the core limitation of only one image
- **Effort:** Low (2-4 hours)

#### 2. Multi-Image Upload — Full Feature (Recommended)
Enable multiple images with full UX:
- Drag-and-drop zone with multi-file support
- File grid with previews, names, sizes, remove buttons
- Reorder via drag (or up/down buttons)
- Backend: `upload.array('images', 5)` — accept up to 5 images
- Display: carousel/gallery in FossilDetail, thumbnail strip in FossilCard
- Schema: add `order` and `isPrimary` to FossilImage

- **Pros:** Uses existing one-to-many schema relation, major UX improvement, citizens can document fossils better
- **Cons:** Full-stack change, needs carousel component, backend route/controller/service changes
- **Effort:** Medium (8-16 hours)

#### 3. Multi-Image + Cloud Storage
Same as #2 but replace local storage with cloud (S3, Cloudinary, Supabase Storage):
- Add image optimization/resizing
- CDN delivery for faster loading
- Automatic thumbnail generation

- **Pros:** Better performance, no disk management, scalable
- **Cons:** Requires external service, adds complexity, needs env vars, cost considerations
- **Effort:** High (16-24 hours)

### Recommendation

**Approach #2 — Multi-Image Upload** is the right choice because:

1. The Prisma schema **already supports** one-to-many (FossilImage[]). The database doesn't need migration for the basic feature.
2. No external dependencies needed — can build drag-drop with native HTML5 API
3. Carousel can be built with simple state management (no library needed)
4. Adds real value: citizens often need multiple angles to document fossils properly
5. Can be done incrementally: first multi-upload, then reorder, then carousel

**Implementation scope:**
- Max 5 images per fossil (reasonable limit, matches 5MB per file)
- Native HTML5 drag-and-drop (no react-dropzone dependency needed, but could add it)
- Simple index-based carousel in FossilDetail (prev/next buttons)
- FossilCard shows first image as primary (existing behavior preserved)
- Backend: `upload.array('images', 5)`, loop to create FossilImage records
- Schema migration: add `order Int @default(0)` and `isPrimary Boolean @default(false)` to FossilImage

### Risks

- **Existing data:** Current fossils have 1 image each — backward compatible, no migration needed for basic feature
- **Storage growth:** 5 images x 5MB = 25MB per fossil. Monitor disk usage on `src/uploads/`
- **Mobile UX:** Drag-drop is less intuitive on mobile — need tap-to-add fallback (already exists via label)
- **Type mismatch:** `FossilFormData.image` is singular — renaming to `images` affects the form state and submit logic
- **No test runner:** No automated tests exist for either frontend or backend. Manual testing required
- **Multer array behavior:** `upload.array()` returns `req.files` as array; controller needs to handle empty array case

### Ready for Proposal

**Yes.** This exploration has enough detail for:
- A proposal with clear scope (multi-image upload, max 5, native drag-drop)
- Spec writing with Given/When/Then scenarios
- Design with component architecture
- Task breakdown for incremental implementation

The orchestrator should tell the user: "Analysis complete. The schema already supports multiple images (FossilImage[]). The recommended approach is multi-image upload with native drag-drop, no external dependencies, max 5 images. Ready to proceed with proposal."
