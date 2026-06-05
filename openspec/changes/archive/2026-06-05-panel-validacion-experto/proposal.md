# Proposal: Panel Validación Experto

## Intent

The expert validation panel is broken: approve/reject endpoints crash because they reference `expertObservations` (non-existent field on `FossilRecord` Prisma model). The dashboard loads all fossils instead of pending ones, stats are computed from a paginated batch (inaccurate), and there is no UI for experts to approve/reject with comments. The unused `Validation` model already exists in Prisma — this change wires it in and fixes the entire flow.

## Scope

### In Scope
- Rewrite `approveFossil`/`rejectFossil` in `fossil.service.ts` to use the `Validation` model via Prisma transaction (update `FossilRecord.status` + create `Validation` record)
- Pass `expertId` from auth context (`req.userId`) through the controller into the service for `Validation.expertId`
- Remove `expertObservations` from `frontend/src/types/index.ts` `FossilRecord` type; add optional `validations` relation
- Wire `ExpertDashboard` to use `expertService.getPendingFossils()` instead of `fossilService.getFossils()`
- Add approve/reject action buttons and a comment input to `FossilCard` (or create `ExpertFossilCard` variant)
- Fix dashboard stats to use server-side counts, not paginated batch counts

### Out of Scope
- Map view endpoint changes (current citizen map already uses `getApprovedFossils()`; expert map showing all is acceptable at current scale)
- Geo-spatial query optimization for the map
- Validation history UI (showing past validations on a fossil detail) — deferred
- Re-validation flow (expert overriding another expert's decision) — deferred

## Capabilities

### New Capabilities
- `expert-validation`: Expert approve/reject flow with comment capture, using the `Validation` model for audit trail. Covers backend transaction, controller wiring, and frontend action UI.

### Modified Capabilities
- None (no existing specs cover expert validation behavior)

## Approach

Use the existing `Validation` Prisma model. On approve/reject:
1. Backend: Prisma `$transaction` — update `FossilRecord.status` + create `Validation` record with `expertId`, `status`, `comment`, and `fossilId`.
2. Pass `req.userId` from auth middleware through the controller to the service.
3. Frontend: Replace `fossilService.getFossils()` call in `ExpertDashboard` with `expertService.getPendingFossils()`. Add approve/reject buttons + comment textarea to the expert card view. Call `expertService.approveFossil(id, comment)` / `expertService.rejectFossil(id, comment)` on action.
4. Clean up: remove `expertObservations` from the frontend `FossilRecord` type.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `backend/src/services/fossil.service.ts` | Modified | Rewrite `approveFossil`/`rejectFossil` to use Validation model in a transaction |
| `backend/src/controllers/expert.controller.ts` | Modified | Pass `req.userId` as `expertId` to service methods |
| `frontend/src/pages/ExpertDashboard.tsx` | Modified | Switch data source to `expertService.getPendingFossils()`, add action UI |
| `frontend/src/components/FossilCard.tsx` | Modified | Add expert variant with approve/reject buttons and comment input |
| `frontend/src/types/index.ts` | Modified | Remove `expertObservations`, add optional `validations` field |
| `backend/prisma/schema.prisma` | No change | Validation model already exists; no schema migration needed |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Prisma transaction atomicity — status updated but Validation not created | Low | Wrap both in `$transaction`; Prisma guarantees atomicity |
| Auth middleware not populating `req.userId` on expert routes | Low | Verify existing middleware covers `/api/experts/*` routes before wiring |
| Frontend type mismatch after removing `expertObservations` | Medium | Search all usages of `expertObservations` in codebase; remove/replace each |

## Rollback Plan

1. Revert `fossil.service.ts` to current broken `expertObservations` version (no data loss since it was never functional).
2. Revert frontend `ExpertDashboard` import change and card component removal.
3. No Prisma migration needed — `Validation` model already exists in schema.

## Dependencies

- Auth middleware must populate `req.userId` on expert routes (verify before wiring)
- `expertService` frontend methods (`getPendingFossils`, `approveFossil`, `rejectFossil`) already exist

## Success Criteria

- [ ] `PUT /api/experts/fossils/:id/approve` creates a `Validation` record and sets `FossilRecord.status` to `APROBADO` atomically
- [ ] `PUT /api/experts/fossils/:id/reject` creates a `Validation` record with comment and sets status to `RECHAZADO`
- [ ] Expert dashboard loads pending fossils from `GET /api/experts/pending` (not the generic paginated endpoint)
- [ ] Expert card shows comment input and approve/reject actions
- [ ] `expertObservations` removed from frontend types; no TypeScript errors
- [ ] Dashboard stats reflect accurate counts from server-side data