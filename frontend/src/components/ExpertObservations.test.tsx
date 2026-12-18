// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { ExpertObservations } from './ExpertObservations';
import type { ExpertObservation, UserRole } from '../types';

/**
 * ExpertObservations tests — visibility selector, save confirmation,
 * badges, tooltips and permission-aware controls.
 *
 * The component fetches via fossilService.getFossilObservations and
 * mutates via expertService — both mocked here.
 */

const authState: { role: UserRole | null; userId: string } = {
  role: 'EXPERTO',
  userId: 'exp-1',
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

const getFossilObservationsMock = vi.fn();
const createObservationMock = vi.fn();
const updateObservationMock = vi.fn();
const unpublishObservationMock = vi.fn();

vi.mock('../services/fossilService', () => ({
  fossilService: {
    getFossilObservations: (...args: unknown[]) =>
      getFossilObservationsMock(...args),
  },
}));

vi.mock('../services/expertService', () => ({
  expertService: {
    createObservation: (...args: unknown[]) => createObservationMock(...args),
    updateObservation: (...args: unknown[]) => updateObservationMock(...args),
    unpublishObservation: (...args: unknown[]) =>
      unpublishObservationMock(...args),
  },
}));

const makeObs = (overrides: Partial<ExpertObservation> = {}): ExpertObservation => ({
  id: 'obs-1',
  fossilId: 'fos-1',
  expertId: 'exp-1',
  content: 'Observación de prueba',
  isPublic: true,
  createdAt: '2026-02-05T00:00:00.000Z',
  updatedAt: '2026-02-05T00:00:00.000Z',
  expert: { id: 'exp-1', firstName: 'Ana', lastName: 'Experta' },
  ...overrides,
});

function renderComponent() {
  return render(<ExpertObservations fossilId="fos-1" />);
}

async function openCreateForm() {
  fireEvent.click(await screen.findByTestId('add-observation'));
  return screen.findByTestId('observation-content');
}

beforeEach(() => {
  vi.clearAllMocks();
  authState.role = 'EXPERTO';
  authState.userId = 'exp-1';
  getFossilObservationsMock.mockResolvedValue([]);
  createObservationMock.mockResolvedValue(makeObs());
  updateObservationMock.mockResolvedValue(makeObs());
  unpublishObservationMock.mockResolvedValue(makeObs({ isPublic: false }));
});

// =====================================================================
// Visibility badges
// =====================================================================

describe('visibility badges', () => {
  it('shows "Pública" badge to staff on public observations', async () => {
    getFossilObservationsMock.mockResolvedValue([makeObs({ isPublic: true })]);
    renderComponent();
    await waitFor(() => screen.getByTestId('observation-item'));
    expect(screen.getByTestId('visibility-public')).toHaveTextContent('Pública');
  });

  it('shows "Privada" badge to staff on private observations', async () => {
    getFossilObservationsMock.mockResolvedValue([makeObs({ isPublic: false })]);
    renderComponent();
    await waitFor(() => screen.getByTestId('observation-item'));
    expect(screen.getByTestId('visibility-private')).toHaveTextContent('Privada');
  });

  it('shows no visibility badge to CIUDADANO', async () => {
    authState.role = 'CIUDADANO';
    getFossilObservationsMock.mockResolvedValue([makeObs({ isPublic: true })]);
    renderComponent();
    await waitFor(() => screen.getByTestId('observation-item'));
    expect(screen.queryByTestId('visibility-public')).not.toBeInTheDocument();
    expect(screen.queryByTestId('visibility-private')).not.toBeInTheDocument();
    expect(screen.queryByTestId('add-observation')).not.toBeInTheDocument();
  });
});

// =====================================================================
// Visibility selector
// =====================================================================

describe('visibility selector', () => {
  it('defaults to public and shows the public explanation', async () => {
    renderComponent();
    await openCreateForm();
    expect(screen.getByTestId('visibility-public-option')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByText(/ciudadanos y operadores podrán consultar/)).toBeInTheDocument();
  });

  it('switches to private and shows the private explanation', async () => {
    renderComponent();
    await openCreateForm();
    fireEvent.click(screen.getByTestId('visibility-private-option'));
    expect(screen.getByTestId('visibility-private-option')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByText(/Solo los expertos y administradores/)).toBeInTheDocument();
  });
});

// =====================================================================
// Save confirmation flow
// =====================================================================

describe('save confirmation', () => {
  it('asks for confirmation with the public message and does NOT call the API before confirming', async () => {
    renderComponent();
    const textarea = await openCreateForm();
    fireEvent.change(textarea, { target: { value: 'Nueva nota' } });
    fireEvent.click(screen.getByTestId('observation-submit'));

    // Confirmation modal is open; API not called yet.
    expect(await screen.findByTestId('confirm-message')).toHaveTextContent(
      '¿Publicar esta observación? Los ciudadanos y operadores podrán consultarla',
    );
    expect(createObservationMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('confirm-save'));
    await waitFor(() =>
      expect(createObservationMock).toHaveBeenCalledWith('fos-1', {
        content: 'Nueva nota',
        isPublic: true,
      }),
    );
    await waitFor(() => screen.getByTestId('observation-success'));
  });

  it('uses the private message when isPublic is false', async () => {
    renderComponent();
    const textarea = await openCreateForm();
    fireEvent.change(textarea, { target: { value: 'Nota privada' } });
    fireEvent.click(screen.getByTestId('visibility-private-option'));
    fireEvent.click(screen.getByTestId('observation-submit'));

    expect(await screen.findByTestId('confirm-message')).toHaveTextContent(
      '¿Guardar esta observación como privada? Solo los expertos y administradores podrán consultarla',
    );

    fireEvent.click(screen.getByTestId('confirm-save'));
    await waitFor(() =>
      expect(createObservationMock).toHaveBeenCalledWith('fos-1', {
        content: 'Nota privada',
        isPublic: false,
      }),
    );
  });

  it('cancelling the confirmation keeps the form content and sends nothing', async () => {
    renderComponent();
    const textarea = await openCreateForm();
    fireEvent.change(textarea, { target: { value: 'Borrador' } });
    fireEvent.click(screen.getByTestId('observation-submit'));
    await screen.findByTestId('confirm-message');

    fireEvent.click(screen.getByTestId('confirm-cancel'));

    // Form still open with the typed content.
    const stillThere = await screen.findByTestId('observation-content');
    expect(stillThere).toHaveValue('Borrador');
    expect(createObservationMock).not.toHaveBeenCalled();
  });

  it('keeps the content and shows an error when the API fails', async () => {
    createObservationMock.mockRejectedValue(new Error('server error'));
    renderComponent();
    const textarea = await openCreateForm();
    fireEvent.change(textarea, { target: { value: 'Texto que no se pierde' } });
    fireEvent.click(screen.getByTestId('observation-submit'));
    fireEvent.click(await screen.findByTestId('confirm-save'));

    await waitFor(() =>
      expect(screen.getByTestId('observation-form-error')).toBeInTheDocument(),
    );
    expect(screen.getByTestId('observation-content')).toHaveValue(
      'Texto que no se pierde',
    );
  });

  it('does not open the confirmation for empty content', async () => {
    renderComponent();
    await openCreateForm();
    fireEvent.click(screen.getByTestId('observation-submit'));
    expect(screen.queryByTestId('confirm-message')).not.toBeInTheDocument();
    expect(screen.getByTestId('observation-form-error')).toBeInTheDocument();
    expect(createObservationMock).not.toHaveBeenCalled();
  });
});

// =====================================================================
// Edit flow
// =====================================================================

describe('edit observation', () => {
  it('pre-fills the form and updates via updateObservation after confirmation', async () => {
    getFossilObservationsMock.mockResolvedValue([makeObs()]);
    renderComponent();
    fireEvent.click(await screen.findByTestId('edit-observation'));

    const textarea = await screen.findByTestId('observation-content');
    expect(textarea).toHaveValue('Observación de prueba');

    fireEvent.change(textarea, { target: { value: 'Observación editada' } });
    fireEvent.click(screen.getByTestId('observation-submit'));
    fireEvent.click(await screen.findByTestId('confirm-save'));

    await waitFor(() =>
      expect(updateObservationMock).toHaveBeenCalledWith('obs-1', {
        content: 'Observación editada',
        isPublic: true,
      }),
    );
  });
});

// =====================================================================
// Unpublish flow
// =====================================================================

describe('unpublish observation', () => {
  it('unpublishes after confirmation', async () => {
    getFossilObservationsMock.mockResolvedValue([makeObs({ isPublic: true })]);
    renderComponent();
    fireEvent.click(await screen.findByTestId('unpublish-observation'));
    fireEvent.click(await screen.findByTestId('confirm-unpublish'));

    await waitFor(() =>
      expect(unpublishObservationMock).toHaveBeenCalledWith('obs-1'),
    );
  });

  it('hides the unpublish button for already-private observations', async () => {
    getFossilObservationsMock.mockResolvedValue([makeObs({ isPublic: false })]);
    renderComponent();
    await waitFor(() => screen.getByTestId('observation-item'));
    expect(screen.queryByTestId('unpublish-observation')).not.toBeInTheDocument();
    expect(screen.getByTestId('edit-observation')).toBeInTheDocument();
  });
});
