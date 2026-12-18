// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { FossilRecord } from '../types';

/**
 * WU5 acceptance tests — ExpertFossilEdit (tasks 5.1 + 5.2).
 *
 * Why this test file exists:
 *   The expert dashboard navigates to /dashboard/expert/fossils/:id/edit
 *   when the expert clicks "Ver/Editar" on a card. The edit page is
 *   DEDICATED TO EDITING DATA ONLY — approve/reject actions happen
 *   from the ExpertDashboard, not here. This separation prevents
 *   accidental approvals while the expert is editing fields.
 *
 *   The edit page must:
 *     1. Load the fossil via expertService.getFossilById(id).
 *     2. Pre-fill the 5 editable fields (title, description, fossilType,
 *        era, buildingRelation).
 *     3. Render a read-only photo gallery.
 *     4. Expose 2 action buttons: Guardar cambios, Cancelar.
 *     5. Gate on status === 'PENDIENTE' — non-pending fossils are read-only.
 *     6. Submit save → expertService.editFossil(id, data) → navigate back.
 *     7. Cancel → navigate back without calling any service.
 *
 * Contract locked by these tests (per design.md and spec R-Edit):
 *   - URL params drive the fossil id.
 *   - Service is the ONLY way to mutate fossil data (no inline state bypass).
 *   - All success paths return to /dashboard/expert.
 */

const {
  getFossilByIdMock,
  editFossilMock,
  createObservationMock,
  updateObservationMock,
  unpublishObservationMock,
} = vi.hoisted(() => ({
  getFossilByIdMock: vi.fn(),
  editFossilMock: vi.fn(),
  createObservationMock: vi.fn(),
  updateObservationMock: vi.fn(),
  unpublishObservationMock: vi.fn(),
}));

vi.mock('../services/expertService', () => ({
  expertService: {
    getFossilById: getFossilByIdMock,
    editFossil: editFossilMock,
    getPendingFossils: vi.fn(),
    getStats: vi.fn(),
    createObservation: createObservationMock,
    updateObservation: updateObservationMock,
    unpublishObservation: unpublishObservationMock,
  },
}));

// The page loads catalog dropdowns via catalogService (raw axios) and
// renders ExpertObservations, which needs an auth context. Mock both.
vi.mock('../services/catalogService', () => ({
  catalogService: {
    getActiveFossilTypes: vi.fn().mockResolvedValue([
      { id: 'fossil-type-1', name: 'Molusco', isActive: true, createdAt: '', updatedAt: '' },
      { id: 'fossil-type-2', name: 'Vertebrado', isActive: true, createdAt: '', updatedAt: '' },
    ]),
    getActiveMaterialTypes: vi.fn().mockResolvedValue([]),
    getActivePlaceTypes: vi.fn().mockResolvedValue([]),
    getActiveBuildingRelations: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../services/fossilService', () => ({
  fossilService: {
    getFossilObservations: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'exp-1', role: 'EXPERTO', firstName: 'Exp', lastName: 'erto' },
    loading: false,
    isAuthenticated: true,
    hasRole: () => true,
    isSuperAdmin: () => false,
    isExpert: () => true,
    isOperator: () => false,
    isCitizen: () => true,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateUser: vi.fn(),
  }),
}));

// Capture navigation calls so we can assert the page returns to the
// expert dashboard on success / cancel.
const { navigateMock } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

import { ExpertFossilEdit } from './ExpertFossilEdit';

const baseFossil: FossilRecord = {
  id: 'f-1',
  userId: 'u-1',
  title: 'Ammonite specimen',
  contact: undefined,
  latitude: -27.5,
  longitude: -58.8,
  address: 'Calle 123, Ciudad',
  fossilTypeId: 'fossil-type-1',
  materialTypeId: 'material-type-1',
  placeTypeId: 'place-type-1',
  buildingRelationId: 'building-relation-1',
  era: 'MESOZOICO',
  internetConsultation: false,
  images: [],
  comments: undefined,
  consent: true,
  status: 'PENDIENTE',
  featured: false,
  validations: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function renderEditPage(id = 'f-1') {
  return render(
    <MemoryRouter initialEntries={[`/dashboard/expert/fossils/${id}/edit`]}>
      <Routes>
        <Route
          path="/dashboard/expert/fossils/:id/edit"
          element={<ExpertFossilEdit />}
        />
        <Route
          path="/dashboard/expert"
          element={<div data-testid="dashboard-stub">dashboard</div>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ExpertFossilEdit: loading and error states', () => {
  beforeEach(() => {
    getFossilByIdMock.mockReset();
    editFossilMock.mockReset();
    navigateMock.mockReset();
  });

  it('shows a loading indicator while the fossil is being fetched', () => {
    getFossilByIdMock.mockReturnValue(new Promise(() => {})); // never resolves
    renderEditPage();
    // The page MUST show some loading affordance (skeleton or text)
    // before the data arrives. We don't lock the specific UI — only
    // that the form is NOT rendered yet.
    expect(screen.queryByRole('textbox', { name: /título/i })).toBeNull();
  });

  it('shows an error message when getFossilById fails (e.g. 404)', async () => {
    getFossilByIdMock.mockRejectedValue(new Error('Fósil no encontrado'));
    renderEditPage();

    await waitFor(() => {
      expect(
        screen.getByText(/no se pudo cargar el fósil/i),
      ).toBeInTheDocument();
    });
  });
});

describe('ExpertFossilEdit: form pre-fill', () => {
  beforeEach(() => {
    getFossilByIdMock.mockReset();
    editFossilMock.mockReset();
    navigateMock.mockReset();
  });

  it('calls expertService.getFossilById with the id from the URL', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    renderEditPage('f-42');

    await waitFor(() => {
      expect(getFossilByIdMock).toHaveBeenCalledTimes(1);
      expect(getFossilByIdMock).toHaveBeenCalledWith('f-42');
    });
  });

  it('pre-fills the title field with the fossil title', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    renderEditPage();

    const titleInput = (await screen.findByLabelText(/título/i)) as HTMLInputElement;
    expect(titleInput.value).toBe('Ammonite specimen');
  });

  it('pre-fills the description field with the fossil description', async () => {
    getFossilByIdMock.mockResolvedValue({
      ...baseFossil,
      description: 'A well-preserved specimen from the Jurrasic.',
    });
    renderEditPage();

    const descInput = (await screen.findByLabelText(/descripción/i)) as HTMLTextAreaElement;
    expect(descInput.value).toBe('A well-preserved specimen from the Jurrasic.');
  });

  it('renders a read-only photo gallery (image preview)', async () => {
    getFossilByIdMock.mockResolvedValue({
      ...baseFossil,
      fossilType: 'MOLUSCO',
      images: [
        {
          id: 'img-1',
          imagePath: 'f-1.jpg',
          order: 0,
          isPrimary: true,
          fossilId: 'f-1',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });
    renderEditPage();

    await waitFor(() => {
      // The gallery MUST show the image (read-only).
      const img = screen.getByRole('img', { name: /molusco/i });
      expect(img).toBeInTheDocument();
      // The page MUST NOT expose a file input for re-uploading.
      // (The expert reviews photos but does not replace them.)
      expect(screen.queryByLabelText(/subir imagen/i)).toBeNull();
    });
  });
});

describe('ExpertFossilEdit: action buttons (pending fossil)', () => {
  beforeEach(() => {
    getFossilByIdMock.mockReset();
    editFossilMock.mockReset();
    navigateMock.mockReset();
  });

  it('renders 2 action buttons: Guardar cambios and Cancelar', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    renderEditPage();

    expect(
      await screen.findByRole('button', { name: /guardar cambios/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^cancelar$/i }),
    ).toBeInTheDocument();
    // Approve/reject are handled from the dashboard, not the edit page.
    expect(screen.queryByRole('button', { name: /^aprobar$/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^rechazar$/i })).toBeNull();
  });

  it('clicking "Guardar cambios" calls editFossil with the form data and navigates back', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    editFossilMock.mockResolvedValue({ ...baseFossil, fossilTypeId: 'fossil-type-2' });
    renderEditPage();

    // Modify the fossil type to triangulate that the form is bound, not hardcoded.
    const typeSelect = (await screen.findByLabelText(/tipo de fósil/i)) as HTMLSelectElement;
    fireEvent.change(typeSelect, { target: { value: 'fossil-type-2' } });

    // jsdom does not dispatch the form submit event on button click, so
    // submit the form directly (the button is type="submit" inside it).
    const form = screen.getByRole('button', { name: /guardar cambios/i }).closest('form')!;
    fireEvent.submit(form);

    // Saving goes through a confirmation modal; its "Guardar cambios"
    // button performs the action.
    const saveButtons = await screen.findAllByRole('button', {
      name: /guardar cambios/i,
    });
    fireEvent.click(saveButtons[saveButtons.length - 1]!);

    await waitFor(() => {
      expect(editFossilMock).toHaveBeenCalledTimes(1);
    });
    // The service MUST receive the id AND the form data (with the
    // edited fossilTypeId). This proves the form is bound to the
    // submission payload.
    const [passedId, passedData] = editFossilMock.mock.calls[0] as [string, Record<string, unknown>];
    expect(passedId).toBe('f-1');
    expect(passedData.fossilTypeId).toBe('fossil-type-2');
    // On success the page navigates back after a short confirmation delay.
    await waitFor(
      () => {
        expect(navigateMock).toHaveBeenCalledWith('/dashboard/expert');
      },
      { timeout: 3000 },
    );
  });

  it('clicking "Cancelar" navigates back WITHOUT calling any service', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    renderEditPage();

    fireEvent.click(await screen.findByRole('button', { name: /^cancelar$/i }));

    // Cancellation MUST NOT touch any service.
    expect(editFossilMock).not.toHaveBeenCalled();
    // ...and MUST return to the dashboard.
    expect(navigateMock).toHaveBeenCalledWith('/dashboard/expert');
  });
});

describe('ExpertFossilEdit: status gate (non-pending fossils)', () => {
  beforeEach(() => {
    getFossilByIdMock.mockReset();
    editFossilMock.mockReset();
    navigateMock.mockReset();
  });

  it('shows an error and hides action buttons when fossil.status is not PENDIENTE', async () => {
    // Triangulation: an already-APROBADO fossil must NOT be editable.
    getFossilByIdMock.mockResolvedValue({ ...baseFossil, status: 'APROBADO' });
    renderEditPage();

    // The page MUST communicate that the fossil is read-only.
    expect(
      await screen.findByText(/no se puede editar|ya fue procesado|estado no permite/i),
    ).toBeInTheDocument();
    // The save button MUST be hidden (Cancelar is allowed).
    expect(
      screen.queryByRole('button', { name: /guardar cambios/i }),
    ).toBeNull();
  });
});
