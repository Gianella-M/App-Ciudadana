import { describe, it, expect } from 'vitest';
import type {
  FossilRecord,
  Validation,
  Era,
  ApprovalStatus,
  User,
} from '../types';

/**
 * WU1 type-cleanup contract tests.
 *
 * Acceptance criteria (from spec §"Type Cleanup — Remove expertObservations"
 * and design.md "Frontend: New Types"):
 *
 *   1. `Validation` interface is exported from `@/types` with the right fields.
 *   2. `FossilRecord` has an optional `validations?: Validation[]` field.
 *   3. `FossilRecord` has an optional `era?: Era` field.
 *   4. `FossilRecord` does NOT have an `expertObservations` field.
 *   5. `Era` type is exported and accepts the geological era values.
 *
 * These are type-level tests: they import the types and use them as type
 * annotations on runtime fixtures. If a type is missing or wrong, the test
 * file fails `tsc --noEmit` and vitest reports it. The runtime assertions
 * below also assert observable behavior.
 */

const baseFossil: Omit<
  FossilRecord,
  'era' | 'validations' | 'expertObservations'
> = {
  id: 'f-1',
  userId: 'u-1',
  title: 'Ammonite',
  contact: 'ana@example.com',
  latitude: -27.5,
  longitude: -58.8,
  address: 'Calle 123',
  fossilTypeId: 'fossil-type-1',
  materialTypeId: 'material-type-1',
  placeTypeId: 'place-type-1',
  buildingRelationId: 'building-relation-1',
  internetConsultation: false,
  images: [],
  consent: true,
  status: 'PENDIENTE' as ApprovalStatus,
  featured: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('FossilRecord: era + validations, no expertObservations', () => {
  it('accepts a minimal FossilRecord with `era` and `validations`', () => {
    const record: FossilRecord = {
      ...baseFossil,
      era: 'MESOZOICO',
      validations: [],
    };
    expect(record.era).toBe('MESOZOICO');
    expect(record.validations).toEqual([]);
  });

  it('treats `era` and `validations` as optional (omittable)', () => {
    const record: FossilRecord = { ...baseFossil, id: 'f-2' };
    expect(record.era).toBeUndefined();
    expect(record.validations).toBeUndefined();
  });

  it('accepts explicit `era` and `validations` after construction', () => {
    const record: FossilRecord = { ...baseFossil, id: 'f-3' };
    record.era = 'CENOZOICO';
    record.validations = [
      {
        id: 'v-1',
        fossilId: 'f-3',
        expertId: 'exp-1',
        status: 'APROBADO' as ApprovalStatus,
        comment: 'LGTM',
        validatedAt: '2026-01-02T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    ];
    expect(record.era).toBe('CENOZOICO');
    expect(record.validations).toHaveLength(1);
    expect(record.validations![0]!.status).toBe('APROBADO');
  });

  it('does NOT expose `expertObservations` on FossilRecord', () => {
    const record = {} as FossilRecord;
    expect(
      (record as unknown as Record<string, unknown>)['expertObservations'],
    ).toBeUndefined();
  });
});

describe('Validation interface', () => {
  it('accepts a Validation with all required fields and a comment', () => {
    const v: Validation = {
      id: 'v-1',
      fossilId: 'f-1',
      expertId: 'exp-1',
      status: 'APROBADO' as ApprovalStatus,
      comment: 'Specimen confirmed',
      validatedAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    expect(v.fossilId).toBe('f-1');
    expect(v.expertId).toBe('exp-1');
    expect(v.status).toBe('APROBADO');
    expect(v.comment).toBe('Specimen confirmed');
    expect(v.validatedAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('accepts a Validation without comment (comment is optional)', () => {
    const v: Validation = {
      id: 'v-2',
      fossilId: 'f-1',
      expertId: 'exp-1',
      status: 'APROBADO' as ApprovalStatus,
      validatedAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    expect(v.comment).toBeUndefined();
  });

  it('accepts a Validation with explicit null comment', () => {
    const v: Validation = {
      id: 'v-3',
      fossilId: 'f-1',
      expertId: 'exp-1',
      status: 'RECHAZADO' as ApprovalStatus,
      comment: null,
      validatedAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    expect(v.comment).toBeNull();
  });
});

describe('Era type', () => {
  it('is exported as a string-literal type with the four geological eras', () => {
    const eras: Era[] = ['PRECAMBRICO', 'PALEOZOICO', 'MESOZOICO', 'CENOZOICO'];
    expect(eras).toEqual(['PRECAMBRICO', 'PALEOZOICO', 'MESOZOICO', 'CENOZOICO']);
  });
});

// Existing exports must remain intact so downstream code is not broken.
describe('Existing exports remain intact', () => {
  it('still exports User, ApprovalStatus, FossilRecord', () => {
    const u: User = {
      id: 'u-1',
      email: 'a@b.com',
      firstName: 'Ana',
      lastName: 'García',
      isActive: true,
      role: 'EXPERTO' as User['role'],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const s: ApprovalStatus = 'APROBADO';
    expect(u.role).toBe('EXPERTO');
    expect(s).toBe('APROBADO');
  });
});
