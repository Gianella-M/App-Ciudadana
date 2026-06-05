// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactElement } from 'react';
import { FossilCard } from './FossilCard';
import type { FossilRecord } from '../types';

/**
 * WU4 acceptance tests — FossilCard (tasks 4.2 + 4.3).
 *
 * Why this test file exists:
 *   The expert dashboard needs the card to expose an "expert mode" with
 *   three action buttons (Ver/Editar, Aprobar, Rechazar) and to NOT
 *   render an inline comment textarea (the comment UI moves to the
 *   dedicated edit page in WU5).
 *
 * Contract (from design.md + spec):
 *   - Default mode renders "Ver Detalle" (existing behavior).
 *   - expertMode=true renders Aprobar / Rechazar / Ver/Editar buttons.
 *   - expertMode=true does NOT render a <textarea> (removed from card).
 *   - Clicking Aprobar calls onApprove(id).
 *   - Clicking Rechazar calls onReject(id).
 *   - Clicking Ver/Editar calls onEdit(id).
 */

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

function renderInRouter(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('FossilCard: default (citizen) mode', () => {
  it('renders the "Ver Detalle" button', () => {
    renderInRouter(<FossilCard fossil={baseFossil} />);
    expect(
      screen.getByRole('button', { name: /ver detalle/i }),
    ).toBeInTheDocument();
  });

  it('does NOT render expert action buttons when expertMode is false', () => {
    renderInRouter(<FossilCard fossil={baseFossil} />);
    expect(screen.queryByRole('button', { name: /aprobar/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /rechazar/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /ver\/editar/i })).toBeNull();
  });
});

describe('FossilCard: expert mode', () => {
  it('renders Aprobar, Rechazar, and Ver/Editar buttons when expertMode=true', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(
      screen.getByRole('button', { name: /aprobar/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /rechazar/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /ver\/editar/i }),
    ).toBeInTheDocument();
  });

  it('does NOT render a comment textarea in expert mode (moved to edit page)', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    // The card previously had a <textarea> for the expert to type a
    // comment before approving/rejecting. That UX moved to the
    // dedicated edit page (WU5). The card MUST NOT show a textbox.
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('does NOT render the "Ver Detalle" button in expert mode (replaced by Ver/Editar)', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    // The default-mode "Ver Detalle" button MUST be hidden in expert mode.
    expect(
      screen.queryByRole('button', { name: /^ver detalle$/i }),
    ).toBeNull();
  });

  it('clicking "Aprobar" calls onApprove with the fossil id (no comment argument)', () => {
    const onApprove = vi.fn();
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={onApprove}
        onReject={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /aprobar/i }));

    // The card MUST delegate the approval to the dashboard via a single
    // id argument. The dashboard supplies the actual expertService.approveFossil
    // call and triggers a refresh on success.
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onApprove).toHaveBeenCalledWith('f-1');
  });

  it('clicking "Rechazar" calls onReject with the fossil id', () => {
    const onReject = vi.fn();
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onReject={onReject}
        onEdit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /rechazar/i }));

    // The card delegates the rejection to the dashboard. The dashboard
    // wires this to navigation toward the edit page (because reject
    // requires a mandatory comment, per spec R-Reject).
    expect(onReject).toHaveBeenCalledTimes(1);
    expect(onReject).toHaveBeenCalledWith('f-1');
  });

  it('clicking "Ver/Editar" calls onEdit with the fossil id', () => {
    const onEdit = vi.fn();
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onEdit={onEdit}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /ver\/editar/i }));

    // The card delegates the edit action to the dashboard, which navigates
    // to /dashboard/expert/fossils/:id/edit (the WU5 route).
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit).toHaveBeenCalledWith('f-1');
  });

  it('does NOT throw when the action callbacks are not provided (defensive)', () => {
    // The TypeScript types make these optional. The card MUST NOT crash
    // if a consumer forgets one. (Triangulation: catches a missing
    // optional-chaining guard.)
    expect(() =>
      renderInRouter(<FossilCard fossil={baseFossil} expertMode />),
    ).not.toThrow();

    // No callbacks provided — the buttons should still be present and
    // clicking them should be a no-op rather than a crash.
    expect(() => {
      fireEvent.click(screen.getByRole('button', { name: /aprobar/i }));
      fireEvent.click(screen.getByRole('button', { name: /rechazar/i }));
      fireEvent.click(screen.getByRole('button', { name: /ver\/editar/i }));
    }).not.toThrow();
  });
});
