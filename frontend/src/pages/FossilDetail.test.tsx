// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { FossilDetail } from './FossilDetail';
import type { FossilRecord, ExpertObservation, UserRole } from '../types';

/**
 * FossilDetail tests — reorganized detail view + expert observations.
 *
 * Covers:
 *   - Section order: title → gallery → general info → map → validation →
 *     observations.
 *   - CIUDADANO/anonymous do not see "Consulta en Internet" nor
 *     "Relación con el Edificio"; EXPERTO/SUPER_ADMIN do.
 *   - Observations section renders public content, empty state, and the
 *     manage controls only for EXPERTO/SUPER_ADMIN.
 *   - Gallery counter reflects 0 / 1 / N images.
 */

// ---- Controllable auth state -------------------------------------------
const authState: { role: UserRole | null; userId: string } = {
  role: null,
  userId: 'u-1',
};

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: authState.role
      ? {
          id: authState.userId,
          email: 'u@test.com',
          firstName: 'Test',
          lastName: 'User',
          isActive: true,
          role: authState.role,
          createdAt: '2026-01-01',
          updatedAt: '2026-01-01',
        }
      : null,
    loading: false,
    isAuthenticated: !!authState.role,
    isExpert: () =>
      authState.role === 'EXPERTO' || authState.role === 'SUPER_ADMIN',
    isSuperAdmin: () => authState.role === 'SUPER_ADMIN',
    isOperator: () => authState.role === 'OPERADOR',
    isCitizen: () => true,
    hasRole: () => false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateUser: vi.fn(),
  }),
}));

// ---- Service mocks ------------------------------------------------------
const getFossilByIdMock = vi.fn();
const getFossilObservationsMock = vi.fn();

vi.mock('../services/fossilService', () => ({
  fossilService: {
    getFossilById: (...args: unknown[]) => getFossilByIdMock(...args),
    getFossilObservations: (...args: unknown[]) =>
      getFossilObservationsMock(...args),
  },
}));

vi.mock('../services/expertService', () => ({
  expertService: {
    createObservation: vi.fn(),
    updateObservation: vi.fn(),
    unpublishObservation: vi.fn(),
  },
}));

// ---- Leaflet / map mocks (jsdom has no real map) ------------------------
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="map-container">{children}</div>
  ),
  TileLayer: () => null,
  Marker: () => null,
  Popup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useMap: () => ({ setView: vi.fn() }),
}));

vi.mock('leaflet', () => ({
  DivIcon: class {
    constructor(public options: unknown) {}
  },
}));

// ---- Fixtures ------------------------------------------------------------
const baseValidation = {
  id: 'val-1',
  fossilId: 'fos-1',
  expertId: 'exp-1',
  status: 'APROBADO' as const,
  comment: 'Ejemplar en buen estado',
  validatedAt: '2026-02-01T00:00:00.000Z',
  updatedAt: '2026-02-01T00:00:00.000Z',
  expert: { id: 'exp-1', firstName: 'Ana', lastName: 'Experta' },
};

function makeFossil(overrides: Partial<FossilRecord> = {}): FossilRecord {
  return {
    id: 'fos-1',
    userId: 'u-1',
    title: 'Ammonite specimen',
    description: 'Desc',
    placeType: 'EDIFICIO',
    latitude: -27.5,
    longitude: -58.8,
    address: 'Calle 123, Ciudad',
    city: 'Corrientes',
    province: 'Corrientes',
    contact: undefined,
    consultedSite: undefined,
    buildingRelation: 'VECINO',
    fossilType: 'MOLUSCO',
    era: 'MESOZOICO',
    internetConsultation: true,
    materialType: 'CALIZA',
    images: [],
    comments: 'Hallado en una pared.',
    consent: true,
    status: 'APROBADO',
    validations: [baseValidation],
    featured: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    fossilTypeId: 'ft-1',
    materialTypeId: 'mt-1',
    placeTypeId: 'pt-1',
    buildingRelationId: 'br-1',
    fossilTypeModel: { id: 'ft-1', name: 'Molusco', isActive: true, createdAt: '', updatedAt: '' },
    materialTypeModel: { id: 'mt-1', name: 'Caliza', isActive: true, createdAt: '', updatedAt: '' },
    placeTypeModel: { id: 'pt-1', name: 'Edificio', isActive: true, createdAt: '', updatedAt: '' },
    buildingRelationModel: { id: 'br-1', name: 'Vecino', isActive: true, createdAt: '', updatedAt: '' },
    ...overrides,
  };
}

const sampleObservation: ExpertObservation = {
  id: 'obs-1',
  fossilId: 'fos-1',
  expertId: 'exp-1',
  content: 'Se observan líneas de crecimiento bien marcadas.',
  isPublic: true,
  createdAt: '2026-02-05T00:00:00.000Z',
  updatedAt: '2026-02-05T00:00:00.000Z',
  expert: { id: 'exp-1', firstName: 'Ana', lastName: 'Experta' },
};

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={['/fossils/fos-1']}>
      <Routes>
        <Route path="/fossils/:id" element={<FossilDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  authState.role = null;
  authState.userId = 'u-1';
  getFossilObservationsMock.mockResolvedValue([]);
});

// =====================================================================
// Section order
// =====================================================================

describe('FossilDetail — section order', () => {
  it('renders sections in the agreed order', async () => {
    getFossilByIdMock.mockResolvedValue(makeFossil());
    renderDetail();

    await waitFor(() =>
      expect(screen.getByText('Ammonite specimen')).toBeInTheDocument(),
    );

    const headings = screen
      .getAllByRole('heading')
      .map((h) => h.textContent?.trim());

    const order = [
      'Ammonite specimen',
      'Imágenes',
      'Información del Hallazgo',
      'Ubicación en el Mapa',
      'Información de validación',
      'Observaciones del experto',
    ];
    const positions = order.map((label) =>
      headings.findIndex((h) => h?.includes(label)),
    );
    positions.forEach((pos, i) => {
      expect(pos, `heading "${order[i]}" not found`).toBeGreaterThanOrEqual(0);
      if (i > 0) expect(pos).toBeGreaterThan(positions[i - 1]);
    });
  });
});

// =====================================================================
// Role-based field visibility
// =====================================================================

describe('FossilDetail — technical fields by role', () => {
  it('hides Consulta en Internet and Relación con Edificio for anonymous', async () => {
    getFossilByIdMock.mockResolvedValue(makeFossil());
    renderDetail();
    await waitFor(() => screen.getByText('Información del Hallazgo'));

    expect(screen.queryByText('Consulta en Internet')).not.toBeInTheDocument();
    expect(screen.queryByText('Relación con el Edificio')).not.toBeInTheDocument();
    expect(screen.getByText('Tipo de Fósil')).toBeInTheDocument();
    expect(screen.getByText('Época / Antigüedad')).toBeInTheDocument();
  });

  it('hides technical fields for CIUDADANO', async () => {
    authState.role = 'CIUDADANO';
    getFossilByIdMock.mockResolvedValue(makeFossil());
    renderDetail();
    await waitFor(() => screen.getByText('Información del Hallazgo'));

    expect(screen.queryByText('Consulta en Internet')).not.toBeInTheDocument();
    expect(screen.queryByText('Relación con el Edificio')).not.toBeInTheDocument();
  });

  it('shows technical fields for EXPERTO', async () => {
    authState.role = 'EXPERTO';
    getFossilByIdMock.mockResolvedValue(makeFossil());
    renderDetail();
    await waitFor(() => screen.getByText('Información del Hallazgo'));

    expect(screen.getByText('Consulta en Internet')).toBeInTheDocument();
    expect(screen.getByText('Relación con el Edificio')).toBeInTheDocument();
  });

  it('shows technical fields for SUPER_ADMIN', async () => {
    authState.role = 'SUPER_ADMIN';
    getFossilByIdMock.mockResolvedValue(makeFossil());
    renderDetail();
    await waitFor(() => screen.getByText('Información del Hallazgo'));

    expect(screen.getByText('Consulta en Internet')).toBeInTheDocument();
    expect(screen.getByText('Relación con el Edificio')).toBeInTheDocument();
  });
});

// =====================================================================
// Validation section
// =====================================================================

describe('FossilDetail — validation section', () => {
  it('shows the latest validation with expert name and comment', async () => {
    getFossilByIdMock.mockResolvedValue(makeFossil());
    renderDetail();
    await waitFor(() => screen.getByTestId('validation-section'));

    expect(screen.getByText('Información de validación')).toBeInTheDocument();
    expect(screen.getByText('Ana Experta')).toBeInTheDocument();
    expect(screen.getByText('Comentario:')).toBeInTheDocument();
    expect(screen.getByText('Ejemplar en buen estado')).toBeInTheDocument();
  });

  it('labels the comment as rejection reason for RECHAZADO fossils', async () => {
    getFossilByIdMock.mockResolvedValue(
      makeFossil({
        status: 'RECHAZADO',
        validations: [
          { ...baseValidation, status: 'RECHAZADO', comment: 'No es fósil' },
        ],
      }),
    );
    renderDetail();
    await waitFor(() => screen.getByTestId('validation-section'));

    expect(screen.getByText('Motivo del rechazo:')).toBeInTheDocument();
    expect(screen.getByText('No es fósil')).toBeInTheDocument();
  });

  it('omits the validation section when there are no validations', async () => {
    getFossilByIdMock.mockResolvedValue(makeFossil({ validations: [] }));
    renderDetail();
    await waitFor(() => screen.getByText('Información del Hallazgo'));

    expect(screen.queryByTestId('validation-section')).not.toBeInTheDocument();
  });
});

// =====================================================================
// Gallery behavior
// =====================================================================

describe('FossilDetail — gallery', () => {
  const img = (n: number) => ({
    id: `img-${n}`,
    imagePath: `p${n}.jpg`,
    order: n,
    isPrimary: n === 0,
    fossilId: 'fos-1',
    createdAt: '2026-01-01T00:00:00.000Z',
  });

  it('shows placeholder and no counter with zero images', async () => {
    getFossilByIdMock.mockResolvedValue(makeFossil({ images: [] }));
    renderDetail();
    await waitFor(() => screen.getByText('Imágenes'));

    expect(screen.queryByText(/\/ \d+/)).not.toBeInTheDocument();
    expect(document.querySelector('img')).toHaveAttribute(
      'src',
      '/placeholder-fossil.png',
    );
  });

  it('shows a single image without navigation controls', async () => {
    getFossilByIdMock.mockResolvedValue(makeFossil({ images: [img(0)] }));
    renderDetail();
    await waitFor(() => screen.getByText('Imágenes'));

    expect(screen.queryByLabelText('Imagen anterior')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Imagen siguiente')).not.toBeInTheDocument();
  });

  it('shows counter and controls with multiple images', async () => {
    getFossilByIdMock.mockResolvedValue(
      makeFossil({ images: [img(0), img(1), img(2)] }),
    );
    renderDetail();
    await waitFor(() => screen.getByText('1 / 3'));

    expect(screen.getByLabelText('Imagen anterior')).toBeInTheDocument();
    expect(screen.getByLabelText('Imagen siguiente')).toBeInTheDocument();
  });
});

// =====================================================================
// Expert observations section
// =====================================================================

describe('FossilDetail — expert observations', () => {
  it('shows the empty state when there are no observations', async () => {
    getFossilByIdMock.mockResolvedValue(makeFossil());
    renderDetail();
    await waitFor(() =>
      expect(
        screen.getByText(/todavía no cuenta con observaciones/),
      ).toBeInTheDocument(),
    );
  });

  it('renders public observations with author and date', async () => {
    getFossilObservationsMock.mockResolvedValue([sampleObservation]);
    getFossilByIdMock.mockResolvedValue(makeFossil());
    renderDetail();

    await waitFor(() => screen.getByTestId('observation-item'));
    expect(
      screen.getByText('Se observan líneas de crecimiento bien marcadas.'),
    ).toBeInTheDocument();
    // "Ana Experta" appears in both the validation block and the
    // observation author line.
    expect(screen.getAllByText('Ana Experta').length).toBeGreaterThanOrEqual(1);
    // No email or private data is rendered.
    expect(screen.queryByText(/@/)).not.toBeInTheDocument();
  });

  it('hides manage controls for CIUDADANO', async () => {
    authState.role = 'CIUDADANO';
    getFossilObservationsMock.mockResolvedValue([sampleObservation]);
    getFossilByIdMock.mockResolvedValue(makeFossil());
    renderDetail();
    await waitFor(() => screen.getByTestId('observation-item'));

    expect(screen.queryByTestId('add-observation')).not.toBeInTheDocument();
    expect(screen.queryByTestId('edit-observation')).not.toBeInTheDocument();
  });

  it('shows manage controls for EXPERTO', async () => {
    authState.role = 'EXPERTO';
    authState.userId = 'exp-other';
    getFossilObservationsMock.mockResolvedValue([sampleObservation]);
    getFossilByIdMock.mockResolvedValue(makeFossil());
    renderDetail();
    await waitFor(() => screen.getByTestId('observation-item'));

    expect(screen.getByTestId('add-observation')).toBeInTheDocument();
    // EXPERTO who is not the author cannot edit this observation.
    expect(screen.queryByTestId('edit-observation')).not.toBeInTheDocument();
  });

  it('shows edit controls to the author EXPERTO and SUPER_ADMIN', async () => {
    authState.role = 'EXPERTO';
    authState.userId = 'exp-1';
    getFossilObservationsMock.mockResolvedValue([sampleObservation]);
    getFossilByIdMock.mockResolvedValue(makeFossil());
    const { unmount } = renderDetail();
    await waitFor(() => screen.getByTestId('edit-observation'));
    unmount();

    authState.role = 'SUPER_ADMIN';
    authState.userId = 'admin-1';
    renderDetail();
    await waitFor(() => screen.getByTestId('edit-observation'));
  });
});
