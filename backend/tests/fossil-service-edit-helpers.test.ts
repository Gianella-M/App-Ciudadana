import { describe, it, expect } from 'vitest';
import {
  assertFossilEditable,
  extractEditableFields,
  EDITABLE_FOSSIL_FIELDS,
} from '../src/services/fossil.service';

/**
 * WU3 acceptance tests — pure helpers for the expert edit flow.
 *
 * Design contract (spec.md → Requirement: Expert Can Edit Fossil Data):
 *   - Editable fields: title, description, fossilTypeId, materialTypeId,
 *     placeTypeId, buildingRelationId, era, latitude, longitude.
 *   - The fossil MUST remain in PENDIENTE status after editing — so the
 *     service MUST reject edits on already-validated fossils.
 *
 * Two pure helpers, both testable without mocks:
 *   - assertFossilEditable(status) — throws if status is not PENDIENTE
 *   - extractEditableFields(body) — whitelists only the 9 editable fields
 *     from req.body so the expert cannot accidentally rewrite status,
 *     userId, or any other read-only field.
 */

describe('assertFossilEditable', () => {
  it('does not throw when status is PENDIENTE', () => {
    expect(() => assertFossilEditable('PENDIENTE' as any)).not.toThrow();
  });

  it('throws when status is APROBADO (cannot edit already-approved fossils)', () => {
    expect(() => assertFossilEditable('APROBADO' as any)).toThrow(
      /PENDIENTE/i,
    );
  });

  it('throws when status is RECHAZADO (cannot edit already-rejected fossils)', () => {
    expect(() => assertFossilEditable('RECHAZADO' as any)).toThrow(
      /PENDIENTE/i,
    );
  });

  it('throws for an unknown status string (defensive — schema enum should prevent this)', () => {
    expect(() => assertFossilEditable('FOO' as any)).toThrow(/PENDIENTE/i);
  });
});

describe('extractEditableFields', () => {
  it('returns the full body when every field is editable', () => {
    const body = {
      title: 'Ammonite behind the church',
      description: 'Spiral shell, ~15cm',
      fossilTypeId: 'fossil-type-1',
      materialTypeId: 'material-type-1',
      placeTypeId: 'place-type-1',
      buildingRelationId: 'building-relation-1',
      era: 'MESOZOICO',
      latitude: -27.4698,
      longitude: -58.8301,
    };
    expect(extractEditableFields(body)).toEqual(body);
  });

  it('keeps only the 9 editable fields when the body contains non-editable fields too', () => {
    // Triangulation: the spec lists EXACTLY 9 editable fields. A user could
    // try to slip in `status`, `userId`, or `expertObservations` — those MUST
    // be stripped before they reach Prisma.
    const body = {
      title: 'New title',
      description: 'New description',
      fossilTypeId: 'fossil-type-2',
      materialTypeId: 'material-type-2',
      placeTypeId: 'place-type-2',
      buildingRelationId: 'building-relation-2',
      era: 'CENOZOICO',
      latitude: 1.23,
      longitude: 4.56,
      // Non-editable fields that MUST be stripped:
      status: 'APROBADO',
      userId: 'attacker-id',
      id: 'fake-id',
      createdAt: '2020-01-01',
      validations: [],
      expertObservations: 'leak',
    };
    const extracted = extractEditableFields(body);
    expect(extracted).toEqual({
      title: 'New title',
      description: 'New description',
      fossilTypeId: 'fossil-type-2',
      materialTypeId: 'material-type-2',
      placeTypeId: 'place-type-2',
      buildingRelationId: 'building-relation-2',
      era: 'CENOZOICO',
      latitude: 1.23,
      longitude: 4.56,
    });
    expect(extracted).not.toHaveProperty('status');
    expect(extracted).not.toHaveProperty('userId');
    expect(extracted).not.toHaveProperty('expertObservations');
  });

  it('returns an empty object when the body has no editable fields', () => {
    const body = { status: 'APROBADO', userId: 'u-1' };
    expect(extractEditableFields(body)).toEqual({});
  });

  it('returns an empty object for null', () => {
    expect(extractEditableFields(null)).toEqual({});
  });

  it('returns an empty object for undefined', () => {
    expect(extractEditableFields(undefined)).toEqual({});
  });

  it('returns an empty object for a non-object value (defensive)', () => {
    expect(extractEditableFields('string' as any)).toEqual({});
    expect(extractEditableFields(42 as any)).toEqual({});
  });

  it('preserves a field set to null (e.g. clearing an optional field like description)', () => {
    // Triangulation: an expert might want to clear `description` or `era`
    // by setting it to null. The whitelist must not treat null as "missing".
    const body = { title: 't', description: null, era: null };
    const extracted = extractEditableFields(body);
    expect(extracted).toEqual({ title: 't', description: null, era: null });
  });

  it('preserves a field set to the empty string', () => {
    // Same triangulation as null — an expert might clear `title` deliberately.
    const body = { title: '', description: 'd' };
    const extracted = extractEditableFields(body);
    expect(extracted).toEqual({ title: '', description: 'd' });
  });
});

describe('EDITABLE_FOSSIL_FIELDS (contract constant)', () => {
  it('exposes exactly the 9 fields the spec allows', () => {
    // Source of truth from spec.md → "Expert Can Edit Fossil Data Before Validation"
    expect(EDITABLE_FOSSIL_FIELDS).toEqual([
      'title',
      'description',
      'fossilTypeId',
      'materialTypeId',
      'placeTypeId',
      'buildingRelationId',
      'era',
      'latitude',
      'longitude',
    ]);
  });

  it('does NOT include status, userId, or expertObservations', () => {
    expect(EDITABLE_FOSSIL_FIELDS).not.toContain('status');
    expect(EDITABLE_FOSSIL_FIELDS).not.toContain('userId');
    expect(EDITABLE_FOSSIL_FIELDS).not.toContain('expertObservations');
  });
});
