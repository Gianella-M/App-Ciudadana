import React, { useEffect } from 'react';
import { X, XCircle } from 'lucide-react';
import { FossilRecord, Era, Validation } from '../types';
import { ImageCarousel } from './ImageCarousel';
import { ExpertObservations } from './ExpertObservations';

interface FossilDetailModalProps {
  /** Fossil to display. When null the modal renders nothing. */
  fossil: FossilRecord | null;
  onClose: () => void;
  /** Optional override for the modal heading. */
  title?: string;
}

const STATUS_LABELS: Record<string, string> = {
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
  PENDIENTE: 'Pendiente',
};

const ERA_LABELS: Record<Era, string> = {
  PRECAMBRICO: 'Precámbrico',
  PALEOZOICO: 'Paleozoico',
  MESOZOICO: 'Mesozoico',
  CENOZOICO: 'Cenozoico',
};

/**
 * Shared read-only detail modal for a fossil record.
 *
 * Used by the admin dashboard (recent activity + rejected fossils).
 * Closes on Escape, backdrop click, or the X button. The parent owns
 * the open/close state, so list filters and pagination are preserved.
 *
 * Section order mirrors FossilDetail: title → photo gallery → general
 * info → validation → expert observations.
 *
 * Validation block: prefers `fossil.rejection` (computed by the admin
 * rejected endpoint), falls back to the most recent RECHAZADO entry in
 * `fossil.validations`, then to the latest validation of any status.
 */
export const FossilDetailModal: React.FC<FossilDetailModalProps> = ({
  fossil,
  onClose,
  title,
}) => {
  useEffect(() => {
    if (!fossil) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fossil, onClose]);

  if (!fossil) return null;

  const rejection: Validation | null =
    fossil.rejection ??
    fossil.validations?.find((v) => v.status === 'RECHAZADO') ??
    null;
  // Latest validation of any status — used when there is no rejection
  // record (e.g. approved or pending fossils from recent activity).
  const latestValidation: Validation | null = fossil.validations?.[0] ?? null;
  const shownValidation = rejection ?? latestValidation;
  const isRejection = !!rejection;

  const formatDate = (value?: string | null) => {
    if (!value) return '—';
    return new Date(value).toLocaleDateString('es-AR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const expertLabel = shownValidation?.expert
    ? `${shownValidation.expert.firstName} ${shownValidation.expert.lastName}`
    : 'No registrado';

  const heading =
    title ??
    (fossil.status === 'RECHAZADO'
      ? 'Detalle del hallazgo rechazado'
      : 'Detalle del hallazgo');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4 sticky top-0 bg-white pb-2 z-10">
          <h2 className="text-xl font-bold text-earth-700 flex items-center gap-2">
            <XCircle className="w-5 h-5 text-red-600" />
            {heading}
          </h2>
          <button
            onClick={onClose}
            className="btn-secondary flex items-center space-x-1"
            aria-label="Cerrar detalle"
          >
            <X className="w-4 h-4" />
            <span>Cerrar</span>
          </button>
        </div>

        {/* Photo gallery — right after the title, same as FossilDetail. */}
        <ImageCarousel images={fossil.images || []} title={fossil.title} />

        <div className="grid md:grid-cols-2 gap-6 mt-6">
          {/* Left column — fossil + citizen info */}
          <div className="space-y-4 text-sm">
            <div>
              <p className="font-semibold text-stone-800">Título</p>
              <p className="text-stone-600">{fossil.title || 'Sin título'}</p>
            </div>
            {fossil.description && (
              <div>
                <p className="font-semibold text-stone-800">Descripción</p>
                <p className="text-stone-600">{fossil.description}</p>
              </div>
            )}
            {fossil.comments && (
              <div>
                <p className="font-semibold text-stone-800">Comentarios del ciudadano</p>
                <p className="text-stone-600">{fossil.comments}</p>
              </div>
            )}
            <div>
              <p className="font-semibold text-stone-800">Tipo de fósil</p>
              <p className="text-stone-600">
                {fossil.fossilTypeModel?.name || 'No especificado'}
              </p>
            </div>
            <div>
              <p className="font-semibold text-stone-800">Material</p>
              <p className="text-stone-600">
                {fossil.materialTypeModel?.name || 'No especificado'}
              </p>
            </div>
            {fossil.era && (
              <div>
                <p className="font-semibold text-stone-800">Época</p>
                <p className="text-stone-600">{ERA_LABELS[fossil.era] ?? fossil.era}</p>
              </div>
            )}
            <div>
              <p className="font-semibold text-stone-800">Ubicación</p>
              <p className="text-stone-600">
                {fossil.address}
                {fossil.city ? `, ${fossil.city}` : ''}
                {fossil.province ? `, ${fossil.province}` : ''}
              </p>
              <p className="text-stone-500 text-xs">
                {fossil.latitude.toFixed(5)}, {fossil.longitude.toFixed(5)}
              </p>
            </div>
            <div>
              <p className="font-semibold text-stone-800">Ciudadano reportante</p>
              <p className="text-stone-600">
                {fossil.user
                  ? `${fossil.user.firstName} ${fossil.user.lastName}${
                      fossil.user.email ? ` (${fossil.user.email})` : ''
                    }`
                  : 'Anónimo'}
              </p>
            </div>
            <div>
              <p className="font-semibold text-stone-800">Fecha de registro</p>
              <p className="text-stone-600">{formatDate(fossil.createdAt)}</p>
            </div>
          </div>

          {/* Right column — validation info */}
          <div className="space-y-4">
            <div
              className={`rounded-lg p-4 border ${
                isRejection
                  ? 'bg-red-50 border-red-200'
                  : 'bg-stone-50 border-stone-200'
              }`}
            >
              <p
                className={`font-semibold mb-2 flex items-center gap-2 ${
                  isRejection ? 'text-red-800' : 'text-stone-800'
                }`}
              >
                <XCircle className={`w-4 h-4 ${isRejection ? '' : 'text-stone-500'}`} />
                {isRejection ? 'Información del rechazo' : 'Información de validación'}
              </p>
              {shownValidation ? (
                <div className="space-y-2 text-sm text-stone-700">
                  {isRejection && (
                    <p>
                      <span className="font-medium">Motivo:</span>{' '}
                      {shownValidation.comment || 'Sin comentario'}
                    </p>
                  )}
                  {!isRejection && shownValidation.status !== 'RECHAZADO' && (
                    <p>
                      <span className="font-medium">Estado:</span>{' '}
                      {STATUS_LABELS[shownValidation.status] ?? shownValidation.status}
                    </p>
                  )}
                  {shownValidation.comment && !isRejection && (
                    <p>
                      <span className="font-medium">Comentario:</span>{' '}
                      {shownValidation.comment}
                    </p>
                  )}
                  <p>
                    <span className="font-medium">Experto:</span> {expertLabel}
                  </p>
                  <p>
                    <span className="font-medium">
                      {isRejection ? 'Fecha de rechazo:' : 'Fecha de validación:'}
                    </span>{' '}
                    {formatDate(shownValidation.validatedAt)}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-amber-800">
                  Este hallazgo no tiene un registro de validación asociado.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Expert observations — self-fetching; SUPER_ADMIN sees all,
            citizens/operators only public ones. */}
        <div className="mt-6">
          <ExpertObservations fossilId={fossil.id} />
        </div>
      </div>
    </div>
  );
};
