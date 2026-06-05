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
 *   when the expert clicks "Ver/Editar" or "Rechazar" on a card. The
 *   edit page must:
 *     1. Load the fossil via expertService.getFossilById(id).
 *     2. Pre-fill the 7 editable fields (title, description, fossilType,
 *        era, buildingRelation, latitude, longitude).
 *     3. Render a read-only photo gallery.
 *     4. Expose 4 action buttons: Guardar cambios, Aprobar, Rechazar, Cancelar.
 *     5. Gate on status === 'PENDIENTE' — non-pending fossils are read-only.
 *     6. Submit save → expertService.editFossil(id, data) → navigate back.
 *     7. Submit approve → expertService.approveFossil(id, comment?) → back.
 *     8. Submit reject → requires non-empty comment → rejectFossil(id, c) → back.
 *     9. Cancel → navigate back without calling any service.
 *
 * Contract locked by these tests (per design.md and spec R-Edit):
 *   - URL params drive the fossil id.
 *   - Service is the ONLY way to mutate fossil data (no inline state bypass).
 *   - All success paths return to /dashboard/expert.
 *   - Reject with empty comment is blocked client-side.
 */

const {
  getFossilByIdMock,
  editFossilMock,
  approveFossilMock,
  rejectFossilMock,
} = vi.hoisted(() => ({
  getFossilByIdMock: vi.fn(),
  editFossilMock: vi.fn(),
  approveFossilMock: vi.fn(),
  rejectFossilMock: vi.fn(),
}));

vi.mock('../services/expertService', () => ({
  expertService: {
    getFossilById: getFossilByIdMock,
    editFossil: editFossilMock,
    approveFossil: approveFossilMock,
    rejectFossil: rejectFossilMock,
    getPendingFossils: vi.fn(),
    getStats: vi.fn(),
  },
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
  name: 'Ammonite specimen',
  contact: undefined,
  ageRange: 'AGE_18_25',
  placeType: 'EDIFICIO',
  latitude: -27.5,
  longitude: -58.8,
  address: 'Calle 123, Ciudad',
  buildingRelation: 'PROPIETARIO',
  fossilType: 'MOLUSCO',
  era: 'MESOZOICO',
  internetConsultation: false,
  materialType: 'CALIZA',
  imagePath: 'f-1.jpg',
  comments: undefined,
  consent: true,
  status: 'PENDIENTE',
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
    approveFossilMock.mockReset();
    rejectFossilMock.mockReset();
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
    approveFossilMock.mockReset();
    rejectFossilMock.mockReset();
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

  it('pre-fills the title field with the fossil name', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    renderEditPage();

    const titleInput = (await screen.findByLabelText(/título/i)) as HTMLInputElement;
    expect(titleInput.value).toBe('Ammonite specimen');
  });

  it('pre-fills the description field with the fossil comments', async () => {
    getFossilByIdMock.mockResolvedValue({
      ...baseFossil,
      comments: 'A well-preserved specimen from the Jurrasic.',
    });
    renderEditPage();

    const descInput = (await screen.findByLabelText(/descripción/i)) as HTMLTextAreaElement;
    expect(descInput.value).toBe('A well-preserved specimen from the Jurrasic.');
  });

  it('pre-fills the latitude and longitude fields', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    renderEditPage();

    const latInput = (await screen.findByLabelText(/latitud/i)) as HTMLInputElement;
    const lngInput = (await screen.findByLabelText(/longitud/i)) as HTMLInputElement;
    expect(latInput.value).toBe('-27.5');
    expect(lngInput.value).toBe('-58.8');
  });

  it('renders a read-only photo gallery (image preview)', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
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
    approveFossilMock.mockReset();
    rejectFossilMock.mockReset();
    navigateMock.mockReset();
  });

  it('renders 4 action buttons: Guardar cambios, Aprobar, Rechazar, Cancelar', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    renderEditPage();

    expect(
      await screen.findByRole('button', { name: /guardar cambios/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^aprobar$/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^rechazar$/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^cancelar$/i }),
    ).toBeInTheDocument();
  });

  it('clicking "Guardar cambios" calls editFossil with the form data and navigates back', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    editFossilMock.mockResolvedValue({ ...baseFossil, fossilType: 'VERTEBRADO' });
    renderEditPage();

    // Modify the fossilType to triangulate that the form is bound, not hardcoded.
    const typeSelect = (await screen.findByLabelText(/tipo de fósil/i)) as HTMLSelectElement;
    fireEvent.change(typeSelect, { target: { value: 'VERTEBRADO' } });

    fireEvent.click(screen.getByRole('button', { name: /guardar cambios/i }));

    await waitFor(() => {
      expect(editFossilMock).toHaveBeenCalledTimes(1);
    });
    // The service MUST receive the id AND the form data (with the
    // edited fossilType). This proves the form is bound to the
    // submission payload.
    const [passedId, passedData] = editFossilMock.mock.calls[0] as [string, Record<string, unknown>];
    expect(passedId).toBe('f-1');
    expect(passedData.fossilType).toBe('VERTEBRADO');
    // On success the page MUST navigate back to the dashboard.
    expect(navigateMock).toHaveBeenCalledWith('/dashboard/expert');
  });

  it('clicking "Aprobar" calls approveFossil with the id and navigates back', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    approveFossilMock.mockResolvedValue({ ...baseFossil, status: 'APROBADO' });
    renderEditPage();

    fireEvent.click(await screen.findByRole('button', { name: /^aprobar$/i }));

    await waitFor(() => {
      expect(approveFossilMock).toHaveBeenCalledTimes(1);
      expect(approveFossilMock).toHaveBeenCalledWith('f-1', undefined);
      expect(navigateMock).toHaveBeenCalledWith('/dashboard/expert');
    });
  });

  it('clicking "Rechazar" with empty comment shows a validation error and does NOT call rejectFossil', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    renderEditPage();

    // The reject comment textarea is empty by default.
    fireEvent.click(await screen.findByRole('button', { name: /^rechazar$/i }));

    // The service MUST NOT be called — the comment is required (spec R-Reject).
    expect(rejectFossilMock).not.toHaveBeenCalled();
    // The page MUST show a validation message guiding the expert to
    // add a comment.
    expect(
      await screen.findByText(/el comentario es obligatorio|requerido|requiere un comentario/i),
    ).toBeInTheDocument();
  });

  it('clicking "Rechazar" with a non-empty comment calls rejectFossil(id, comment) and navigates back', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    rejectFossilMock.mockResolvedValue({ ...baseFossil, status: 'RECHAZADO' });
    renderEditPage();

    // Type a reject comment.
    const commentInput = (await screen.findByLabelText(
      /comentario de rechazo|comentario/i,
    )) as HTMLTextAreaElement;
    fireEvent.change(commentInput, { target: { value: 'Insufficient evidence' } });

    fireEvent.click(screen.getByRole('button', { name: /^rechazar$/i }));

    await waitFor(() => {
      expect(rejectFossilMock).toHaveBeenCalledTimes(1);
      expect(rejectFossilMock).toHaveBeenCalledWith('f-1', 'Insufficient evidence');
      expect(navigateMock).toHaveBeenCalledWith('/dashboard/expert');
    });
  });

  it('clicking "Cancelar" navigates back WITHOUT calling any service', async () => {
    getFossilByIdMock.mockResolvedValue(baseFossil);
    renderEditPage();

    fireEvent.click(await screen.findByRole('button', { name: /^cancelar$/i }));

    // Cancellation MUST NOT touch any service.
    expect(editFossilMock).not.toHaveBeenCalled();
    expect(approveFossilMock).not.toHaveBeenCalled();
    expect(rejectFossilMock).not.toHaveBeenCalled();
    // ...and MUST return to the dashboard.
    expect(navigateMock).toHaveBeenCalledWith('/dashboard/expert');
  });
});

describe('ExpertFossilEdit: status gate (non-pending fossils)', () => {
  beforeEach(() => {
    getFossilByIdMock.mockReset();
    editFossilMock.mockReset();
    approveFossilMock.mockReset();
    rejectFossilMock.mockReset();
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
    // The save / approve / reject buttons MUST be hidden (Cancelar is allowed).
    expect(
      screen.queryByRole('button', { name: /guardar cambios/i }),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: /^aprobar$/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^rechazar$/i })).toBeNull();
  });
});
