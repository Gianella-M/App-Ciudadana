// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactElement } from 'react';
import { FossilCard } from './FossilCard';
import type { FossilRecord } from '../types';

/**
 * WU6 acceptance tests — FossilCard (inline expand + inline reject).
 *
 * Why this test file exists:
 *   The expert dashboard needs the card to expose, in-place (no
 *   navigation):
 *     - A "Ver más" / "Ver menos" toggle that reveals decision-critical
 *       fields (description, materialType, era, buildingRelation, coords).
 *     - An inline reject form (textarea + Confirmar / Cancelar) that
 *       calls back with a mandatory comment instead of navigating to
 *       the edit page.
 *
 * Contract (from design.md + spec):
 *   - Default mode renders "Ver Detalle" (unchanged from WU4).
 *   - expertMode=true renders Aprobar / Rechazar / Ver/Editar buttons.
 *   - The inline reject form is NOT visible by default — it appears
 *     only after the user clicks "Rechazar".
 *   - Clicking "Ver más" reveals description, materialType, era,
 *     buildingRelation, and coordinates; clicking "Ver menos" hides them.
 *   - Clicking "Confirmar rechazo" with an empty / whitespace-only
 *     comment MUST NOT call onRejectInline.
 *   - Clicking "Confirmar rechazo" with a non-empty comment calls
 *     onRejectInline(id, trimmedComment).
 *   - Clicking "Cancelar" hides the form without calling onRejectInline.
 *   - Clicking "Aprobar" still calls onApprove(id) (no comment).
 *   - Clicking "Ver/Editar" still calls onEdit(id) for real data edits.
 */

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
  materialType: 'CALIZA',
  buildingRelation: 'PROPIETARIO',
  internetConsultation: false,
  images: [],
  comments: 'A well-preserved specimen from the Jurrasic.',
  consent: true,
  status: 'PENDIENTE',
  featured: false,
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

  it('does NOT render the "Ver más" toggle in citizen mode', () => {
    renderInRouter(<FossilCard fossil={baseFossil} />);
    expect(screen.queryByTestId('toggle-expand')).toBeNull();
  });
});

describe('FossilCard: expert mode — action buttons', () => {
  it('renders Aprobar, Rechazar, Ver/Editar and Ver más buttons when expertMode=true', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: /aprobar/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /rechazar/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ver\/editar/i })).toBeInTheDocument();
    expect(screen.getByTestId('toggle-expand')).toBeInTheDocument();
  });

  it('does NOT render the inline reject form by default (must be opt-in)', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    // No textarea + no confirm/cancel buttons until the user clicks Rechazar.
    expect(screen.queryByTestId('reject-form')).toBeNull();
    expect(screen.queryByTestId('reject-comment')).toBeNull();
    expect(screen.queryByTestId('reject-confirm')).toBeNull();
    expect(screen.queryByTestId('reject-cancel')).toBeNull();
  });

  it('does NOT render the "Ver Detalle" button in expert mode (replaced by Ver/Editar)', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: /^ver detalle$/i })).toBeNull();
  });

  it('clicking "Aprobar" calls onApprove with the fossil id (no comment argument)', () => {
    const onApprove = vi.fn();
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={onApprove}
        onRejectInline={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /aprobar/i }));

    // Approve now goes through a confirmation modal — the card button
    // only opens it; the modal's "Aprobar" performs the action.
    const approveButtons = screen.getAllByRole('button', { name: /aprobar/i });
    fireEvent.click(approveButtons[approveButtons.length - 1]!);

    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onApprove).toHaveBeenCalledWith('f-1');
  });

  it('clicking "Ver/Editar" calls onEdit with the fossil id', () => {
    const onEdit = vi.fn();
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={vi.fn()}
        onEdit={onEdit}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /ver\/editar/i }));

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit).toHaveBeenCalledWith('f-1');
  });

  it('clicking "Rechazar" does NOT call any callback — it only toggles the form', () => {
    const onApprove = vi.fn();
    const onRejectInline = vi.fn();
    const onEdit = vi.fn();
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={onApprove}
        onRejectInline={onRejectInline}
        onEdit={onEdit}
      />,
    );

    fireEvent.click(screen.getByTestId('reject-toggle'));

    // The whole point of the inline UX: clicking "Rechazar" must not
    // navigate, must not call the old onReject, must not submit.
    expect(onApprove).not.toHaveBeenCalled();
    expect(onRejectInline).not.toHaveBeenCalled();
    expect(onEdit).not.toHaveBeenCalled();
  });
});

describe('FossilCard: expert mode — Ver más / Ver menos expand', () => {
  it('the detail section is collapsed by default', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    // The section container is rendered but hidden via grid-rows + opacity.
    // We assert the inner content is not visible to the user (aria-hidden
    // = true) and the toggle reads "Ver más".
    const section = screen.getByTestId('fossil-detail-section');
    expect(section).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('toggle-expand')).toHaveTextContent(/ver más/i);
  });

  it('clicking "Ver más" expands the section and shows description, materialType, era, buildingRelation, coordinates', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('toggle-expand'));

    const section = screen.getByTestId('fossil-detail-section');
    expect(section).toHaveAttribute('aria-hidden', 'false');
    expect(screen.getByTestId('toggle-expand')).toHaveTextContent(/ver menos/i);

    // Every decision-critical field the spec called out is present.
    expect(screen.getByTestId('detail-description')).toHaveTextContent(
      'A well-preserved specimen from the Jurrasic.',
    );
    expect(screen.getByTestId('detail-material-type')).toHaveTextContent('CALIZA');
    expect(screen.getByTestId('detail-era')).toHaveTextContent('MESOZOICO');
    expect(screen.getByTestId('detail-building-relation')).toHaveTextContent(
      'PROPIETARIO',
    );
    expect(screen.getByTestId('detail-coordinates')).toHaveTextContent('-27.5000');
    expect(screen.getByTestId('detail-coordinates')).toHaveTextContent('-58.8000');
  });

  it('clicking "Ver menos" collapses the section again', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    const toggle = screen.getByTestId('toggle-expand');
    fireEvent.click(toggle); // expand
    expect(screen.getByTestId('fossil-detail-section')).toHaveAttribute(
      'aria-hidden',
      'false',
    );

    fireEvent.click(toggle); // collapse
    expect(screen.getByTestId('fossil-detail-section')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(toggle).toHaveTextContent(/ver más/i);
  });

  it('renders a fallback for description when comments is missing', () => {
    renderInRouter(
      <FossilCard
        fossil={{ ...baseFossil, comments: undefined }}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('toggle-expand'));

    // The card MUST not crash on a missing description — show a clear
    // "Sin descripción" placeholder so the expert knows the field is
    // intentionally empty.
    expect(screen.getByTestId('detail-description')).toHaveTextContent(
      /sin descripción/i,
    );
  });
});

describe('FossilCard: expert mode — inline reject form', () => {
  it('clicking "Rechazar" reveals the inline reject form (textarea + Confirmar + Cancelar)', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    // Form is closed.
    expect(screen.queryByTestId('reject-form')).toBeNull();

    fireEvent.click(screen.getByTestId('reject-toggle'));

    // Form is open.
    expect(screen.getByTestId('reject-form')).toBeInTheDocument();
    expect(screen.getByTestId('reject-comment')).toBeInTheDocument();
    expect(screen.getByTestId('reject-confirm')).toBeInTheDocument();
    expect(screen.getByTestId('reject-cancel')).toBeInTheDocument();
  });

  it('clicking "Cancelar" hides the reject form and clears the textarea', () => {
    const onRejectInline = vi.fn();
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={onRejectInline}
        onEdit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('reject-toggle'));
    const textarea = screen.getByTestId('reject-comment') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Borrador que no va' } });
    expect(textarea.value).toBe('Borrador que no va');

    fireEvent.click(screen.getByTestId('reject-cancel'));

    // Form gone, no callback fired.
    expect(screen.queryByTestId('reject-form')).toBeNull();
    expect(onRejectInline).not.toHaveBeenCalled();
  });

  it('Confirmar rechazo is disabled when the comment is empty', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('reject-toggle'));
    expect(screen.getByTestId('reject-confirm')).toBeDisabled();
  });

  it('Confirmar rechazo is disabled when the comment is only whitespace', () => {
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('reject-toggle'));
    fireEvent.change(screen.getByTestId('reject-comment'), {
      target: { value: '   \n  ' },
    });
    expect(screen.getByTestId('reject-confirm')).toBeDisabled();
  });

  it('typing a comment and clicking "Confirmar rechazo" calls onRejectInline(id, trimmedComment)', () => {
    const onRejectInline = vi.fn();
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={onRejectInline}
        onEdit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('reject-toggle'));
    fireEvent.change(screen.getByTestId('reject-comment'), {
      target: { value: '  No es un fósil real.  ' },
    });

    fireEvent.click(screen.getByTestId('reject-confirm'));

    // "Confirmar rechazo" opens a second confirmation modal; the
    // modal's "Rechazar" button performs the action.
    fireEvent.click(screen.getByRole('button', { name: /^rechazar$/i }));

    expect(onRejectInline).toHaveBeenCalledTimes(1);
    expect(onRejectInline).toHaveBeenCalledWith('f-1', 'No es un fósil real.');
  });

  it('clicking "Confirmar rechazo" with an empty comment does NOT call onRejectInline', () => {
    const onRejectInline = vi.fn();
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={onRejectInline}
        onEdit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('reject-toggle'));
    // The button is disabled, but we can still fire the click event —
    // the handler MUST short-circuit on empty input. This guards against
    // someone removing the `disabled` attribute and shipping it.
    fireEvent.click(screen.getByTestId('reject-confirm'));

    expect(onRejectInline).not.toHaveBeenCalled();
  });

  it('clicking "Confirmar rechazo" again after a previous cancel does not leak the old comment', () => {
    const onRejectInline = vi.fn();
    renderInRouter(
      <FossilCard
        fossil={baseFossil}
        expertMode
        onApprove={vi.fn()}
        onRejectInline={onRejectInline}
        onEdit={vi.fn()}
      />,
    );

    // First open: type, then cancel.
    fireEvent.click(screen.getByTestId('reject-toggle'));
    fireEvent.change(screen.getByTestId('reject-comment'), {
      target: { value: 'comentario viejo' },
    });
    fireEvent.click(screen.getByTestId('reject-cancel'));
    expect(onRejectInline).not.toHaveBeenCalled();

    // Second open: confirm immediately — the OLD comment must NOT
    // be reused (textarea should be reset by the cancel).
    fireEvent.click(screen.getByTestId('reject-toggle'));
    expect((screen.getByTestId('reject-comment') as HTMLTextAreaElement).value).toBe(
      '',
    );
    // Confirm is disabled because empty.
    expect(screen.getByTestId('reject-confirm')).toBeDisabled();
  });
});

describe('FossilCard: expert mode — defensive', () => {
  it('does NOT throw when the action callbacks are not provided (defensive)', () => {
    expect(() =>
      renderInRouter(<FossilCard fossil={baseFossil} expertMode />),
    ).not.toThrow();

    expect(() => {
      fireEvent.click(screen.getByRole('button', { name: /aprobar/i }));
      fireEvent.click(screen.getByTestId('reject-toggle'));
      fireEvent.click(screen.getByRole('button', { name: /ver\/editar/i }));
    }).not.toThrow();
  });
});
