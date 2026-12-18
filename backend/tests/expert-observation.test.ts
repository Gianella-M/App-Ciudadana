import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * ExpertObservation tests — service + controller coverage.
 *
 * Covers the acceptance criteria for the new observation system:
 *   - Public listing returns only isPublic records for non-staff viewers.
 *   - EXPERTO/SUPER_ADMIN see public + private observations.
 *   - expertId always comes from the authenticated user, never the body.
 *   - Only the author (or SUPER_ADMIN) may edit/unpublish.
 *   - Content must be non-empty and within the max length.
 *   - Missing fossils/observations produce the right errors.
 *   - The fossil status is never touched by observation operations.
 *   - There is no physical delete path.
 */

const {
  fossilFindUniqueMock,
  obsFindManyMock,
  obsFindUniqueMock,
  obsCreateMock,
  obsUpdateMock,
} = vi.hoisted(() => ({
  fossilFindUniqueMock: vi.fn(),
  obsFindManyMock: vi.fn(),
  obsFindUniqueMock: vi.fn(),
  obsCreateMock: vi.fn(),
  obsUpdateMock: vi.fn(),
}));

vi.mock('../src/config/database', () => ({
  default: {
    fossilRecord: { findUnique: fossilFindUniqueMock },
    expertObservation: {
      findMany: obsFindManyMock,
      findUnique: obsFindUniqueMock,
      create: obsCreateMock,
      update: obsUpdateMock,
    },
  },
}));

import {
  getFossilObservations,
  createObservation,
  updateObservation,
  unpublishObservation,
  extractObservationEditableFields,
  assertObservationContent,
  assertCanModifyObservation,
  OBSERVATION_MAX_LENGTH,
  ObservationForbiddenError,
} from '../src/services/observation.service';
import { UserRole } from '@prisma/client';

beforeEach(() => {
  vi.clearAllMocks();
  fossilFindUniqueMock.mockResolvedValue({ id: 'fos-1', status: 'PENDIENTE', userId: 'owner-1' });
});

// =====================================================================
// getFossilObservations
// =====================================================================

describe('getFossilObservations', () => {
  it('returns 404-style error when the fossil does not exist', async () => {
    fossilFindUniqueMock.mockResolvedValue(null);
    await expect(getFossilObservations('missing')).rejects.toThrow('Fósil no encontrado');
    expect(obsFindManyMock).not.toHaveBeenCalled();
  });

  it('filters to isPublic=true for anonymous viewers', async () => {
    obsFindManyMock.mockResolvedValue([]);
    await getFossilObservations('fos-1');
    expect(obsFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { fossilId: 'fos-1', isPublic: true },
        orderBy: { createdAt: 'asc' },
      }),
    );
  });

  it('filters to isPublic=true for CIUDADANO and OPERADOR', async () => {
    obsFindManyMock.mockResolvedValue([]);
    await getFossilObservations('fos-1', { role: UserRole.CIUDADANO });
    await getFossilObservations('fos-1', { role: UserRole.OPERADOR });
    for (const call of obsFindManyMock.mock.calls) {
      expect(call[0].where).toEqual({ fossilId: 'fos-1', isPublic: true });
    }
  });

  it('returns all observations for EXPERTO and SUPER_ADMIN', async () => {
    obsFindManyMock.mockResolvedValue([]);
    await getFossilObservations('fos-1', { role: UserRole.EXPERTO });
    await getFossilObservations('fos-1', { role: UserRole.SUPER_ADMIN });
    for (const call of obsFindManyMock.mock.calls) {
      expect(call[0].where).toEqual({ fossilId: 'fos-1' });
    }
  });

  it('hides observations of RECHAZADO fossils from anonymous viewers (404)', async () => {
    fossilFindUniqueMock.mockResolvedValue({
      id: 'fos-1',
      status: 'RECHAZADO',
      userId: 'owner-1',
    });
    await expect(getFossilObservations('fos-1')).rejects.toThrow('Fósil no encontrado');
    expect(obsFindManyMock).not.toHaveBeenCalled();
  });

  it('hides observations of RECHAZADO fossils from CIUDADANO non-owners', async () => {
    fossilFindUniqueMock.mockResolvedValue({
      id: 'fos-1',
      status: 'RECHAZADO',
      userId: 'owner-1',
    });
    await expect(
      getFossilObservations('fos-1', { userId: 'other', role: UserRole.CIUDADANO }),
    ).rejects.toThrow('Fósil no encontrado');
  });

  it('allows the owner and staff to see observations of RECHAZADO fossils', async () => {
    fossilFindUniqueMock.mockResolvedValue({
      id: 'fos-1',
      status: 'RECHAZADO',
      userId: 'owner-1',
    });
    obsFindManyMock.mockResolvedValue([]);
    await getFossilObservations('fos-1', { userId: 'owner-1', role: UserRole.CIUDADANO });
    await getFossilObservations('fos-1', { role: UserRole.EXPERTO });
    expect(obsFindManyMock).toHaveBeenCalledTimes(2);
  });

  it('includes the expert without email', async () => {
    obsFindManyMock.mockResolvedValue([]);
    await getFossilObservations('fos-1');
    const include = obsFindManyMock.mock.calls[0][0].include;
    expect(include.expert.select).toEqual({
      id: true,
      firstName: true,
      lastName: true,
    });
    expect(include.expert.select).not.toHaveProperty('email');
  });
});

// =====================================================================
// createObservation
// =====================================================================

describe('createObservation', () => {
  it('creates an observation authored by the given expertId', async () => {
    obsCreateMock.mockResolvedValue({ id: 'obs-1' });
    await createObservation('fos-1', 'exp-1', {
      content: '  Morfología compatible con bivalvo  ',
      isPublic: true,
    });
    expect(obsCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          fossilId: 'fos-1',
          expertId: 'exp-1',
          content: 'Morfología compatible con bivalvo',
          isPublic: true,
        },
      }),
    );
  });

  it('defaults isPublic to true when omitted', async () => {
    obsCreateMock.mockResolvedValue({ id: 'obs-1' });
    await createObservation('fos-1', 'exp-1', { content: 'nota' });
    expect(obsCreateMock.mock.calls[0][0].data.isPublic).toBe(true);
  });

  it('rejects empty or whitespace-only content', async () => {
    await expect(
      createObservation('fos-1', 'exp-1', { content: '   ' }),
    ).rejects.toThrow('obligatorio');
    expect(obsCreateMock).not.toHaveBeenCalled();
  });

  it('rejects non-string content', async () => {
    await expect(
      createObservation('fos-1', 'exp-1', { content: 42 }),
    ).rejects.toThrow('obligatorio');
  });

  it('rejects content longer than the max length', async () => {
    await expect(
      createObservation('fos-1', 'exp-1', {
        content: 'x'.repeat(OBSERVATION_MAX_LENGTH + 1),
      }),
    ).rejects.toThrow('no puede superar');
  });

  it('rejects when the fossil does not exist', async () => {
    fossilFindUniqueMock.mockResolvedValue(null);
    await expect(
      createObservation('missing', 'exp-1', { content: 'nota' }),
    ).rejects.toThrow('Fósil no encontrado');
    expect(obsCreateMock).not.toHaveBeenCalled();
  });

  it('never writes fossil status — only expertObservation.create is called', async () => {
    obsCreateMock.mockResolvedValue({ id: 'obs-1' });
    await createObservation('fos-1', 'exp-1', { content: 'nota' });
    expect(obsCreateMock).toHaveBeenCalledTimes(1);
  });
});

// =====================================================================
// updateObservation / unpublishObservation — ownership rules
// =====================================================================

const storedObservation = {
  id: 'obs-1',
  fossilId: 'fos-1',
  expertId: 'exp-author',
  content: 'original',
  isPublic: true,
};

describe('updateObservation', () => {
  beforeEach(() => {
    obsFindUniqueMock.mockResolvedValue({ ...storedObservation });
    obsUpdateMock.mockResolvedValue({ ...storedObservation });
  });

  it('lets the author edit their own observation', async () => {
    await updateObservation('obs-1', { userId: 'exp-author', role: UserRole.EXPERTO }, {
      content: 'editada',
    });
    expect(obsUpdateMock).toHaveBeenCalledTimes(1);
  });

  it('lets SUPER_ADMIN edit another expert\'s observation', async () => {
    await updateObservation('obs-1', { userId: 'admin-1', role: UserRole.SUPER_ADMIN }, {
      content: 'corregida por admin',
    });
    expect(obsUpdateMock).toHaveBeenCalledTimes(1);
  });

  it('forbids an EXPERTO editing someone else\'s observation', async () => {
    await expect(
      updateObservation('obs-1', { userId: 'exp-other', role: UserRole.EXPERTO }, {
        content: 'intento',
      }),
    ).rejects.toBeInstanceOf(ObservationForbiddenError);
    expect(obsUpdateMock).not.toHaveBeenCalled();
  });

  it('forbids CIUDADANO and OPERADOR even on their own id', async () => {
    for (const role of [UserRole.CIUDADANO, UserRole.OPERADOR]) {
      obsFindUniqueMock.mockResolvedValue({
        ...storedObservation,
        expertId: 'citizen-1',
      });
      await expect(
        updateObservation('obs-1', { userId: 'citizen-1', role }, {
          content: 'x',
        }),
      ).rejects.toBeInstanceOf(ObservationForbiddenError);
    }
    expect(obsUpdateMock).not.toHaveBeenCalled();
  });

  it('strips fossilId, expertId and protected fields from the body', async () => {
    await updateObservation('obs-1', { userId: 'exp-author', role: UserRole.EXPERTO }, {
      content: 'nueva',
      isPublic: false,
      fossilId: 'fos-evil',
      expertId: 'exp-evil',
      createdAt: '1999-01-01',
    });
    const data = obsUpdateMock.mock.calls[0][0].data;
    expect(data).toEqual({ content: 'nueva', isPublic: false });
    expect(data).not.toHaveProperty('fossilId');
    expect(data).not.toHaveProperty('expertId');
  });

  it('validates content when content is provided', async () => {
    await expect(
      updateObservation('obs-1', { userId: 'exp-author', role: UserRole.EXPERTO }, {
        content: '',
      }),
    ).rejects.toThrow('obligatorio');
    expect(obsUpdateMock).not.toHaveBeenCalled();
  });

  it('allows updating only isPublic (republish)', async () => {
    obsFindUniqueMock.mockResolvedValue({ ...storedObservation, isPublic: false });
    await updateObservation('obs-1', { userId: 'exp-author', role: UserRole.EXPERTO }, {
      isPublic: true,
    });
    expect(obsUpdateMock.mock.calls[0][0].data).toEqual({ isPublic: true });
  });

  it('throws when the observation does not exist', async () => {
    obsFindUniqueMock.mockResolvedValue(null);
    await expect(
      updateObservation('missing', { userId: 'exp-author', role: UserRole.EXPERTO }, {}),
    ).rejects.toThrow('Observación no encontrada');
  });
});

describe('unpublishObservation', () => {
  beforeEach(() => {
    obsFindUniqueMock.mockResolvedValue({ ...storedObservation });
    obsUpdateMock.mockResolvedValue({ ...storedObservation, isPublic: false });
  });

  it('sets isPublic=false for the author', async () => {
    await unpublishObservation('obs-1', { userId: 'exp-author', role: UserRole.EXPERTO });
    expect(obsUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({ data: { isPublic: false } }),
    );
  });

  it('sets isPublic=false for SUPER_ADMIN on others\' observations', async () => {
    await unpublishObservation('obs-1', { userId: 'admin-1', role: UserRole.SUPER_ADMIN });
    expect(obsUpdateMock).toHaveBeenCalledTimes(1);
  });

  it('forbids non-author experts', async () => {
    await expect(
      unpublishObservation('obs-1', { userId: 'exp-other', role: UserRole.EXPERTO }),
    ).rejects.toBeInstanceOf(ObservationForbiddenError);
    expect(obsUpdateMock).not.toHaveBeenCalled();
  });
});

// =====================================================================
// Pure helpers
// =====================================================================

describe('assertObservationContent', () => {
  it('accepts valid content', () => {
    expect(() => assertObservationContent('texto válido')).not.toThrow();
  });
  it('rejects empty, whitespace and oversized content', () => {
    expect(() => assertObservationContent('')).toThrow();
    expect(() => assertObservationContent('   ')).toThrow();
    expect(() => assertObservationContent(null)).toThrow();
    expect(() =>
      assertObservationContent('x'.repeat(OBSERVATION_MAX_LENGTH + 1)),
    ).toThrow();
  });
});

describe('assertCanModifyObservation', () => {
  it('author and SUPER_ADMIN pass; others throw', () => {
    const obs = { expertId: 'exp-1' };
    expect(() =>
      assertCanModifyObservation(obs, { userId: 'exp-1', role: UserRole.EXPERTO }),
    ).not.toThrow();
    expect(() =>
      assertCanModifyObservation(obs, { userId: 'admin', role: UserRole.SUPER_ADMIN }),
    ).not.toThrow();
    expect(() =>
      assertCanModifyObservation(obs, { userId: 'exp-2', role: UserRole.EXPERTO }),
    ).toThrow(ObservationForbiddenError);
    expect(() =>
      assertCanModifyObservation(obs, { userId: 'exp-1', role: UserRole.CIUDADANO }),
    ).toThrow(ObservationForbiddenError);
  });
});

describe('extractObservationEditableFields', () => {
  it('keeps only content and isPublic', () => {
    const result = extractObservationEditableFields({
      content: 'a',
      isPublic: false,
      fossilId: 'x',
      expertId: 'y',
    });
    expect(result).toEqual({ content: 'a', isPublic: false });
  });
  it('handles non-object input', () => {
    expect(extractObservationEditableFields(null)).toEqual({});
    expect(extractObservationEditableFields('str')).toEqual({});
  });
});
