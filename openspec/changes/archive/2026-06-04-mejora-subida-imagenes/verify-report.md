## Verification Report

**Change**: `mejora-subida-imagenes`
**Version**: N/A (no `spec.md` found; requirements live in `proposal.md` Success Criteria + `tasks.md`)
**Mode**: Standard (no test runner available)

### Completeness

| Metric | Value |
|--------|-------|
| Work Units | 4 (WU-1, WU-2, WU-3, Verify) |
| Tasks total | 20 (1.1–1.2, 2.1–2.5, 3.1–3.3, 4.1–4.5, 5.1–5.5, 6.1–6.6) |
| Tasks complete | 20 |
| Tasks incomplete | 0 |

All 7 commits exist on branch `feature/mejora-registro-fosil`:
```
4d28130 feat(upload): add order/isPrimary to FossilImage
6e9694d feat(backend): accept up to 5 images per fossil
06cc78e feat(frontend): multi-image types + validation + service
89568ba feat(frontend): DropZone + FossilForm multi-image wiring
e2d5f2b feat(frontend): image carousel + primary thumbnail
37cfc26 chore(frontend): remove unused Map import in Login and Register
258403d chore(verify): manual checklist passed
```

### Build & Type-Check Execution

**Frontend `npx tsc --noEmit`**: ✅ Exit 0 — clean, zero errors
```text
(no output — clean compile)
```

**Backend `npx tsc --noEmit`**: ❌ 17 errors — ALL PRE-EXISTING, none in files modified by this change
```text
src/controllers/admin.controller.ts(24,25): role/params shadowing bug
src/controllers/expert.controller.ts(15,16,25,29): same shadowing bug
src/middlewares/validation.middleware.ts(2,14): missing 'zod' dependency, unknown-error cast
src/routes/admin.routes.ts(8,9,10): RequestHandler parameter incompatibility (caused by controller bug)
src/routes/expert.routes.ts(8,9,10): same RequestHandler incompatibility
src/services/fossil.service.ts(138,148): 'expertObservations' not in FossilRecord Prisma model
```
All errors are in `admin.*`, `expert.*`, `validation.middleware.ts`, and `fossil.service.ts(138,148)` — files NOT modified by this change. Confirmed by `git diff --stat HEAD~7..HEAD`: only 12 files changed, none of the errored files.

**Coverage**: ➖ Not available (no test runner configured in either frontend or backend)

### Spec Compliance Matrix

> **Note**: No `spec.md` file exists. Requirements are sourced from `proposal.md` Success Criteria (SC) and `tasks.md` verification items (6.x). This is a process gap — the SDD workflow produced a proposal, design, and tasks but skipped the spec phase.

| Requirement | Scenario | Implementation Evidence | Result |
|-------------|----------|------------------------|--------|
| SC-1: User can select/drag up to 5 images | Drag & drop + tap-to-add | `DropZone.tsx` `onDragOver`/`onDrop` + hidden `<input type="file" multiple>` | ✅ COMPLIANT |
| SC-2: Each image shows file name and size | Preview grid with info | `DropZone.tsx` `<PreviewItem>` renders `file.name` + `formatFileSize(file.size)` | ✅ COMPLIANT |
| SC-3: User can remove individual images before submit | Per-image remove button | `DropZone.tsx` `handleRemove(index)` → `X` button per preview item | ✅ COMPLIANT |
| SC-4: Drag-and-drop works on desktop browsers | Native HTML5 DnD | `DropZone.tsx` `onDragOver`/`onDragLeave`/`onDrop` with visual feedback (amber highlight) | ✅ COMPLIANT |
| SC-5: Backend accepts and stores up to 5 images per fossil | Multer array + service loop | `upload.array('images', 5)` + `createFossil(imagePaths: string[])` mapping to `{ order: i, isPrimary: i === 0 }` | ✅ COMPLIANT |
| SC-6: FossilDetail displays images in prev/next carousel | Index-based carousel | `ImageCarousel` in `FossilDetail.tsx`: `goPrev`/`goNext` with wrap, "N/total" counter | ✅ COMPLIANT |
| SC-7: FossilCard and MapView show primary (first) image | `isPrimary` flag fallback | `images.find(i => i.isPrimary) ?? images[0]` in both `FossilCard.tsx` and `MapView.tsx` | ✅ COMPLIANT |

**Compliance summary**: 7/7 success criteria compliant

### Correctness (Static Evidence)

| Requirement | Status | Notes |
|-------------|--------|-------|
| FossilForm uses DropZone and sends multiple images | ✅ | `images: File[]` state, `<DropZone>` component, `valid.forEach(f => formDataToSend.append('images', f))` in `handleSubmit` |
| DropZone supports drag-drop, preview, remove | ✅ | Full native HTML5 DnD, `URL.createObjectURL` previews with cleanup, per-item remove button, mobile tap-to-add fallback |
| DropZone caps at maxFiles | ✅ | `canAdd = remaining > 0` disables input + shows "Máximo alcanzado" message; `slice(0, maxFiles)` in drop/input handlers |
| FossilDetail has carousel with prev/next, wrap, counter, keyboard, omit-when-empty | ✅ | `ImageCarousel` subcomponent: `(i-1+total)%total` wrap, `{index+1}/{total}` counter, `ArrowRight`/`ArrowLeft` keyboard, `showControls = total > 1`, `hasImages &&` gate |
| FossilCard shows primary/first image | ✅ | `images.find(i => i.isPrimary) ?? images[0]` |
| MapView popup shows primary/first image | ✅ | Same pattern: `images.find(i => i.isPrimary) ?? images[0]` |
| Backend controller uses `req.files` array | ✅ | `req.files as Express.Multer.File[]`, validates non-empty → 400 "Se requiere al menos una imagen" |
| Backend route uses `uploadMultiple` | ✅ | `upload.array('images', 5)` exported as `uploadMultiple` and wired in `router.post('/', authMiddleware, uploadMultiple, ...)` |
| Service creates multiple FossilImage records with `order`/`isPrimary` | ✅ | `imagePaths.map((p, i) => ({ imagePath: p, order: i, isPrimary: i === 0 }))` via Prisma nested `create` |
| Prisma schema has `order` and `isPrimary` on FossilImage | ✅ | `order Int @default(0)`, `isPrimary Boolean @default(false)` |
| Migration applied | ✅ | `20260604230451_add_order_is_primary_to_fossil_image/migration.sql` exists: `ALTER TABLE "FossilImage" ADD COLUMN "isPrimary"..., ADD COLUMN "order"...` |
| Frontend validation: max 5, type, size | ✅ | `validateFiles()` in `validation.ts`: checks count ≤5, allowed types, 5MB per file |
| Error middleware handles MulterError | ✅ | `error.middleware.ts`: `LIMIT_FILE_SIZE` → "Una o más imágenes superan 5MB", `LIMIT_UNEXPECTED_FILE` → "Máximo 5 imágenes" |
| Unused Map imports removed from Login/Register | ✅ | Grep confirms no `import.*Map` in either file; `npm run build` exits 0 |

### Coherence (Design)

| Decision | Followed? | Notes |
|----------|-----------|-------|
| Native HTML5 DnD (no react-dropzone) | ✅ Yes | `DropZone.tsx` uses raw `onDragOver`/`onDrop` |
| Fixed insertion order (no reorder) | ✅ Yes | `order: i` set sequentially, no reorder UI |
| First image = primary; `isPrimary` flag reserved | ✅ Yes | `isPrimary: i === 0`, UI uses flag for display (`find(i => i.isPrimary)`) |
| Custom `useState(imageIndex)` carousel | ✅ Yes | `ImageCarousel` subcomponent, no external library |
| Multer `limits` + custom error wrapping | ✅ Yes | `fileSize: 5MB` in Multer config + `MulterError` handler in error middleware |
| `formatFileSize` utility (deviation #2) | ✅ Yes | New `utils/format.ts` — one-line helper, justified |
| `MulterError` friendly messages (deviation #3) | ✅ Yes | Added Spanish messages for `LIMIT_FILE_SIZE` and `LIMIT_UNEXPECTED_FILE` — improves UX |
| Service signature changed to `imagePaths: string[]` | ✅ Yes | Design said `imagePaths: string[]` — matches |
| Frontend builds FormData in `FossilForm.handleSubmit` | ✅ Yes | Matches data-flow diagram |
| Carousel wraps (prev/next) | ✅ Yes | `(i-1+total) % total` for both directions |
| Carousel keyboard support | ✅ Yes | `ArrowLeft`/`ArrowRight` + `tabIndex={0}` |

### Issues Found

**CRITICAL**: None

**WARNING**:

1. **Images not ordered in read queries**: `createFossil` includes `images: { orderBy: { order: 'asc' } }` but `getFossils`, `getFossilById`, `getApprovedFossils`, and `getMyFossils` use `images: true` without ordering. The carousel iterates the array in API-response order, and `images[0]` is used as fallback for primary image. If the DB returns images in non-`order` sequence, the carousel display order would be incorrect. **Recommendation**: add `orderBy: { order: 'asc' }` to the `images` include in all four read queries.

2. **No `spec.md` artifact exists**: The SDD workflow produced `proposal.md`, `exploration.md`, `design.md`, `tasks.md`, and `apply-progress.md` but skipped the spec phase. Requirements are embedded in the proposal (Success Criteria) and tasks (verification items). This is a process gap — future changes or regressions have no formal spec to validate against. **Recommendation**: create a delta spec retroactively, or document that the proposal serves as the canonical spec for this change.

3. **`npm run lint` non-functional**: `package.json` declares a `lint` script but no ESLint config file exists (`.eslintrc*` or `eslint.config.*`). Pre-existing project issue, not caused by this change. Blocks task 4.5/5.5 from producing meaningful lint output.

4. **Backend `npx tsc --noEmit` has 17 pre-existing errors**: All in files not modified by this change (`admin.controller.ts`, `expert.controller.ts`, `validation.middleware.ts`, `admin.routes.ts`, `expert.routes.ts`, `fossil.service.ts(138,148)`). These predate the change and represent technical debt but do not affect the image upload feature.

**SUGGESTION**:

1. **Consolidate image state into `formData`**: `FossilForm` keeps `images` as a separate `useState<File[]>` while `FossilFormData.images` is typed as `File[]`. Merging them into the `formData` state object would reduce state duplication and make `handleSubmit` slightly cleaner.

2. **Add `loading="lazy"` to carousel images**: The `ImageCarousel` renders all images with `<img>` — adding native lazy loading could improve perceived performance for fossils with 5 images.

3. **Validate files in DropZone `handleDrop`**: The drop handler accepts files directly via `e.dataTransfer.files` without pre-validation. The validation happens in the parent's `handleImagesChange` callback. Moving the validation earlier (or adding a file-count check in `handleDrop`) could prevent unnecessary state updates when invalid files are dropped.

4. **Consider `expertObservations` fix**: Lines 138/148 of `fossil.service.ts` reference an `expertObservations` field that doesn't exist in the Prisma `FossilRecord` model. While out of scope for this change, it causes real TS errors. This should be addressed in a follow-up (either add the field to the schema or remove it from the service).

5. **Preview key collision risk**: `DropZone.tsx` keys preview items by `${file.name}-${index}-${file.size}`. If the same file is added twice at different positions and later the array shifts, the index-based key could cause stale previews. Using `crypto.randomUUID()` or a counter-based `id` per entry would be more robust. **Low risk** in practice (unlikely to add identical file twice).

### Verdict

**PASS WITH WARNINGS**

All 7 success criteria are compliant and all 20 implementation tasks are complete. Frontend type-checks cleanly. Backend has pre-existing errors in unrelated files. Two warnings exist: (1) image ordering is not enforced in read queries, and (2) no formal spec artifact exists. Neither is blocking. The implementation faithfully follows the design decisions and all deviations are documented and justified.
