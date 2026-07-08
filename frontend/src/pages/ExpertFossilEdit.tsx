import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { expertService } from '../services/expertService';
import { ImageCarousel } from '../components/ImageCarousel';
import { Modal } from '../components/ui/Modal';
import {
  ApprovalStatus,
  BuildingRelation,
  Era,
  FossilRecord,
  FossilType,
} from '../types';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';

/**
 * WU5 — Expert fossil edit page.
 *
 * Dedicated full-page view for an expert to EDIT a pending fossil's
 * data. The validation actions (approve/reject) happen from the
 * ExpertDashboard, NOT here — this keeps editing and decision-making
 * separate and prevents accidental approvals while editing.
 *
 * Behavior contract:
 *   - Load the fossil via expertService.getFossilById(id).
 *   - Pre-fill 5 editable fields: title, description, fossilType, era,
 *     buildingRelation.
 *   - Render the photo as a read-only gallery.
 *   - Status gate: if the fossil is not PENDIENTE, render a read-only
 *     message with a summary.
 *   - "Guardar cambios"  → expertService.editFossil(id, data) → back.
 *   - "Cancelar"        → back to dashboard, no service calls.
 *
 * Note: latitude/longitude are intentionally NOT editable here. They
 * are read-only in ReadOnlySummary for reference, but the user-entered
 * location is considered fixed once the citizen submits the fossil.
 */
export const ExpertFossilEdit: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [fossil, setFossil] = useState<FossilRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showNoChangesBanner, setShowNoChangesBanner] = useState(false);

  // Form state — bound to the editable fields.
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [fossilType, setFossilType] = useState<FossilType>('DESCONOCIDO');
  const [era, setEra] = useState<Era | ''>('');
  const [buildingRelation, setBuildingRelation] = useState<BuildingRelation | ''>('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    setSaveSuccess(false);
    setShowNoChangesBanner(false);
    expertService
      .getFossilById(id)
      .then((data) => {
        if (cancelled) return;
        setFossil(data);
        setTitle(data.title);
        setDescription(data.description ?? '');
        setFossilType(data.fossilType);
        setEra(data.era ?? '');
        setBuildingRelation(data.buildingRelation ?? '');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : 'Error desconocido';
        setLoadError(`No se pudo cargar el fósil: ${message}`);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const hasChanges = () => {
    if (!fossil) return false;
    return (
      title !== fossil.title ||
      description !== (fossil.description ?? '') ||
      fossilType !== fossil.fossilType ||
      era !== (fossil.era ?? '') ||
      buildingRelation !== (fossil.buildingRelation ?? '')
    );
  };

  const handleSave = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!id) return;
      
      // Check if there are changes
      if (!hasChanges()) {
        setShowNoChangesBanner(true);
        setTimeout(() => setShowNoChangesBanner(false), 3000);
        return;
      }
      
      // Show confirmation modal
      setShowSaveModal(true);
    },
    [id, fossil, title, description, fossilType, era, buildingRelation],
  );

  const handleConfirmSave = useCallback(async () => {
    if (!id) return;
    setShowSaveModal(false);
    setSaveError('');
    setSaveSuccess(false);
    setSubmitting(true);
    try {
      await expertService.editFossil(id, {
        title,
        description: description || undefined,
        fossilType,
        era: era === '' ? undefined : (era as Era),
        buildingRelation,
      } as Partial<FossilRecord>);
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        navigate('/dashboard/expert');
      }, 2000);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al guardar los cambios';
      setSaveError(message);
    } finally {
      setSubmitting(false);
    }
  }, [id, title, description, fossilType, era, buildingRelation, navigate]);

  const handleCancelSave = useCallback(() => {
    setShowSaveModal(false);
  }, []);

  const handleCancel = useCallback(() => {
    if (hasChanges()) {
      setShowCancelModal(true);
    } else {
      navigate('/dashboard/expert');
    }
  }, [navigate, fossil, title, description, fossilType, era, buildingRelation]);

  const handleConfirmCancel = useCallback(() => {
    setShowCancelModal(false);
    navigate('/dashboard/expert');
  }, [navigate]);

  const handleContinueEditing = useCallback(() => {
    setShowCancelModal(false);
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={handleCancel}
          className="btn-secondary inline-flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al panel</span>
        </button>
        <div className="grid md:grid-cols-2 gap-6">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  if (loadError || !fossil) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={handleCancel}
          className="btn-secondary inline-flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al panel</span>
        </button>
        <div className="card border-red-300 bg-red-50">
          <div className="flex items-center space-x-2 text-red-700">
            <AlertCircle className="w-5 h-5" />
            <p>{loadError || 'Fósil no encontrado'}</p>
          </div>
        </div>
      </div>
    );
  }

  // Status gate — non-pending fossils are read-only.
  if (fossil.status !== 'PENDIENTE') {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={handleCancel}
          className="btn-secondary inline-flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al panel</span>
        </button>
        <div className="card border-amber-300 bg-amber-50">
          <div className="flex items-center space-x-2 text-amber-800">
            <AlertCircle className="w-5 h-5" />
            <p>
              Este fósil ya fue procesado (estado:{' '}
              <strong>{statusLabel(fossil.status)}</strong>) y su estado no
              permite nuevas ediciones.
            </p>
          </div>
        </div>
        <ReadOnlySummary fossil={fossil} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">Editar fósil</h1>
          <p className="text-stone-600">
            Modificá los datos del hallazgo. Para aprobar o rechazar, volvé al panel de validación.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCancel}
          className="btn-secondary inline-flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al panel</span>
        </button>
      </div>

      {saveError && (
        <div className="card border-red-300 bg-red-50">
          <div className="flex items-center space-x-2 text-red-700">
            <AlertCircle className="w-5 h-5" />
            <p>No fue posible guardar los cambios.</p>
          </div>
        </div>
      )}

      {saveSuccess && (
        <div className="card border-green-300 bg-green-50">
          <div className="flex items-center space-x-2 text-green-700">
            <CheckCircle className="w-5 h-5" />
            <p>Hallazgo actualizado correctamente.</p>
          </div>
        </div>
      )}

      {showNoChangesBanner && (
        <div className="card border-amber-300 bg-amber-50">
          <div className="flex items-center space-x-2 text-amber-700">
            <AlertCircle className="w-5 h-5" />
            <p>No hay cambios para guardar.</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="grid md:grid-cols-2 gap-6">
        {/* Read-only photo gallery */}
        {fossil.images && fossil.images.length > 0 ? (
          <ImageCarousel images={fossil.images} title={fossil.fossilType} />
        ) : (
          <div className="card">
            <h2 className="text-lg font-semibold text-earth-700 mb-4">Fotografía</h2>
            <p className="text-stone-500">Sin imagen</p>
          </div>
        )}

        {/* Editable fields — grouped in a card for visual separation
            from the photo gallery and the action section. */}
        <div className="card space-y-4">
          <h2 className="text-lg font-semibold text-earth-700">Datos editables</h2>

          <div>
            <label
              htmlFor="fossil-title"
              className="block text-sm font-semibold text-stone-700 mb-1"
            >
              Título
            </label>
            <input
              id="fossil-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field w-full"
              required
            />
          </div>

          <div>
            <label
              htmlFor="fossil-description"
              className="block text-sm font-semibold text-stone-700 mb-1"
            >
              Descripción
            </label>
            <textarea
              id="fossil-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field w-full h-28"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="fossil-type"
                className="block text-sm font-semibold text-stone-700 mb-1"
              >
                Tipo de fósil
              </label>
              <select
                id="fossil-type"
                value={fossilType}
                onChange={(e) => setFossilType(e.target.value as FossilType)}
                className="input-field w-full"
              >
                <option value="MOLUSCO">Molusco</option>
                <option value="VEGETAL">Vegetal</option>
                <option value="VERTEBRADO">Vertebrado</option>
                <option value="INVERTEBRADO">Invertebrado</option>
                <option value="OTRO">Otro</option>
                <option value="DESCONOCIDO">Desconocido</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="fossil-era"
                className="block text-sm font-semibold text-stone-700 mb-1"
              >
                Era
              </label>
              <select
                id="fossil-era"
                value={era}
                onChange={(e) => setEra(e.target.value as Era | '')}
                className="input-field w-full"
              >
                <option value="">— Sin especificar —</option>
                <option value="PRECAMBRICO">Precámbrico</option>
                <option value="PALEOZOICO">Paleozoico</option>
                <option value="MESOZOICO">Mesozoico</option>
                <option value="CENOZOICO">Cenozoico</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="fossil-building"
              className="block text-sm font-semibold text-stone-700 mb-1"
            >
              Relación con el edificio
            </label>
            <select
              id="fossil-building"
              value={buildingRelation}
              onChange={(e) => setBuildingRelation(e.target.value as BuildingRelation | '')}
              className="input-field w-full"
            >
              <option value="">— Sin especificar —</option>
              <option value="PROPIETARIO">Propietario</option>
              <option value="INQUILINO">Inquilino</option>
              <option value="VECINO">Vecino</option>
              <option value="TRANSEUNTE">Transeúnte</option>
              <option value="OTRO">Otro</option>
            </select>
          </div>

          {/* Coordinates are read-only here. The expert can see them in
              ReadOnlySummary (when status is not PENDIENTE) but cannot
              edit them on the pending form. */}
        </div>

        {/* Action buttons — only save and cancel. Approve/reject are
            handled from the ExpertDashboard to keep editing and
            decision-making separate. */}
        <div className="md:col-span-2 flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary inline-flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>Guardar cambios</span>
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={submitting}
            className="btn-secondary inline-flex items-center space-x-2"
          >
            Cancelar
          </button>
        </div>
      </form>

      {/* Cancel confirmation modal */}
      <Modal
        isOpen={showCancelModal}
        onClose={handleContinueEditing}
        title="Descartar cambios"
      >
        <div className="space-y-4">
          <p className="text-stone-700">
            Existen cambios sin guardar. ¿Desea descartarlos?
          </p>
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleContinueEditing}
              className="btn-secondary flex-1"
            >
              Continuar editando
            </button>
            <button
              onClick={handleConfirmCancel}
              className="btn-danger flex-1"
            >
              Descartar cambios
            </button>
          </div>
        </div>
      </Modal>

      {/* Save confirmation modal */}
      <Modal
        isOpen={showSaveModal}
        onClose={handleCancelSave}
        title="Confirmar cambios"
      >
        <div className="space-y-4">
          <p className="text-stone-700">
            ¿Desea guardar los cambios realizados en este hallazgo?
          </p>
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleCancelSave}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirmSave}
              disabled={submitting}
              className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

function statusLabel(status: ApprovalStatus): string {
  if (status === 'APROBADO') return 'Aprobado';
  if (status === 'RECHAZADO') return 'Rechazado';
  return 'Pendiente';
}

const ReadOnlySummary: React.FC<{ fossil: FossilRecord }> = ({ fossil }) => (
  <div className="card">
    <h2 className="text-lg font-semibold text-earth-700 mb-2">Datos del fósil</h2>
    <dl className="grid grid-cols-2 gap-3 text-sm">
      <div>
        <dt className="font-semibold text-stone-600">Título</dt>
        <dd>{fossil.title}</dd>
      </div>
      <div>
        <dt className="font-semibold text-stone-600">Tipo</dt>
        <dd>{fossil.fossilType}</dd>
      </div>
      <div>
        <dt className="font-semibold text-stone-600">Era</dt>
        <dd>{fossil.era ?? '—'}</dd>
      </div>
      <div>
        <dt className="font-semibold text-stone-600">Coordenadas</dt>
        <dd>
          {fossil.latitude}, {fossil.longitude}
        </dd>
      </div>
    </dl>
  </div>
);
