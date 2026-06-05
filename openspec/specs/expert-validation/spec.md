# Expert Validation Specification

## Purpose

Defines the behavior for expert fossil validation: approve/reject with audit trail, data source for the expert dashboard, type cleanup, action UI, and accurate stats.

---

## Requirements

### Requirement: Approve Fossil with Validation Audit

The system MUST atomically update `FossilRecord.status` to `APROBADO` and create a `Validation` record linking the fossil, expert, and optional comment when an expert approves a fossil.

- **GIVEN** a fossil with `status=PENDIENTE` exists and the authenticated user has role `EXPERTO` or `SUPER_ADMIN`
- **WHEN** `PUT /api/experts/fossils/:id/approve` is called with an optional `comment` in the body
- **THEN** the system MUST execute a Prisma `$transaction` that: (1) updates `FossilRecord.status` to `APROBADO`, (2) creates a `Validation` record with `fossilId`, `expertId` (from `req.userId`), `status=APROBADO`, and `comment` (nullable)
- **AND** the response MUST return the updated `FossilRecord`
- **AND** if either operation fails, the entire transaction MUST roll back

#### Scenario: Successful approve with comment

- **GIVEN** fossil `abc-123` has `status=PENDIENTE` and user `exp-456` is authenticated as `EXPERTO`
- **WHEN** `PUT /api/experts/fossils/abc-123/approve` is called with body `{ "comment": "Good specimen" }`
- **THEN** `FossilRecord` `abc-123` has `status=APROBADO` AND a `Validation` record exists with `fossilId=abc-123`, `expertId=exp-456`, `status=APROBADO`, `comment="Good specimen"`

#### Scenario: Approve without comment

- **GIVEN** fossil `abc-123` has `status=PENDIENTE` and user `exp-456` is authenticated as `EXPERTO`
- **WHEN** `PUT /api/experts/fossils/abc-123/approve` is called with `{}`
- **THEN** `FossilRecord` `abc-123` has `status=APROBADO` AND a `Validation` record exists with `comment=null`

#### Scenario: Non-existent fossil

- **GIVEN** fossil `xyz-999` does not exist
- **WHEN** `PUT /api/experts/fossils/xyz-999/approve` is called
- **THEN** the system MUST return `404` with an error message

#### Scenario: Unauthorized role

- **GIVEN** user `cit-789` is authenticated as `CIUDADANO`
- **WHEN** `PUT /api/experts/fossils/abc-123/approve` is called
- **THEN** the auth middleware MUST return `403`

---

### Requirement: Reject Fossil with Mandatory Comment

The system MUST atomically update `FossilRecord.status` to `RECHAZADO` and create a `Validation` record with a mandatory comment when an expert rejects a fossil.

- **GIVEN** a fossil with `status=PENDIENTE` exists and the authenticated user has role `EXPERTO` or `SUPER_ADMIN`
- **WHEN** `PUT /api/experts/fossils/:id/reject` is called with a `comment` in the body
- **THEN** the system MUST execute a Prisma `$transaction` that: (1) updates `FossilRecord.status` to `RECHAZADO`, (2) creates a `Validation` record with `fossilId`, `expertId` (from `req.userId`), `status=RECHAZADO`, and `comment`
- **AND** the `comment` field is REQUIRED for rejection

#### Scenario: Successful reject with comment

- **GIVEN** fossil `abc-123` has `status=PENDIENTE` and user `exp-456` is authenticated as `EXPERTO`
- **WHEN** `PUT /api/experts/fossils/abc-123/reject` is called with body `{ "comment": "Insufficient evidence" }`
- **THEN** `FossilRecord` `abc-123` has `status=RECHAZADO` AND a `Validation` record exists with `fossilId=abc-123`, `expertId=exp-456`, `status=RECHAZADO`, `comment="Insufficient evidence"`

#### Scenario: Reject without comment returns error

- **GIVEN** fossil `abc-123` has `status=PENDIENTE`
- **WHEN** `PUT /api/experts/fossils/abc-123/reject` is called with `{}`
- **THEN** the system MUST return `400` with message requiring observations/comment

---

### Requirement: Expert ID from Auth Context

The `approveFossil` and `rejectFossil` controller handlers MUST pass `req.userId` as `expertId` to the service layer.

- **GIVEN** auth middleware populates `req.userId` on `/api/experts/*` routes (verified: middleware runs before these routes)
- **WHEN** an approve or reject request is processed
- **THEN** the controller MUST extract `req.userId` and pass it as `expertId` to the corresponding service method
- **AND** the service MUST use this `expertId` for the `Validation.expertId` field

---

### Requirement: Expert Dashboard Loads Pending Fossils

The `ExpertDashboard` component MUST load fossils from `expertService.getPendingFossils()` (server-side `PENDIENTE` filter), NOT from the generic paginated `fossilService.getFossils()` endpoint.

- **GIVEN** the expert navigates to the dashboard
- **WHEN** the `ExpertDashboard` component mounts
- **THEN** it MUST call `expertService.getPendingFossils()` and render the returned fossils
- **AND** it MUST NOT call `fossilService.getFossils()` for the pending fossils list

---

### Requirement: Expert Dashboard Accurate Stats

The `ExpertDashboard` stats (pending, approved, rejected counts) MUST come from server-side counts, NOT computed client-side from a paginated batch.

- **GIVEN** the expert dashboard displays stat cards
- **WHEN** the component loads statistics
- **THEN** it MUST use server-side count endpoints or a dedicated stats endpoint
- **AND** it MUST NOT compute counts from `.filter()` on a paginated response

#### Scenario: Stats from server endpoint

- **GIVEN** 50 fossils exist (10 pending, 35 approved, 5 rejected)
- **WHEN** the expert dashboard loads
- **THEN** stats display `pending=10, approved=35, rejected=5`
- **AND** these numbers come from a server query, NOT client-side filtering of paginated data

---

### Requirement: Expert Action UI on Fossil Cards

The system MUST provide approve/reject action buttons and a comment input on `FossilCard` when rendered in the expert dashboard context.

- **GIVEN** the expert views a pending fossil card
- **WHEN** the card is rendered in the `ExpertDashboard`
- **THEN** the card MUST display: (1) a comment textarea, (2) an "Approve" button, (3) a "Reject" button
- **AND** clicking "Approve" MUST call `expertService.approveFossil(id, comment)` and refresh the list on success
- **AND** clicking "Reject" MUST call `expertService.rejectFossil(id, comment)` and refresh the list on success

#### Scenario: Approve from card

- **GIVEN** a pending fossil card with id `abc-123` is displayed
- **WHEN** expert types "Valid specimen" in the comment input and clicks "Approve"
- **THEN** `expertService.approveFossil("abc-123", "Valid specimen")` is called
- **AND** on success, the fossil is removed from the pending list

#### Scenario: Reject without comment

- **GIVEN** a pending fossil card with id `abc-123` is displayed
- **WHEN** expert clicks "Reject" with an empty comment
- **THEN** the action MUST be blocked with a validation message requiring a comment

---

### Requirement: Type Cleanup — Remove expertObservations

The `FossilRecord` TypeScript type MUST remove `expertObservations?: string` and add an optional `validations` field matching the `Validation` Prisma model.

- **GIVEN** `frontend/src/types/index.ts` defines `FossilRecord` with `expertObservations?: string`
- **WHEN** this change is applied
- **THEN** `expertObservations` MUST be removed from the `FossilRecord` interface
- **AND** an optional `validations` relation type SHOULD be added: `validations?: Validation[]`
- **AND** a `Validation` TypeScript type MUST be defined matching the Prisma `Validation` model
- **AND** all code referencing `expertObservations` MUST be updated (currently only `types/index.ts`)

---

### Requirement: Reject Endpoint Comment Field Rename

The `rejectFossil` controller and service must accept `comment` instead of `observations` in the request body, matching the `Validation` model field name.

- **GIVEN** the current `rejectFossil` reads `observations` from `req.body`
- **WHEN** this change is applied
- **THEN** the controller MUST read `comment` from `req.body`
- **AND** the service signature MUST use `comment: string` parameter names

---

### Requirement: Expert Can Edit Fossil Data Before Validation

The expert MUST be able to view and edit specific fields of a pending fossil before approving or rejecting it. The editable fields are: `title`, `description`, `fossilType`, `era`, `buildingRelation`, `latitude`, and `longitude`.

- **GIVEN** a fossil with `status=PENDIENTE`
- **WHEN** the expert opens the fossil detail/edit view
- **THEN** the system MUST display the current values of the editable fields in form inputs
- **AND** the expert MUST be able to modify these fields
- **AND** clicking "Guardar cambios" MUST call `PUT /api/experts/fossils/:id` to persist the updates
- **AND** the fossil MUST remain in `PENDIENTE` status after editing
- **AND** after saving, the expert MUST return to the pending list with the updated data visible

#### Scenario: Expert corrects fossil type and approves

- **GIVEN** fossil `abc-123` has `fossilType="MOLUSCO"` and `status=PENDIENTE`
- **WHEN** the expert edits `fossilType` to `"VERTEBRADO"`, saves, and then approves
- **THEN** the fossil record has `fossilType="VERTEBRADO"` and `status=APROBADO`
- **AND** a `Validation` record exists for the approval

#### Scenario: Edit rejected without changes

- **GIVEN** a pending fossil is open in edit mode
- **WHEN** the expert clicks "Cancelar" or navigates back
- **THEN** no changes are persisted and the fossil remains `PENDIENTE`

---

## Interface Contracts

### `PUT /api/experts/fossils/:id/approve`

| Field | In | Type | Required |
|-------|----|------|----------|
| `id` | path | `string` (UUID) | Yes |
| `comment` | body | `string` | No |
| Authorization | header | Bearer JWT (EXPERTO/SUPER_ADMIN) | Yes |

**Success Response** (200):
```json
{ "success": true, "data": { /* FossilRecord with status=APROBADO */ } }
```

**Error Responses**:
- 400: Prisma error / invalid fossil ID format
- 403: Unauthorized role
- 404: Fossil not found
- 500: Transaction failure

### `PUT /api/experts/fossils/:id/reject`

| Field | In | Type | Required |
|-------|----|------|----------|
| `id` | path | `string` (UUID) | Yes |
| `comment` | body | `string` | Yes |
| Authorization | header | Bearer JWT (EXPERTO/SUPER_ADMIN) | Yes |

**Success Response** (200):
```json
{ "success": true, "data": { /* FossilRecord with status=RECHAZADO */ } }
```

**Error Responses**:
- 400: Missing comment, Prisma error
- 403: Unauthorized role
- 404: Fossil not found
- 500: Transaction failure

### `GET /api/experts/pending` (existing, no changes)

Returns all `FossilRecord` with `status=PENDIENTE`.

### `GET /api/experts/stats` (NEW endpoint needed)

| Field | In | Type | Required |
|-------|----|------|----------|
| Authorization | header | Bearer JWT (EXPERTO/SUPER_ADMIN) | Yes |

**Success Response** (200):
```json
{ "success": true, "data": { "pending": 10, "approved": 35, "rejected": 5 } }
```

### `PUT /api/experts/fossils/:id` (NEW endpoint needed)

| Field | In | Type | Required |
|-------|----|------|----------|
| `id` | path | `string` (UUID) | Yes |
| `title` | body | `string` | No |
| `description` | body | `string` | No |
| `fossilType` | body | `FossilType` | No |
| `era` | body | `Era` | No |
| `buildingRelation` | body | `BuildingRelation` | No |
| `latitude` | body | `number` | No |
| `longitude` | body | `number` | No |
| Authorization | header | Bearer JWT (EXPERTO/SUPER_ADMIN) | Yes |

**Success Response** (200):
```json
{ "success": true, "data": { /* updated FossilRecord with status still PENDIENTE */ } }
```

**Error Responses**:
- 400: Invalid field values
- 403: Unauthorized role
- 404: Fossil not found
- 500: Update failure