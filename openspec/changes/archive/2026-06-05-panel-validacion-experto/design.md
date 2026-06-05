# Design: Panel Validación Experto

## Technical Approach

Rewrite backend approve/reject to use Prisma `$transaction` with the existing `Validation` model — atomically update `FossilRecord.status` + create `Validation` record. Pass `req.userId` through controller to service. Add `GET /api/experts/stats` for server-side counts and `PUT /api/experts/fossils/:id` for expert editing. Frontend: switch `ExpertDashboard` to `expertService.getPendingFossils()` + `getStats()`, add approve/reject/comment UI on `FossilCard` via `expertMode` prop, rename `observations`→`comment` in service calls, and remove the phantom `expertObservations` TypeScript type.

## Architecture Decisions

| Decision | Option | Tradeoff | Verdict |
|----------|--------|----------|---------|
| Atomicity | Prisma `$transaction` (array) | Guarantees both ops or neither | **Chosen** |
| | Sequential writes | Orphan Validation on partial failure | Rejected |
| Card variant | `expertMode` prop on `FossilCard` | Reuses layout, minor complexity | **Chosen** |
| | New `ExpertFossilCard` component | Duplicates 75% of card code | Rejected |
| Stats | New `GET /api/experts/stats` | 3 `count()` queries, clean contract | **Chosen** |
| | Client-side `.filter()` on paginated batch | Wrong numbers when total > pageSize | Rejected per spec |
| Edit endpoint | `PUT /api/experts/fossils/:id` | Expert-scoped, validates `PENDIENTE` status | **Chosen** |
| | Reuse `PUT /api/fossils/:id` | Mixed auth concerns, no status guard | Rejected |
| `era` field | Add to Prisma schema + migration | Fixes existing data loss bug (citizen selects era but it doesn't persist) | **Chosen** |
| | Exclude from edit form | Leaves hidden bug, expert cannot correct era | Rejected |
| Edit view | Dedicated route `/dashboard/expert/fossils/:id/edit` | Full screen for photos, fields, and decision; clean navigation | **Chosen** |
| | Modal in dashboard | Quick but cramped with 7+ fields + photos + comments + buttons | Rejected |

## Transaction Flow (Approve/Reject)

```
ExpertDashboard        expertService          expertController        fossilService        Prisma
     │                      │                       │                    │                  │
     │ approve(id,comment)  │                       │                    │                  │
     │─────────────────────►│                       │                    │                  │
     │                      │ PUT /experts/fossils/ │                    │                  │
     │                      │  :id/approve          │                    │                  │
     │                      │──────────────────────►│                    │                  │
     │                      │                       │ approveFossil(     │                  │
     │                      │                       │   id,req.userId,   │                  │
     │                      │                       │   comment)         │                  │
     │                      │                       │───────────────────►│                  │
     │                      │                       │                    │ $transaction([   │
     │                      │                       │                    │  update(status), │
     │                      │                       │                    │  create(Valid.)  │
     │                      │                       │                    │ ])               │
     │                      │                       │                    │─────────────────►│
     │                      │                       │                    │◄─────────────────│
     │                      │                       │◄───────────────────│                  │
     │                      │◄──────────────────────│                    │                  │
     │◄─────────────────────│                       │                    │                  │
     │ refresh pending list  │                       │                    │                  │
```

Reject flow is identical; `comment` is required (validated in controller → 400 if missing).

## Data Flow: Dashboard Stats (R5)

```
ExpertDashboard ──► expertService.getStats() ──► GET /experts/stats
                                                      │
                    expertController.getStats ─────────┘
                    Promise.all([
                      prisma.fossilRecord.count({ where: { status: 'PENDIENTE' } }),
                      prisma.fossilRecord.count({ where: { status: 'APROBADO' } }),
                      prisma.fossilRecord.count({ where: { status: 'RECHAZADO' } }),
                    ])
```

## Data Flow: Expert Edit (R9)

```
ExpertDashboard ──► click "Ver/Editar" on card ──► navigate to /dashboard/expert/fossils/:id/edit
                                                          │
                                                          ▼
                                            ExpertFossilEditPage (dedicated route)
                                                          │
                     form with all editable fields + photo gallery + approve/reject
                                                          │
                     click "Guardar cambios" ─────────────┘
                     expertService.editFossil(id, data)
                          │
                     PUT /experts/fossils/:id
                          │
                     fossilService.updateFossil(id, data)
                     (status stays PENDIENTE)
                     on success: redirect back to /dashboard/expert
```

Editable fields: `title`, `description`, `fossilType`, `era`, `buildingRelation`, `latitude`, `longitude`. On save, redirect back to pending list with fresh data.

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `backend/prisma/schema.prisma` | Modify | Add `era Era?` field to `FossilRecord` model |
| `backend/prisma/migrations/202xxxx_add_era_to_fossilrecord/` | New | Prisma migration adding `era` column to `FossilRecord` table |
| `backend/src/services/fossil.service.ts` | Modify | Rewrite `approveFossil`/`rejectFossil` with `$transaction` + `Validation` model; add `expertId` param; rename `observations`→`comment`; add `updateFossilByExpert` |
| `backend/src/controllers/expert.controller.ts` | Modify | Use `AuthRequest` type for `req.userId`; read `comment` instead of `observations`; add `getStats`, `editFossil` handlers |
| `backend/src/routes/expert.routes.ts` | Modify | Add `GET /stats` and `PUT /fossils/:id` routes |
| `frontend/src/pages/ExpertDashboard.tsx` | Modify | `expertService.getPendingFossils()` + `getStats()`; pass approve/reject/edit callbacks to FossilCard |
| `frontend/src/components/FossilCard.tsx` | Modify | Add `expertMode` prop: Approve/Reject/Edit buttons; remove inline comment textarea (moved to edit page) |
| `frontend/src/pages/ExpertFossilEdit.tsx` | New | Dedicated page for expert to view/edit fossil details and approve/reject with comment |
| `frontend/src/App.tsx` | Modify | Add route `/dashboard/expert/fossils/:id/edit` |
| `frontend/src/types/index.ts` | Modify | Remove `expertObservations`; add `Validation` interface; add `validations?: Validation[]` to `FossilRecord`; add `era` to `FossilRecord` |
| `frontend/src/services/expertService.ts` | Modify | Rename `observations`→`comment` in body; add `getStats()`, `editFossil()`, `getFossilById()` |
| `frontend/src/services/fossilService.ts` | No change | `ExpertDashboard` stops calling it |

## Interfaces / Contracts

### Backend: Updated Service Signatures

```typescript
// fossil.service.ts — new signatures for approve/reject
approveFossil(id: string, expertId: string, comment?: string): Promise<FossilRecord>
rejectFossil(id: string, expertId: string, comment: string): Promise<FossilRecord>
// updateFossil(id, data) — existing, reused for R9 edit
```

### Backend: New Routes

| Method | Path | Handler | Auth |
|--------|------|---------|------|
| GET | `/api/experts/stats` | `getStats` | EXPERTO, SUPER_ADMIN |
| PUT | `/api/experts/fossils/:id` | `editFossil` | EXPERTO, SUPER_ADMIN |

### Frontend: New Types

```typescript
export interface Validation {
  id: string; fossilId: string; expertId: string;
  status: ApprovalStatus; comment?: string | null; validatedAt: string;
}
// FossilRecord: remove expertObservations, add validations?: Validation[]
```

### Frontend: FossilCard New Props

```typescript
expertMode?: boolean;
onApprove?: (id: string, comment: string) => Promise<void>;
onReject?: (id: string, comment: string) => Promise<void>;
onEdit?: (id: string) => void;
```

## Testing Strategy

No test runner installed. Verification via:

| Layer | Command | What it proves |
|-------|---------|---------------|
| Backend types | `cd backend && npx tsc --noEmit` | No type errors after service/controller changes |
| Frontend types | `cd frontend && npx tsc --noEmit` | No residual `expertObservations` references |
| Frontend lint | `cd frontend && npm run lint` | Code quality |
| Build | `cd frontend && npm run build` | Production bundle succeeds |
| Manual | Browser: approve/reject/edit a pending fossil | End-to-end transaction + UI flow |

## Migration / Rollout

1. **Prisma migration**: Add `era Era?` to `FossilRecord`. Run `npx prisma migrate dev --name add_era_to_fossilrecord`.
2. **No data migration** for `expertObservations` — it was a TypeScript-only phantom, never persisted.
3. **Validation model** already exists in schema, no migration needed there.

Rollback plan:
- Revert all code changes (9 files).
- If migration was applied: create reverse migration to drop `era` column, or leave it nullable (no harm).

## Open Questions

- [x] **`era` field in R9**: Resolved — add `era` to Prisma schema + migration.
- [x] **Edit view location**: Resolved — dedicated route `/dashboard/expert/fossils/:id/edit` with full edit page.
