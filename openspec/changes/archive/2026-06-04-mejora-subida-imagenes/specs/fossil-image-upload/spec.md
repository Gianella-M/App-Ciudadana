# Fossil Image Upload Specification

## Purpose

Multi-image upload for fossil form: drag-and-drop, file info, per-image removal, backend array handling, schema `order`/`isPrimary`.

## Requirements

### Requirement: Multi-Image Selection

SHALL allow up to 5 images per fossil via file input or drag-and-drop.

| ID | Given | When | Then |
|----|-------|------|------|
| MIS-1 | User on form | Selects 3 valid images | 3 previews displayed |
| MIS-2 | 3 images selected | Adds 4 more (7 total) | First 5 accepted; error "Máximo 5 imágenes" |
| MIS-3 | User on form | Selects 1 image | Image added; remaining capacity shown |

### Requirement: Drag-and-Drop Upload

Drop zone MUST highlight on `dragover`; dropped files validated identically to file-input.

| ID | Given | When | Then |
|----|-------|------|------|
| DDU-1 | User on form | Drags 2 valid images onto zone | Highlight on dragover; queued on drop |
| DDU-2 | 4 images already selected | Drops 3 more | 1 accepted; error for 2 excess |
| DDU-3 | `.pdf` dragged | Drop event fires | Rejected; error on file type |

### Requirement: Image Preview with Delete

Each selected image SHALL show a thumbnail with a delete button.

| ID | Given | When | Then |
|----|-------|------|------|
| IPD-1 | 3 images selected | Previews render | 3 thumbnails in grid |
| IPD-2 | 3 images selected | Delete image 2 | Image 2 removed; others keep order |
| IPD-3 | 1 image selected | Delete last image | Queue empty; upload prompt restored |

### Requirement: File Info Display

Each preview SHALL display file name and formatted size.

| ID | Given | When | Then |
|----|-------|------|------|
| FID-1 | Image "fossil.jpg" (2.3 MB) | Preview renders | Name and formatted size shown |

### Requirement: File Validation

Each file MUST be JPEG/PNG/WebP and ≤ 5 MB. Rejected files MUST NOT appear in previews.

| ID | Given | When | Then |
|----|-------|------|------|
| FV-1 | `.gif` file selected | Validation runs | Rejected; type error shown |
| FV-2 | 6 MB image selected | Validation runs | Rejected; size error |
| FV-3 | 5 MB JPEG selected | Validation runs | Accepted |

### Requirement: Backend Multiple Image Handling

Backend SHALL use `upload.array('images', 5)`, create `FossilImage` per file with `order` and `isPrimary`.

| ID | Given | When | Then |
|----|-------|------|------|
| BMI-1 | Form with 3 images | Backend processes | 3 records: order 0/1/2; `isPrimary=true` only on order 0 |
| BMI-2 | Form with 1 image | Backend processes | 1 record: order 0, `isPrimary=true` |
| BMI-3 | Form with 0 images | Backend processes | 400: "Se requiere al menos una imagen" |
| BMI-4 | Request sends 6 files | Multer processes | 400: file limit error |

### Requirement: Schema Extension

`FossilImage` MUST add `order Int @default(0)` and `isPrimary Boolean @default(false)`. Existing records use defaults (backward-compatible).

| ID | Given | When | Then |
|----|-------|------|------|
| SE-1 | Fossil created with 3 images | Records created | order 0 → `isPrimary: true`; 1,2 → `isPrimary: false` |
| SE-2 | Existing single-image fossils | Migration runs | Defaults applied; `images[0]` still renders |

### Requirement: Mobile Tap Fallback

Drop zone MUST wrap a hidden `<input type="file" multiple>` in a clickable `<label>`.

| ID | Given | When | Then |
|----|-------|------|------|
| MTF-1 | User on mobile browser | Taps upload label | Native multi-file picker; validation identical to drag-drop |

### Requirement: Network Error Handling

Errors SHALL preserve form data; display user-friendly messages.

| ID | Given | When | Then |
|----|-------|------|------|
| NEH-1 | Form submitted | Server 400 | Error shown; form + images preserved |
| NEH-2 | Form submitted | Network fails | Error shown; submit re-enabled; data preserved |