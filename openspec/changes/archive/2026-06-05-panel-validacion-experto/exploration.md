## Exploration: panel-validacion-experto

### Current State

The expert dashboard (`/dashboard/expert`) is a read-only view that:
1. Loads ALL fossils via `fossilService.getFossils()` (paginated, defaults to page 1, 10 items) and filters client-side for `PENDIENTE` status.
2. Displays stats (pending/approved/rejected counts) computed from the same paginated batch — **not** from the full dataset.
3. Renders pending fossils as `FossilCard` components — cards only show a "Ver Detalle" button with no approve/reject actions.

The backend already has:
- `GET /api/experts/pending` → calls `fossilService.getPendingFossils()` (works correctly, filters by `PENDIENTE` server-side).
- `PUT /api/experts/fossils/:id/approve` and `PUT /api/experts/fossils/:id/reject` → both call service methods that try to set `expertObservations` on `FossilRecord`, but **this field does NOT exist in the Prisma schema**. These endpoints will crash at runtime.
- A `Validation` model exists in Prisma (`fossilId`, `expertId`, `status`, `comment`, `validatedAt`) but is completely unused — no controller, service, or frontend code touches it.

The map (`MapView.tsx`) loads all fossils for experts/admins via `fossilService.getFossils(1, 100)` and shows them with color-coded markers. Citizens only see `APROBADO` fossils. There is no dedicated "approved fossils only" endpoint being used by the map currently — it uses the paginated endpoint with a high page size.

### Affected Areas

- `frontend/src/pages/ExpertDashboard.tsx` — Uses wrong data source, no approve/reject UI, no comment input.
- `frontend/src/services/expertService.ts` — Service methods exist and are correct (call the right endpoints). Not affected.
- `frontend/src/components/FossilCard.tsx` — Read-only card. Needs an expert variant with action buttons or a new `ExpertFossilCard` component.
- `backend/src/services/fossil.service.ts` — `approveFossil` and `rejectFossil` reference non-existent `expertObservations` field. Must be rewritten to use the `Validation` model.
- `backend/prisma/schema.prisma` — `FossilRecord` has no `expertObservations` field. `Validation` model exists and is ready to use. The `status` field on `FossilRecord` should be updated when a validation is created.
- `frontend/src/pages/MapView.tsx` — Should consume only `APROBADO` fossils for the public/citizen view. Currently works for citizens via `getApprovedFossils()`. Expert view loads all 100 — acceptable for now but not ideal at scale.
- `frontend/src/types/index.ts` — `FossilRecord` type includes `expertObservations?: string` which doesn't match the Prisma schema. Should be removed or replaced with a `validations` relation type.

### Approaches

1. **Use the existing `Validation` model (recommended)** — Create validations on approve/reject, keep `FossilRecord.status` as the source of truth for map filtering.
   - Pros: Schema already has the model, audit trail per validation, supports multiple validations per fossil, clean separation of concerns.
   - Cons: Requires updating both `FossilRecord.status` AND creating a `Validation` record atomically (Prisma transaction).
   - Effort: Medium

2. **Add `expertObservations` to Prisma schema** — Patch the schema to match what the service already tries to do.
   - Pros: Minimal backend changes, just add a field.
   - Cons: Loses audit trail (no per-validation history), ignores the existing `Validation` model entirely, single observation per fossil.
   - Effort: Low

3. **Hybrid — use `Validation` model + derive status from latest validation** — Don't store status on `FossilRecord`, compute from validations.
   - Pros: Single source of truth, full audit trail.
   - Cons: Requires changing all status queries, more complex, overkill for current needs.
   - Effort: High

### Recommendation

**Approach 1**: Use the existing `Validation` model. On approve/reject:
1. Start a Prisma transaction.
2. Update `FossilRecord.status` to `APROBADO` or `RECHAZADO`.
3. Create a `Validation` record with the expert's comment, status, and expert ID.

This gives us the audit trail the `Validation` model was designed for while keeping `FossilRecord.status` as a simple filter for the map and dashboard stats. The frontend `FossilRecord` type should drop `expertObservations` and optionally include a `validations` array if we want to show validation history.

### Risks

- **Schema mismatch**: `expertObservations` exists in TypeScript types but not in Prisma. Any code path that reads this field will get `undefined`. Must be cleaned up.
- **Stats accuracy**: Current dashboard stats are computed from a paginated batch of 10 records, not the full dataset. Stats will be wrong if there are more than 10 fossils. The fix should use server-side counts or the dedicated `getPendingFossils` endpoint.
- **Map performance**: Loading 100 fossils via pagination is a band-aid. At scale, the map should use a dedicated endpoint (e.g., `GET /api/fossils/approved` or a geospatial query). Out of scope for this change but worth noting.
- **No auth context in service**: The approve/reject endpoints don't currently pass the authenticated expert's ID to create the `Validation.expertId`. The controller has `req.userId` available but doesn't pass it to the service.

### Ready for Proposal

**Yes**. The scope is clear: fix the broken approve/reject backend, wire the frontend to use `expertService.getPendingFossils()`, add approve/reject UI with comment input, and clean up the `expertObservations` type mismatch. The `Validation` model provides a clean path forward.
