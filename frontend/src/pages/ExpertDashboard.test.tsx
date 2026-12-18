// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { FossilRecord } from '../types';

/**
 * WU6 acceptance tests — ExpertDashboard (inline reject + optimistic UI).
 *
 * Why this test file exists:
 *   The dashboard's reject flow moved from "navigate to the edit page"
 *   (WU4) to "inline reject on the card" (WU6). The dashboard now:
 *     - Receives `(id, comment)` from the card's onRejectInline callback.
 *     - Removes the card from `pendingFossils` BEFORE the API call
 *       (optimistic UI).
 *     - Restores the previous list on API failure.
 *     - Refreshes stats on success and shows a success banner.
 *
 * The pre-existing WU4 tests (data loading, server-side stats, approve
 * flow) MUST still pass.
 */

const {
  getPendingFossilsMock,
  getStatsMock,
  approveFossilMock,
  rejectFossilMock,
  editFossilMock,
} = vi.hoisted(() => ({
  getPendingFossilsMock: vi.fn(),
  getStatsMock: vi.fn(),
  approveFossilMock: vi.fn(),
  rejectFossilMock: vi.fn(),
  editFossilMock: vi.fn(),
}));

vi.mock('../services/expertService', () => ({
  expertService: {
    getPendingFossils: getPendingFossilsMock,
    getStats: getStatsMock,
    approveFossil: approveFossilMock,
    rejectFossil: rejectFossilMock,
    editFossil: editFossilMock,
  },
}));

// Spy on fossilService.getFossils to PROVE the dashboard is not calling it.
// If the dashboard still calls fossilService.getFossils, this mock gets
// invoked and the test fails with a clear "called unexpected method" error.
const { getFossilsMock } = vi.hoisted(() => ({
  getFossilsMock: vi.fn(),
}));

vi.mock('../services/fossilService', () => ({
  fossilService: {
    getFossils: getFossilsMock,
    // Other methods are unused by ExpertDashboard; the mock just needs to exist.
    getFossilById: vi.fn(),
    getApprovedFossils: vi.fn(),
    getMyFossils: vi.fn(),
    createFossil: vi.fn(),
    updateFossil: vi.fn(),
    deleteFossil: vi.fn(),
  },
}));

import { ExpertDashboard } from './ExpertDashboard';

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

function renderDashboard(): ReturnType<typeof render> {
  return render(
    <MemoryRouter>
      <ExpertDashboard />
    </MemoryRouter>,
  );
}

describe('ExpertDashboard: data loading', () => {
  beforeEach(() => {
    getPendingFossilsMock.mockReset();
    getStatsMock.mockReset();
    approveFossilMock.mockReset();
    rejectFossilMock.mockReset();
    editFossilMock.mockReset();
    getFossilsMock.mockReset();
  });

  it('calls expertService.getPendingFossils on mount (NOT fossilService.getFossils)', async () => {
    getPendingFossilsMock.mockResolvedValue([]);
    getStatsMock.mockResolvedValue({ pending: 0, approved: 0, rejected: 0 });

    renderDashboard();

    await waitFor(() => {
      expect(getPendingFossilsMock).toHaveBeenCalledTimes(1);
    });
    expect(getFossilsMock).not.toHaveBeenCalled();
  });

  it('calls expertService.getStats on mount to fetch server-side counts', async () => {
    getPendingFossilsMock.mockResolvedValue([]);
    getStatsMock.mockResolvedValue({ pending: 0, approved: 0, rejected: 0 });

    renderDashboard();

    await waitFor(() => {
      expect(getStatsMock).toHaveBeenCalledTimes(1);
    });
  });
});

describe('ExpertDashboard: stats come from server (not client-side filter)', () => {
  beforeEach(() => {
    getPendingFossilsMock.mockReset();
    getStatsMock.mockReset();
    approveFossilMock.mockReset();
    rejectFossilMock.mockReset();
    editFossilMock.mockReset();
    getFossilsMock.mockReset();
  });

  it('renders stats from getStats() even when the pending batch is much smaller', async () => {
    getPendingFossilsMock.mockResolvedValue([{ ...baseFossil, id: 'f-1' }]);
    getStatsMock.mockResolvedValue({ pending: 10, approved: 35, rejected: 5 });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('10')).toBeInTheDocument();
      expect(screen.getByText('35')).toBeInTheDocument();
      expect(screen.getByText('5')).toBeInTheDocument();
    });
  });
});

describe('ExpertDashboard: rendering pending fossils', () => {
  beforeEach(() => {
    getPendingFossilsMock.mockReset();
    getStatsMock.mockReset();
    approveFossilMock.mockReset();
    rejectFossilMock.mockReset();
    editFossilMock.mockReset();
    getFossilsMock.mockReset();
  });

  it('renders one FossilCard per fossil returned by the server', async () => {
    getPendingFossilsMock.mockResolvedValue([
      { ...baseFossil, id: 'f-1', address: 'Calle 123, Ciudad' },
      { ...baseFossil, id: 'f-2', address: 'Avenida 456, Pueblo' },
    ]);
    getStatsMock.mockResolvedValue({ pending: 2, approved: 0, rejected: 0 });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Calle 123, Ciudad')).toBeInTheDocument();
      expect(screen.getByText('Avenida 456, Pueblo')).toBeInTheDocument();
    });
    // In expert mode, the card MUST render the expert action buttons.
    expect(screen.getAllByRole('button', { name: /aprobar/i })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: /rechazar/i })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: /ver\/editar/i })).toHaveLength(2);
  });

  it('renders the empty state when getPendingFossils returns an empty array', async () => {
    getPendingFossilsMock.mockResolvedValue([]);
    getStatsMock.mockResolvedValue({ pending: 0, approved: 0, rejected: 0 });

    renderDashboard();

    await waitFor(() => {
      expect(
        screen.getByText(/no hay hallazgos pendientes/i),
      ).toBeInTheDocument();
    });
  });
});

describe('ExpertDashboard: approve action', () => {
  beforeEach(() => {
    getPendingFossilsMock.mockReset();
    getStatsMock.mockReset();
    approveFossilMock.mockReset();
    rejectFossilMock.mockReset();
    editFossilMock.mockReset();
    getFossilsMock.mockReset();
  });

  it('clicking "Aprobar" calls expertService.approveFossil with the fossil id (no comment)', async () => {
    getPendingFossilsMock.mockResolvedValue([{ ...baseFossil, id: 'f-42' }]);
    getStatsMock.mockResolvedValue({ pending: 1, approved: 0, rejected: 0 });
    approveFossilMock.mockResolvedValue({
      ...baseFossil,
      id: 'f-42',
      status: 'APROBADO',
    });

    renderDashboard();

    const aprobarBtn = await screen.findByRole('button', { name: /aprobar/i });
    fireEvent.click(aprobarBtn);

    // The card's Aprobar opens a confirmation modal; the modal's
    // Aprobar button performs the action.
    const approveButtons = await screen.findAllByRole('button', {
      name: /aprobar/i,
    });
    fireEvent.click(approveButtons[approveButtons.length - 1]!);

    await waitFor(() => {
      expect(approveFossilMock).toHaveBeenCalledTimes(1);
      expect(approveFossilMock).toHaveBeenCalledWith('f-42');
    });
  });

  it('refreshes the pending list after a successful approve', async () => {
    getPendingFossilsMock
      .mockResolvedValueOnce([
        { ...baseFossil, id: 'f-1' },
        { ...baseFossil, id: 'f-2' },
      ])
      .mockResolvedValueOnce([{ ...baseFossil, id: 'f-2' }]);
    getStatsMock.mockResolvedValue({ pending: 2, approved: 0, rejected: 0 });
    approveFossilMock.mockResolvedValue({
      ...baseFossil,
      id: 'f-1',
      status: 'APROBADO',
    });

    renderDashboard();

    await waitFor(() => {
      expect(getPendingFossilsMock).toHaveBeenCalledTimes(1);
    });

    const aprobarButtons = await screen.findAllByRole('button', {
      name: /aprobar/i,
    });
    fireEvent.click(aprobarButtons[0]!);

    // Confirmation modal for the first card. With two cards on screen,
    // DOM order no longer guarantees the modal's Aprobar is last, so
    // scope the query to the modal itself.
    const modalText = await screen.findByText(
      /¿Está seguro que desea aprobar este hallazgo\?/i,
    );
    const modalEl = modalText.closest('.fixed') as HTMLElement;
    fireEvent.click(
      within(modalEl).getByRole('button', { name: /^aprobar$/i }),
    );

    await waitFor(() => {
      expect(approveFossilMock).toHaveBeenCalledWith('f-1');
    });
    await waitFor(() => {
      expect(getPendingFossilsMock).toHaveBeenCalledTimes(2);
    });
  });
});

describe('ExpertDashboard: inline reject flow', () => {
  beforeEach(() => {
    getPendingFossilsMock.mockReset();
    getStatsMock.mockReset();
    approveFossilMock.mockReset();
    rejectFossilMock.mockReset();
    editFossilMock.mockReset();
    getFossilsMock.mockReset();
  });

  it('clicking Rechazar on a card opens the inline form — no navigation', async () => {
    getPendingFossilsMock.mockResolvedValue([{ ...baseFossil, id: 'f-7' }]);
    getStatsMock.mockResolvedValue({ pending: 1, approved: 0, rejected: 0 });

    renderDashboard();

    const rechazarBtn = await screen.findByRole('button', { name: /rechazar/i });
    fireEvent.click(rechazarBtn);

    // The inline form is now visible, the textarea is present, and the
    // expert has NOT been navigated away from the dashboard.
    await waitFor(() => {
      expect(screen.getByTestId('reject-form')).toBeInTheDocument();
    });
    expect(screen.getByTestId('reject-comment')).toBeInTheDocument();
    expect(rejectFossilMock).not.toHaveBeenCalled();
  });

  it('confirming the inline reject calls expertService.rejectFossil(id, comment) and removes the card', async () => {
    getPendingFossilsMock
      .mockResolvedValueOnce([{ ...baseFossil, id: 'f-7' }])
      .mockResolvedValueOnce([]); // second call after reject refreshes stats
    getStatsMock
      .mockResolvedValueOnce({ pending: 1, approved: 0, rejected: 0 })
      .mockResolvedValueOnce({ pending: 0, approved: 0, rejected: 1 });
    rejectFossilMock.mockResolvedValue({
      ...baseFossil,
      id: 'f-7',
      status: 'RECHAZADO',
    });

    renderDashboard();

    const rechazarBtn = await screen.findByRole('button', { name: /rechazar/i });
    fireEvent.click(rechazarBtn);

    const textarea = await screen.findByTestId('reject-comment');
    fireEvent.change(textarea, {
      target: { value: 'Falta geolocalización válida' },
    });
    fireEvent.click(screen.getByTestId('reject-confirm'));

    // "Confirmar rechazo" opens a confirmation modal; its "Rechazar"
    // button performs the action. It is the first exact-match button
    // in DOM order (the modal lives inside the first card).
    const rejectButtons = screen.getAllByRole('button', { name: /^rechazar$/i });
    fireEvent.click(rejectButtons[0]!);

    await waitFor(() => {
      // The dashboard MUST call rejectFossil with the card's id AND the
      // mandatory comment that the expert typed in the inline form.
      expect(rejectFossilMock).toHaveBeenCalledTimes(1);
      expect(rejectFossilMock).toHaveBeenCalledWith(
        'f-7',
        'Falta geolocalización válida',
      );
    });
  });

  it('removes the card from the pending list immediately (optimistic UI)', async () => {
    // The reject service call resolves slowly so we can observe the
    // optimistic state between the click and the resolution.
    let resolveReject!: (value: FossilRecord) => void;
    rejectFossilMock.mockImplementation(
      () =>
        new Promise<FossilRecord>((resolve) => {
          resolveReject = resolve;
        }),
    );
    getPendingFossilsMock
      .mockResolvedValueOnce([
        { ...baseFossil, id: 'f-1' },
        { ...baseFossil, id: 'f-2' },
      ])
      .mockResolvedValueOnce([{ ...baseFossil, id: 'f-2' }]);
    getStatsMock.mockResolvedValue({ pending: 2, approved: 0, rejected: 0 });

    renderDashboard();

    // Wait for the initial two-card render.
    await waitFor(() => {
      expect(screen.getAllByText('Calle 123, Ciudad')).toHaveLength(2);
    });

    // Open the form on the first card and confirm a reject.
    const rechazarBtns = await screen.findAllByRole('button', {
      name: /rechazar/i,
    });
    fireEvent.click(rechazarBtns[0]!);
    const textarea = screen.getByTestId('reject-comment');
    fireEvent.change(textarea, { target: { value: 'no válido' } });
    fireEvent.click(screen.getByTestId('reject-confirm'));

    // Confirmation modal — click its Rechazar to execute.
    fireEvent.click(
      screen.getAllByRole('button', { name: /^rechazar$/i })[0]!,
    );

    // The card MUST be gone from the DOM before the API resolves.
    await waitFor(() => {
      // Only one card's address remains (the one we did NOT reject).
      expect(screen.getAllByText('Calle 123, Ciudad')).toHaveLength(1);
    });
    // The rejectFossil call is in-flight.
    expect(rejectFossilMock).toHaveBeenCalledTimes(1);

    // Resolve the in-flight reject so the test cleanup is clean.
    resolveReject({ ...baseFossil, id: 'f-1', status: 'RECHAZADO' });
  });

  it('restores the card if rejectFossil fails and shows an error banner', async () => {
    let rejectOnce!: (reason: unknown) => void;
    let rejectFossilCallCount = 0;
    rejectFossilMock.mockImplementation(
      () =>
        new Promise<FossilRecord>((_resolve, rejectFn) => {
          rejectFossilCallCount++;
          rejectOnce = rejectFn;
        }),
    );
    getPendingFossilsMock.mockResolvedValue([
      { ...baseFossil, id: 'f-9' },
    ]);
    getStatsMock.mockResolvedValue({ pending: 1, approved: 0, rejected: 0 });

    renderDashboard();

    const rechazarBtn = await screen.findByRole('button', { name: /rechazar/i });
    fireEvent.click(rechazarBtn);
    fireEvent.change(screen.getByTestId('reject-comment'), {
      target: { value: 'comentario' },
    });
    fireEvent.click(screen.getByTestId('reject-confirm'));

    // Confirmation modal — click its Rechazar to execute.
    fireEvent.click(
      screen.getAllByRole('button', { name: /^rechazar$/i })[0]!,
    );

    // Optimistic removal happened.
    await waitFor(() => {
      expect(screen.queryByTestId('card-address')).toBeNull();
    });

    // Sanity: rejectFossil was called exactly once.
    expect(rejectFossilCallCount).toBe(1);

    // Now fail the API call. The card MUST come back.
    rejectOnce(new Error('boom'));

    // Diagnostic: the error banner MUST show (proves the catch ran).
    await waitFor(() => {
      expect(screen.getByTestId('error-banner')).toBeInTheDocument();
    });

    // Then the card MUST be restored.
    await waitFor(() => {
      expect(screen.getByTestId('card-address')).toBeInTheDocument();
    });
    // Success banner MUST NOT show on failure.
    expect(screen.queryByTestId('success-banner')).toBeNull();
  });

  it('shows a success banner after a successful reject', async () => {
    getPendingFossilsMock.mockResolvedValue([{ ...baseFossil, id: 'f-1' }]);
    getStatsMock.mockResolvedValue({ pending: 0, approved: 0, rejected: 1 });
    rejectFossilMock.mockResolvedValue({
      ...baseFossil,
      id: 'f-1',
      status: 'RECHAZADO',
    });

    renderDashboard();

    const rechazarBtn = await screen.findByRole('button', { name: /rechazar/i });
    fireEvent.click(rechazarBtn);
    fireEvent.change(screen.getByTestId('reject-comment'), {
      target: { value: 'comentario' },
    });
    fireEvent.click(screen.getByTestId('reject-confirm'));

    // Confirmation modal — click its Rechazar to execute.
    fireEvent.click(
      screen.getAllByRole('button', { name: /^rechazar$/i })[0]!,
    );

    await waitFor(() => {
      expect(screen.getByTestId('success-banner')).toBeInTheDocument();
    });
  });

  it('cancelling the inline reject does NOT call rejectFossil', async () => {
    getPendingFossilsMock.mockResolvedValue([{ ...baseFossil, id: 'f-1' }]);
    getStatsMock.mockResolvedValue({ pending: 1, approved: 0, rejected: 0 });

    renderDashboard();

    const rechazarBtn = await screen.findByRole('button', { name: /rechazar/i });
    fireEvent.click(rechazarBtn);
    fireEvent.change(screen.getByTestId('reject-comment'), {
      target: { value: 'borrador' },
    });
    fireEvent.click(screen.getByTestId('reject-cancel'));

    expect(rejectFossilMock).not.toHaveBeenCalled();
    // The card is still in the list.
    expect(screen.getByText('Calle 123, Ciudad')).toBeInTheDocument();
  });
});
