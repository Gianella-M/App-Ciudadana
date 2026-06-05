import { describe, it, expect } from 'vitest';
import {
  buildStatsResponse,
} from '../src/services/fossil.service';

/**
 * WU3 acceptance tests — pure helper for the stats response shape.
 *
 * Design contract (design.md → Data Flow: Dashboard Stats):
 *   - GET /api/experts/stats returns { pending, approved, rejected }
 *   - All three counts come from server-side Prisma.count queries
 *   - The response shape is { success: true, data: { pending, approved, rejected } }
 *
 * The pure helper here is `buildStatsResponse(pending, approved, rejected)`.
 * It guarantees the SHAPE and ORDER of the response object — a contract
 * the frontend (WU4) will rely on. Zero mocks: pure data transformation.
 */

describe('buildStatsResponse', () => {
  it('returns { pending, approved, rejected } in that order for a typical dashboard', () => {
    const stats = buildStatsResponse(10, 35, 5);
    expect(stats).toEqual({ pending: 10, approved: 35, rejected: 5 });
    // Order matters for the dashboard layout: pending first, then approved, then rejected.
    expect(Object.keys(stats)).toEqual(['pending', 'approved', 'rejected']);
  });

  it('returns zero counts when the database has no fossils (empty state)', () => {
    const stats = buildStatsResponse(0, 0, 0);
    expect(stats).toEqual({ pending: 0, approved: 0, rejected: 0 });
  });

  it('preserves distinct values for each field (no silent aliasing)', () => {
    // Triangulation: forces real logic instead of a hardcoded fixture.
    const stats = buildStatsResponse(7, 13, 21);
    expect(stats.pending).toBe(7);
    expect(stats.approved).toBe(13);
    expect(stats.rejected).toBe(21);
    // Sanity: no field carries a value from another field.
    expect(stats.pending).not.toBe(stats.approved);
    expect(stats.approved).not.toBe(stats.rejected);
  });

  it('does not include extra fields the frontend does not need', () => {
    // The spec response is exactly { pending, approved, rejected }.
    // Anything else would be contract drift.
    const stats = buildStatsResponse(1, 2, 3);
    expect(Object.keys(stats).sort()).toEqual(
      ['approved', 'pending', 'rejected'].sort(),
    );
  });
});
