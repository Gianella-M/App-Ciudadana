# Fossil Image Gallery Specification

## Purpose

Carousel display of multiple fossil images in FossilDetail with prev/next navigation. Primary image used in FossilCard and MapView. Backward-compatible with existing single-image fossils.

## Requirements

### Requirement: Image Carousel in FossilDetail

The FossilDetail image section SHALL render a prev/next carousel. Single-image fossils display without navigation. No-image fossils omit the section entirely.

| ID | Scenario | Given | When | Then |
|----|----------|-------|------|------|
| IC-1 | Multiple images | Fossil with 3 images | FossilDetail renders | First image displayed; prev/next buttons and "1 / 3" indicator shown |
| IC-2 | Next image | Carousel shows image 1 | User clicks next | Image 2 displayed; indicator updates to "2 / 3" |
| IC-3 | Wrap forward | Carousel at last image (3/3) | User clicks next | Wraps to image 1; indicator "1 / 3" |
| IC-4 | Wrap backward | Carousel at first image (1/3) | User clicks prev | Wraps to image 3 |
| IC-5 | Single image | Fossil with 1 image | FossilDetail renders | Image displayed; no navigation or indicator |
| IC-6 | No images | Fossil with 0 images | FossilDetail renders | Image section omitted entirely |

### Requirement: Primary Image in FossilCard

FossilCard SHALL display the primary image (`isPrimary: true` or fallback `images[0]`) as card thumbnail.

| ID | Scenario | Given | When | Then |
|----|----------|-------|------|------|
| PIC-1 | Primary image | Fossil with 3 images, first is primary | FossilCard renders | `images[0].imagePath` shown as thumbnail |
| PIC-2 | Legacy data | Fossil with 1 image, no `isPrimary` | FossilCard renders | `images[0].imagePath` shown; identical to current behavior |
| PIC-3 | No images | Fossil with 0 images | FossilCard renders | No thumbnail; card layout intact |

### Requirement: Primary Image in MapView Popup

MapView popup SHALL display the primary image of each fossil, preserving existing `images[0]` behavior.

| ID | Scenario | Given | When | Then |
|----|----------|-------|------|------|
| PMP-1 | Popup with image | Fossil with 2 images | Popup renders | `images[0].imagePath` shown; max-height 120px, object-cover |
| PMP-2 | Popup without image | Fossil with 0 images | Popup renders | No image shown; text details remain visible |

### Requirement: Carousel Keyboard Navigation

The carousel MUST be keyboard-navigable with arrow keys when focused.

| ID | Scenario | Given | When | Then |
|----|----------|-------|------|------|
| CKN-1 | Right arrow | Carousel focused, showing image 1 | User presses Right Arrow | Next image displayed |
| CKN-2 | Left arrow | Carousel focused, showing image 2 | User presses Left Arrow | Previous image displayed |