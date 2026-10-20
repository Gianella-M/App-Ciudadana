import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, MapPin, Calendar, User as UserIcon, ChevronDown, ChevronUp } from 'lucide-react';
import { FossilRecord, ApprovalStatus } from '../types';
import { getImageUrl, getPlaceholderImageUrl } from '../utils/imageUtils';
import { Modal } from './ui/Modal';

interface FossilCardProps {
  fossil: FossilRecord;
  showStatus?: boolean;
  /**
   * WU4: when true, the card renders the expert action buttons
   * (Aprobar, Rechazar, Ver/Editar) and hides the default "Ver Detalle"
   * button.
   */
  expertMode?: boolean;
  /** Called when the expert clicks "Aprobar" on a pending card. */
  onApprove?: (id: string) => void | Promise<void>;
  /**
   * Called when the expert confirms an inline reject from this card.
   * The card itself owns the reject form (textarea + Confirmar/Cancelar)
   * and only calls back here once the expert has typed a non-empty
   * comment. The dashboard wires this directly to
   * `expertService.rejectFossil(id, comment)`.
   */
  onRejectInline?: (id: string, comment: string) => void | Promise<void>;
  /** Called when the expert clicks "Ver/Editar" (dashboard navigates to /dashboard/expert/fossils/:id/edit). */
  onEdit?: (id: string) => void;
}

export const FossilCard: React.FC<FossilCardProps> = ({
  fossil,
  showStatus = true,
  expertMode = false,
  onApprove,
  onRejectInline,
  onEdit,
}) => {
  const navigate = useNavigate();

  // --- UI state (inline reject form + expand/collapse of detail fields + confirmation modals) ---
  const [expanded, setExpanded] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectComment, setRejectComment] = useState('');
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectConfirmModal, setShowRejectConfirmModal] = useState(false);

  // Imagen primaria: la marcada como isPrimary, o la primera como fallback
  // (mantiene compatibilidad con fósiles sin el flag).
  const primaryImage =
    fossil.images?.find((img) => img.isPrimary) ?? fossil.images?.[0];

  // URL de la imagen a mostrar: usa placeholder si no hay imágenes
  const displayImageSrc = primaryImage ? getImageUrl(primaryImage.imagePath) : getPlaceholderImageUrl();

  const getStatusBadge = (status: ApprovalStatus) => {
    switch (status) {
      case 'APROBADO':
        return <span className="badge-success">Aprobado</span>;
      case 'RECHAZADO':
        return <span className="badge-danger">Rechazado</span>;
      case 'PENDIENTE':
      default:
        return <span className="badge-warning">Pendiente</span>;
    }
  };

  const toggleExpanded = () => {
    setExpanded((prev) => !prev);
  };

  const handleRejectClick = () => {
    // Toggle the inline reject form. The "Rechazar" button never
    // navigates anymore — the expert types the mandatory comment right
    // here on the card and confirms.
    setShowRejectForm((prev) => !prev);
    // Clear any leftover comment from a previous open of the form.
    if (!showRejectForm) {
      setRejectComment('');
    }
  };

  const handleCancelReject = () => {
    setShowRejectForm(false);
    setRejectComment('');
  };

  const handleApproveClick = () => {
    setShowApproveModal(true);
  };

  const handleConfirmApprove = () => {
    setShowApproveModal(false);
    void onApprove?.(fossil.id);
  };

  const handleCancelApprove = () => {
    setShowApproveModal(false);
  };

  const handleConfirmReject = () => {
    const trimmed = rejectComment.trim();
    if (!trimmed) {
      // Spec R-Reject: comment is mandatory. The button is also disabled
      // in this state, but guard here too in case the test fires the
      // handler programmatically.
      return;
    }
    // Show confirmation modal before executing reject
    setShowRejectConfirmModal(true);
  };

  const handleConfirmRejectFinal = () => {
    const trimmed = rejectComment.trim();
    setShowRejectConfirmModal(false);
    void onRejectInline?.(fossil.id, trimmed);
    // Optimistic close: the parent (dashboard) will remove the card
    // from the list as soon as the API resolves. We reset local state
    // so re-mounting the component starts clean.
    setShowRejectForm(false);
    setRejectComment('');
  };

  const handleCancelRejectConfirm = () => {
    setShowRejectConfirmModal(false);
    // Keep the comment written, don't clear it
  };

  const isRejectDisabled = rejectComment.trim().length === 0;

  return (
    <div className="card group">
      <div className="relative">
        <img
          src={displayImageSrc}
          alt={fossil.title}
          className="w-full h-48 object-cover rounded-t-xl group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            e.currentTarget.src = getPlaceholderImageUrl();
          }}
        />
        {showStatus && (
          <div className="absolute top-3 right-3">
            {getStatusBadge(fossil.status)}
          </div>
        )}
      </div>
      <div className="pt-4">
        <h3 className="text-lg font-bold text-earth-700 mb-2">{fossil.fossilTypeModel?.name || fossil.fossilType}</h3>

        <div className="space-y-2 text-sm text-stone-600 mb-4">
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-stone-400" />
            <span className="truncate" data-testid="card-address">{fossil.address}</span>
          </div>
          <div className="flex items-center space-x-2">
            <UserIcon className="w-4 h-4 text-stone-400" />
            <span>
              {fossil.user ? `${fossil.user.firstName} ${fossil.user.lastName}` : 'Anónimo'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-stone-400" />
            <span>{new Date(fossil.createdAt).toLocaleDateString('es-ES')}</span>
          </div>
        </div>

        {/* Expandable detail section.
            Uses the grid-rows trick (0fr -> 1fr) to animate arbitrary
            content height without a fixed max-height. */}
        <div
          data-testid="fossil-detail-section"
          className={`grid transition-all duration-300 ease-in-out ${
            expanded ? 'grid-rows-[1fr] opacity-100 mb-4' : 'grid-rows-[0fr] opacity-0'
          }`}
          aria-hidden={!expanded}
        >
          <div className="overflow-hidden">
            <div className="space-y-2 text-sm text-stone-700 border-t border-stone-200 pt-3">
              <div data-testid="detail-description">
                <span className="font-semibold text-stone-800">Descripción: </span>
                <span className="text-stone-600">
                  {fossil.comments?.trim() || 'Sin descripción'}
                </span>
              </div>
              <div data-testid="detail-material-type">
                <span className="font-semibold text-stone-800">Tipo de material: </span>
                <span className="text-stone-600">{fossil.materialTypeModel?.name || fossil.materialType}</span>
              </div>
              <div data-testid="detail-era">
                <span className="font-semibold text-stone-800">Era: </span>
                <span className="text-stone-600">{fossil.era || 'No especificada'}</span>
              </div>
              <div data-testid="detail-building-relation">
                <span className="font-semibold text-stone-800">Relación con edificio: </span>
                <span className="text-stone-600">{fossil.buildingRelationModel?.name || fossil.buildingRelation}</span>
              </div>
              <div data-testid="detail-coordinates">
                <span className="font-semibold text-stone-800">Coordenadas: </span>
                <span className="text-stone-600">
                  {fossil.latitude.toFixed(4)}, {fossil.longitude.toFixed(4)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {expertMode ? (
          <div className="space-y-2">
            {/* Ver más / Ver menos toggle. Always visible in expert mode
                so the expert can inspect decision-critical fields without
                leaving the dashboard. */}
            <button
              type="button"
              onClick={toggleExpanded}
              data-testid="toggle-expand"
              aria-expanded={expanded}
              className="btn-secondary w-full flex items-center justify-center space-x-2"
            >
              {expanded ? (
                <>
                  <ChevronUp className="w-4 h-4" />
                  <span>Ver menos</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4" />
                  <span>Ver más</span>
                </>
              )}
            </button>

            <button
              onClick={() => onEdit?.(fossil.id)}
              className="btn-secondary w-full flex items-center justify-center space-x-2"
            >
              <Eye className="w-4 h-4" />
              <span>Ver/Editar</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleApproveClick}
                className="btn-nature flex items-center justify-center space-x-2"
              >
                <span>Aprobar</span>
              </button>
              <button
                onClick={handleRejectClick}
                data-testid="reject-toggle"
                className="btn-danger flex items-center justify-center space-x-2"
              >
                <span>{showRejectForm ? 'Cerrar rechazo' : 'Rechazar'}</span>
              </button>
            </div>

            {/* Inline reject form — appears only when the user clicks
                "Rechazar". Never navigates away from the dashboard. */}
            {showRejectForm && (
              <div
                data-testid="reject-form"
                className="border border-red-200 bg-red-50 rounded-lg p-3 space-y-2"
              >
                <label
                  htmlFor={`reject-comment-${fossil.id}`}
                  className="block text-sm font-medium text-red-800"
                >
                  Comentario de rechazo (obligatorio)
                </label>
                <textarea
                  id={`reject-comment-${fossil.id}`}
                  data-testid="reject-comment"
                  value={rejectComment}
                  onChange={(e) => setRejectComment(e.target.value)}
                  rows={3}
                  className="input-field text-sm"
                  placeholder="Explicá brevemente por qué se rechaza este hallazgo..."
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCancelReject}
                    data-testid="reject-cancel"
                    className="btn-secondary text-sm py-2"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReject}
                    data-testid="reject-confirm"
                    disabled={isRejectDisabled}
                    className="btn-danger text-sm py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Confirmar rechazo
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => navigate(`/fossils/${fossil.id}`)}
            className="btn-secondary w-full flex items-center justify-center space-x-2"
          >
            <Eye className="w-4 h-4" />
            <span>Ver Detalle</span>
          </button>
        )}
      </div>

      {/* Approve confirmation modal */}
      <Modal
        isOpen={showApproveModal}
        onClose={handleCancelApprove}
        title="Confirmar aprobación"
      >
        <div className="space-y-4">
          <p className="text-stone-700">
            ¿Está seguro que desea aprobar este hallazgo?
          </p>
          <div className="bg-stone-50 rounded-lg p-3 space-y-2 text-sm">
            <div>
              <span className="font-semibold text-stone-600">Título: </span>
              <span className="text-stone-800">{fossil.title}</span>
            </div>
            <div>
              <span className="font-semibold text-stone-600">Ciudadano: </span>
              <span className="text-stone-800">
                {fossil.user ? `${fossil.user.firstName} ${fossil.user.lastName}` : 'Anónimo'}
              </span>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleCancelApprove}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirmApprove}
              className="btn-nature flex-1"
            >
              Aprobar
            </button>
          </div>
        </div>
      </Modal>

      {/* Reject confirmation modal */}
      <Modal
        isOpen={showRejectConfirmModal}
        onClose={handleCancelRejectConfirm}
        title="Confirmar rechazo"
      >
        <div className="space-y-4">
          <p className="text-stone-700">
            ¿Está seguro que desea rechazar este hallazgo?
          </p>
          <div className="bg-stone-50 rounded-lg p-3 space-y-2 text-sm">
            <div>
              <span className="font-semibold text-stone-600">Título: </span>
              <span className="text-stone-800">{fossil.title}</span>
            </div>
            <div>
              <span className="font-semibold text-stone-600">Ciudadano: </span>
              <span className="text-stone-800">
                {fossil.user ? `${fossil.user.firstName} ${fossil.user.lastName}` : 'Anónimo'}
              </span>
            </div>
            <div>
              <span className="font-semibold text-stone-600">Motivo: </span>
              <span className="text-stone-800">{rejectComment}</span>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleCancelRejectConfirm}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirmRejectFinal}
              className="btn-danger flex-1"
            >
              Rechazar
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
