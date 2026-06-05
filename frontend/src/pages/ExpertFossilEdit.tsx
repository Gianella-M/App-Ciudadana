import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, CheckCircle, XCircle, AlertCircle, ImageIcon } from 'lucide-react';
import { expertService } from '../services/expertService';
import {
  ApprovalStatus,
  Era,
  FossilRecord,
  FossilType,
} from '../types';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';
import { getImageUrl } from '../utils/imageUtils';

/**
 * WU5 — Expert fossil edit page.
 *
 * Dedicated full-page view for an expert to review and act on a
 * pending fossil. The dashboard's card-level approve/reject/edit
 * buttons (WU4) navigate here for two reasons:
 *   1. The form has 7 editable fields + a photo gallery + 4 action
 *      buttons — too much for a single card.
 *   2. Reject REQUIRES a non-empty comment (per spec R-Reject); the
 *      card cannot collect a comment without expanding.
 *
 * Behavior contract (from design.md + spec R-Edit / R-Reject):
 *   - Load the fossil via expertService.getFossilById(id).
 *   - Pre-fill 7 editable fields: title, description, fossilType, era,
 *     buildingRelation, latitude, longitude.
 *   - Render the photo as a read-only gallery.
 *   - Status gate: if the fossil is not PENDIENTE, render a read-only
 *     message and hide the action buttons.
 *   - "Guardar cambios"  → expertService.editFossil(id, data) → back.
 *   - "Aprobar"         → expertService.approveFossil(id, undefined) → back.
 *   - "Rechazar"        → require non-empty comment → rejectFossil(id, c) → back.
 *   - "Cancelar"        → back to dashboard, no service calls.
 */
export const ExpertFossilEdit: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [fossil, setFossil] = useState<FossilRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [rejectComment, setRejectComment] = useState('');

  // Form state — bound to the editable fields.
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [fossilType, setFossilType] = useState<FossilType>('DESCONOCIDO');
  const [era, setEra] = useState<Era | ''>('');
  const [buildingRelation, setBuildingRelation] = useState<string>('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    expertService
      .getFossilById(id)
      .then((data) => {
        if (cancelled) return;
        setFossil(data);
        setTitle(data.name);
        setDescription(data.comments ?? '');
        setFossilType(data.fossilType);
        setEra(data.era ?? '');
        setBuildingRelation(data.buildingRelation ?? '');
        setLatitude(String(data.latitude));
        setLongitude(String(data.longitude));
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

  const handleSave = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!id) return;
      setActionError('');
      setSubmitting(true);
      try {
        await expertService.editFossil(id, {
          name: title,
          comments: description || undefined,
          fossilType,
          era: era === '' ? undefined : (era as Era),
          buildingRelation,
          latitude: Number(latitude),
          longitude: Number(longitude),
        } as Partial<FossilRecord>);
        navigate('/dashboard/expert');
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Error al guardar los cambios';
        setActionError(message);
      } finally {
        setSubmitting(false);
      }
    },
    [id, title, description, fossilType, era, buildingRelation, latitude, longitude, navigate],
  );

  const handleApprove = useCallback(async () => {
    if (!id) return;
    setActionError('');
    setSubmitting(true);
    try {
      await expertService.approveFossil(id, undefined);
      navigate('/dashboard/expert');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al aprobar el fósil';
      setActionError(message);
    } finally {
      setSubmitting(false);
    }
  }, [id, navigate]);

  const handleReject = useCallback(async () => {
    if (!id) return;
    // Reject REQUIRES a non-empty comment (spec R-Reject).
    if (rejectComment.trim() === '') {
      setActionError('El comentario es obligatorio para rechazar un fósil.');
      return;
    }
    setActionError('');
    setSubmitting(true);
    try {
      await expertService.rejectFossil(id, rejectComment);
      navigate('/dashboard/expert');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al rechazar el fósil';
      setActionError(message);
    } finally {
      setSubmitting(false);
    }
  }, [id, rejectComment, navigate]);

  const handleCancel = useCallback(() => {
    navigate('/dashboard/expert');
  }, [navigate]);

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
          <h1 className="section-title">Revisar y editar fósil</h1>
          <p className="text-stone-600">
            Ajustá los datos del hallazgo antes de aprobarlo o rechazarlo.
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

      {actionError && (
        <div className="card border-red-300 bg-red-50">
          <div className="flex items-center space-x-2 text-red-700">
            <AlertCircle className="w-5 h-5" />
            <p>{actionError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="grid md:grid-cols-2 gap-6">
        {/* Read-only photo gallery */}
        <div className="card">
          <h2 className="text-lg font-semibold text-earth-700 mb-4 flex items-center space-x-2">
            <ImageIcon className="w-5 h-5" />
            <span>Fotografía</span>
          </h2>
          {fossil.images && fossil.images.length > 0 ? (
            <div className="space-y-3">
              {fossil.images.map((img, idx) => (
                <img
                  key={img.id || idx}
                  src={getImageUrl(img.imagePath)}
                  alt={`${fossil.fossilType} - imagen ${idx + 1}`}
                  className="w-full h-72 object-cover rounded-xl"
                />
              ))}
            </div>
          ) : (
            <p className="text-stone-500">Sin imagen</p>
          )}
          <p className="text-xs text-stone-500 mt-3">
            La fotografía fue subida por el ciudadano. El experto no puede
            reemplazarla desde esta vista.
          </p>
        </div>

        {/* Editable fields */}
        <div className="space-y-4">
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
              className="input w-full"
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
              className="input w-full h-28"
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
                className="input w-full"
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
                className="input w-full"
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
            <input
              id="fossil-building"
              type="text"
              value={buildingRelation}
              onChange={(e) => setBuildingRelation(e.target.value)}
              className="input w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="fossil-lat"
                className="block text-sm font-semibold text-stone-700 mb-1"
              >
                Latitud
              </label>
              <input
                id="fossil-lat"
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="input w-full"
                required
              />
            </div>
            <div>
              <label
                htmlFor="fossil-lng"
                className="block text-sm font-semibold text-stone-700 mb-1"
              >
                Longitud
              </label>
              <input
                id="fossil-lng"
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="input w-full"
                required
              />
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="md:col-span-2 space-y-4">
          <div>
            <label
              htmlFor="reject-comment"
              className="block text-sm font-semibold text-stone-700 mb-1"
            >
              Comentario de rechazo (obligatorio para rechazar)
            </label>
            <textarea
              id="reject-comment"
              value={rejectComment}
              onChange={(e) => setRejectComment(e.target.value)}
              className="input w-full h-24"
              placeholder="Explicá por qué este fósil debe ser rechazado…"
            />
          </div>

          <div className="flex flex-wrap gap-3">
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
              onClick={handleApprove}
              disabled={submitting}
              className="btn-nature inline-flex items-center space-x-2"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Aprobar</span>
            </button>
            <button
              type="button"
              onClick={handleReject}
              disabled={submitting}
              className="btn-danger inline-flex items-center space-x-2"
            >
              <XCircle className="w-4 h-4" />
              <span>Rechazar</span>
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
        </div>
      </form>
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
        <dd>{fossil.name}</dd>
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
