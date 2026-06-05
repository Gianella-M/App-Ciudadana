// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { FossilRecord } from '../types';

/**
 * WU4 acceptance tests — ExpertDashboard (task 4.1).
 *
 * Why this test file exists:
 *   The dashboard currently calls fossilService.getFossils() and
 *   computes counts client-side via .filter(). The spec requires:
 *     - Use expertService.getPendingFossils() (server-side PENDIENTE filter)
 *     - Use expertService.getStats() for server-side counts
 *     - Pass approve/reject/edit callbacks to FossilCard
 *     - Refresh the pending list after a successful approve
 *
 * The "triangulation" test is critical: it forces real server-side
 * counts by returning different numbers for the fossils list and the
 * stats. If the dashboard still uses client-side .filter, the stats
 * card will show 1/0/0 instead of 10/35/5 and the test fails.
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
    // The dashboard MUST NOT call the generic paginated list endpoint.
    // If it does, that's the regression we are fixing in WU4.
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
    // Triangulation: the pending batch has 1 fossil, but the server
    // reports 10/35/5. If the dashboard used client-side .filter, the
    // stat cards would show 1/0/0. The spec demands server counts.
    getPendingFossilsMock.mockResolvedValue([{ ...baseFossil, id: 'f-1' }]);
    getStatsMock.mockResolvedValue({ pending: 10, approved: 35, rejected: 5 });

    renderDashboard();

    await waitFor(() => {
      // The three stat card values come from the server. We assert them
      // by looking at the <p> with the bold number inside each card.
      // The StatsCard renders the value as a number inside <p class="text-3xl ...">.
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
      // The card displays the address; both must be present.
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
      // The dashboard's empty state message.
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

    // Wait for the card to render
    const aprobarBtn = await screen.findByRole('button', { name: /aprobar/i });
    fireEvent.click(aprobarBtn);

    await waitFor(() => {
      // The dashboard's onApprove handler MUST call approveFossil with the
      // card's fossil id, with NO comment (the comment UI moved to WU5's
      // edit page per design.md).
      expect(approveFossilMock).toHaveBeenCalledTimes(1);
      expect(approveFossilMock).toHaveBeenCalledWith('f-42');
    });
  });

  it('refreshes the pending list after a successful approve', async () => {
    // Initial load: 2 fossils. After approve: 1 fossil (the approved one
    // is removed from the pending batch by the server).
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

    // Wait for the initial load to complete (getPendingFossils called once).
    await waitFor(() => {
      expect(getPendingFossilsMock).toHaveBeenCalledTimes(1);
    });

    // Click the first "Aprobar" button.
    const aprobarButtons = await screen.findAllByRole('button', {
      name: /aprobar/i,
    });
    fireEvent.click(aprobarButtons[0]!);

    // The dashboard MUST call approveFossil and then re-fetch the pending
    // list so the approved fossil disappears.
    await waitFor(() => {
      expect(approveFossilMock).toHaveBeenCalledWith('f-1');
    });
    await waitFor(() => {
      expect(getPendingFossilsMock).toHaveBeenCalledTimes(2);
    });
  });
});
