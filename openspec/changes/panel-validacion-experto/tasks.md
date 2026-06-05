# Tasks: Panel Validación Experto

## Review Workload Forecast

Estimated changed lines: ~570 (BE ~250, FE ~320, schema/migration ~30)
400-line budget risk: Medium (per-PR Low; total above budget)
Delivery strategy: auto-chain | Chain strategy: stacked-to-main

Decision needed before apply: No
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: Medium

### Work Units (stacked-to-main)

- **WU1/PR1** — Schema + types: `era` field, migration, drop `expertObservations`, add `Validation`
- **WU2/PR2** — BE core: approve/reject `$transaction` + `Validation`; `expertId`; `observations`→`comment`
- **WU3/PR3** — BE new endpoints: `GET /experts/stats` + `PUT /experts/fossils/:id`
- **WU4/PR4** — FE dashboard + card: `getPendingFossils` + `getStats`; `FossilCard.expertMode`
- **WU5/PR5** — FE edit page: `ExpertFossilEdit` + route + `editFossil`/`getFossilById`

## Phase 1: Foundation (WU1)
- [x] 1.1 Add `era Era?` to `FossilRecord` in `backend/prisma/schema.prisma`; run `npx prisma migrate dev --name add_era_to_fossilrecord`
- [x] 1.2 `frontend/src/types/index.ts`: drop `expertObservations?`; add `Validation`; add `validations?` + `era?` on `FossilRecord`; `tsc --noEmit` passes in both

## Phase 2: Backend Core (WU2)
- [x] 2.1 Rewrite `approveFossil(id, expertId, comment?)` in `fossil.service.ts`: `prisma.$transaction([update status, create Validation])`
- [x] 2.2 Rewrite `rejectFossil(id, expertId, comment)`; enforce non-empty `comment`; drop `expertObservations` writes
- [x] 2.3 `expert.controller.ts`: `AuthRequest` typing, pass `req.userId` as `expertId`, read `comment` (not `observations`), `400` on missing reject comment; `tsc --noEmit` clean

## Phase 3: Backend New Endpoints (WU3)
- [x] 3.1 Add `getStats` (Promise.all of 3 `fossilRecord.count`) and `editFossil` (gated on `status === 'PENDIENTE'`) in `expert.controller.ts`
- [x] 3.2 Wire `GET /stats` and `PUT /fossils/:id` in `expert.routes.ts` under EXPERTO/SUPER_ADMIN
- [x] 3.3 `tsc --noEmit` clean; curl `/api/experts/stats` returns `{ pending, approved, rejected }`

## Phase 4: Frontend Dashboard + Card (WU4)
- [x] 4.1 `ExpertDashboard.tsx`: `fossilService.getFossils()` → `expertService.getPendingFossils()` + `getStats()`; stats bound to `getStats()` (no client `.filter()`)
- [x] 4.2 `FossilCard.tsx`: add `expertMode`, `onApprove`, `onReject`, `onEdit` props; render Approve/Reject/Edit buttons
- [x] 4.3 Wire approve/reject → `expertService.approveFossil` / `rejectFossil`; refresh on success; block reject w/ empty comment; `onEdit` → `navigate('/dashboard/expert/fossils/:id/edit')`
- [x] 4.4 In `expertService.ts`: rename body `observations`→`comment`; add `getStats()` + `editFossil(id, data)`
- [x] 4.5 `tsc --noEmit` + `npm run lint` in `frontend/` clean

## Phase 5: Frontend Edit Page (WU5)
- [x] 5.1 Create `frontend/src/pages/ExpertFossilEdit.tsx`: form (`title`, `description`, `fossilType`, `era`, `buildingRelation`, `latitude`, `longitude`) + photo gallery; pre-fill from `getFossilById(id)`; on submit call `editFossil`; navigate to `/dashboard/expert`
- [x] 5.2 Add route `/dashboard/expert/fossils/:id/edit` in `App.tsx` (EXPERTO/SUPER_ADMIN); add `getFossilById` to `expertService.ts`
- [x] 5.3 `tsc --noEmit` + `npm run lint` + `npm run build` in `frontend/` all green

## Phase 6: Final Verification
- [ ] 6.1 `tsc --noEmit` clean in `backend/` and `frontend/`; `npm run lint` + `npm run build` green in `frontend/`
- [ ] 6.2 E2E: EXPERTO login → pending-only dashboard → approve/reject creates `Validation` + flips status → edit persists → stats accurate
- [ ] 6.3 Grep `expertObservations` and body `observations` — zero matches outside `openspec/`

## Notes
- **No remote push**: local commits only — do NOT run `git push`.
- **stacked-to-main**: each WU rebases onto `main` and merges in order.
- **No test runner**; verify via `tsc --noEmit`, `npm run lint`, `npm run build` (per `openspec/config.yaml`).
