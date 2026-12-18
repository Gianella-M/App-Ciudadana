import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Microscope, Pencil, EyeOff, Plus, AlertCircle, CheckCircle, Globe, Lock } from 'lucide-react';
import { ExpertObservation } from '../types';
import { fossilService } from '../services/fossilService';
import { expertService } from '../services/expertService';
import { useAuth } from '../hooks/useAuth';
import { Modal } from './ui/Modal';
import { Tooltip } from './ui/Tooltip';

interface ExpertObservationsProps {
  fossilId: string;
}

const MAX_CONTENT_LENGTH = 5000;

const VISIBILITY_EXPLANATIONS = {
  public: 'Los ciudadanos y operadores podrán consultar esta observación, además de los expertos y administradores.',
  private: 'Solo los expertos y administradores podrán consultar esta observación.',
} as const;

/**
 * "Observaciones del experto" — scientific notes about a fossil,
 * independent of the approve/reject validation flow.
 *
 * Visibility rules (enforced server-side; mirrored here for UI):
 *   - Anonymous / CIUDADANO / OPERADOR: only isPublic observations.
 *   - EXPERTO / SUPER_ADMIN: all observations + create/edit/unpublish
 *     controls. EXPERTO can only modify their own; SUPER_ADMIN any.
 *
 * Saving always goes through a confirmation step whose message depends
 * on the selected visibility. Cancelling keeps the form content.
 */
export const ExpertObservations: React.FC<ExpertObservationsProps> = ({
  fossilId,
}) => {
  const { user, isExpert, isSuperAdmin } = useAuth();
  const canManage = isExpert();

  const [observations, setObservations] = useState<ExpertObservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Form modal state: null = closed, 'new' = create, observation = edit.
  const [editing, setEditing] = useState<ExpertObservation | 'new' | null>(null);
  const [content, setContent] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Confirmation modal shown after the form validates but before any
  // request is sent to the backend.
  const [confirming, setConfirming] = useState(false);

  const [unpublishing, setUnpublishing] = useState<ExpertObservation | null>(null);

  const messageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flashMessage = useCallback(
    (setter: React.Dispatch<React.SetStateAction<string | null>>, message: string) => {
      setter(message);
      if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
      messageTimerRef.current = setTimeout(() => setter(null), 4000);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
    };
  }, []);

  const load = useCallback(async () => {
    try {
      const data = await fossilService.getFossilObservations(fossilId);
      setObservations(data);
      setLoadError('');
    } catch {
      setLoadError('No se pudieron cargar las observaciones.');
    } finally {
      setLoading(false);
    }
  }, [fossilId]);

  useEffect(() => {
    void load();
  }, [load]);

  const canModify = (obs: ExpertObservation) =>
    canManage && (isSuperAdmin() || obs.expertId === user?.id);

  const formatDate = (value: string) =>
    new Date(value).toLocaleDateString('es-AR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  const expertName = (obs: ExpertObservation) =>
    obs.expert ? `${obs.expert.firstName} ${obs.expert.lastName}` : 'Experto';

  const openCreate = () => {
    setEditing('new');
    setContent('');
    setIsPublic(true);
    setFormError('');
  };

  const openEdit = (obs: ExpertObservation) => {
    setEditing(obs);
    setContent(obs.content);
    setIsPublic(obs.isPublic);
    setFormError('');
  };

  const closeForm = () => {
    if (submitting) return;
    setEditing(null);
    setConfirming(false);
  };

  /**
   * Step 1 of saving: validate locally, then ask for confirmation.
   * Nothing is sent to the backend until the user confirms.
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      setFormError('El contenido de la observación es obligatorio.');
      return;
    }
    if (trimmed.length > MAX_CONTENT_LENGTH) {
      setFormError(`El contenido no puede superar los ${MAX_CONTENT_LENGTH} caracteres.`);
      return;
    }
    setFormError('');
    setConfirming(true);
  };

  const handleCancelConfirm = () => {
    // Keep the form open with its content untouched.
    setConfirming(false);
  };

  /**
   * Step 2: the user confirmed — now the request is sent.
   * On error the modal stays open and the content is preserved.
   */
  const handleConfirmSave = async () => {
    const trimmed = content.trim();
    setConfirming(false);
    setSubmitting(true);
    setFormError('');
    try {
      if (editing === 'new') {
        await expertService.createObservation(fossilId, {
          content: trimmed,
          isPublic,
        });
      } else if (editing) {
        await expertService.updateObservation(editing.id, {
          content: trimmed,
          isPublic,
        });
      }
      setEditing(null);
      flashMessage(setSuccessMessage, 'Observación guardada correctamente.');
      await load();
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'No se pudo guardar la observación.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnpublish = async () => {
    if (!unpublishing) return;
    setActionError('');
    try {
      await expertService.unpublishObservation(unpublishing.id);
      setUnpublishing(null);
      flashMessage(setSuccessMessage, 'Observación despublicada.');
      await load();
    } catch (err: any) {
      setActionError(err?.response?.data?.message || 'No se pudo despublicar la observación.');
      setUnpublishing(null);
    }
  };

  const confirmMessage = isPublic
    ? '¿Publicar esta observación? Los ciudadanos y operadores podrán consultarla.'
    : '¿Guardar esta observación como privada? Solo los expertos y administradores podrán consultarla.';

  return (
    <div
      className="card border-l-4 border-l-nature-500"
      data-testid="expert-observations"
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-earth-700 flex items-center space-x-2">
          <Microscope className="w-5 h-5 text-nature-600" />
          <span>Observaciones del experto</span>
        </h2>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="btn-secondary inline-flex items-center space-x-1 text-sm"
            data-testid="add-observation"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar</span>
          </button>
        )}
      </div>

      {successMessage && (
        <div
          role="status"
          className="mb-3 flex items-center space-x-2 text-sm text-nature-800 bg-nature-50 border border-nature-200 rounded-lg px-3 py-2"
          data-testid="observation-success"
        >
          <CheckCircle className="w-4 h-4" />
          <span>{successMessage}</span>
        </div>
      )}
      {actionError && (
        <div className="mb-3 flex items-center space-x-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4" />
          <span>{actionError}</span>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-stone-500">Cargando observaciones…</p>
      ) : loadError ? (
        <p className="text-sm text-red-600">{loadError}</p>
      ) : observations.length === 0 ? (
        <p className="text-sm text-stone-500">
          Este hallazgo todavía no cuenta con observaciones de expertos.
        </p>
      ) : (
        <ul className="space-y-4">
          {observations.map((obs) => {
            const wasEdited =
              new Date(obs.updatedAt).getTime() > new Date(obs.createdAt).getTime() + 1000;
            return (
              <li
                key={obs.id}
                className="border border-stone-200 rounded-lg p-4 bg-stone-50"
                data-testid="observation-item"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="text-sm">
                    <span className="font-semibold text-stone-800">
                      {expertName(obs)}
                    </span>
                    <span className="text-stone-500">
                      {' · '}
                      {formatDate(obs.createdAt)}
                      {wasEdited && ` (actualizada el ${formatDate(obs.updatedAt)})`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {/* Visibility badge — only staff ever see this list
                        with private records, but the badge is rendered
                        for any manager regardless of isPublic. */}
                    {canManage && (
                      <span
                        className={
                          obs.isPublic
                            ? 'badge-success text-xs'
                            : 'badge-warning text-xs'
                        }
                        data-testid={
                          obs.isPublic ? 'visibility-public' : 'visibility-private'
                        }
                      >
                        {obs.isPublic ? 'Pública' : 'Privada'}
                      </span>
                    )}
                    {canModify(obs) && (
                      <>
                        <Tooltip content="Editar observación" position="bottom">
                          <button
                            type="button"
                            onClick={() => openEdit(obs)}
                            className="text-stone-500 hover:text-earth-700"
                            aria-label="Editar observación"
                            data-testid="edit-observation"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </Tooltip>
                        {obs.isPublic && (
                          <Tooltip content="Despublicar observación" position="bottom">
                            <button
                              type="button"
                              onClick={() => setUnpublishing(obs)}
                              className="text-stone-500 hover:text-amber-700"
                              aria-label="Despublicar observación"
                              data-testid="unpublish-observation"
                            >
                              <EyeOff className="w-4 h-4" />
                            </button>
                          </Tooltip>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <p className="text-sm text-stone-700 whitespace-pre-wrap">{obs.content}</p>
              </li>
            );
          })}
        </ul>
      )}

      {/* Create / edit modal */}
      <Modal
        isOpen={editing !== null}
        onClose={closeForm}
        title={editing === 'new' ? 'Nueva observación' : 'Editar observación'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="observation-content"
              className="block text-sm font-semibold text-stone-700 mb-1"
            >
              Observación científica
            </label>
            <textarea
              id="observation-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={5}
              maxLength={MAX_CONTENT_LENGTH}
              className="input-field w-full"
              placeholder="Describí las características morfológicas, interpretación científica, estado de conservación, etc."
              data-testid="observation-content"
            />
            <p className="text-xs text-stone-500 mt-1 text-right">
              {content.length}/{MAX_CONTENT_LENGTH}
            </p>
          </div>

          {/* Visibility selector — segmented control, accessible via
              role="radiogroup" + arrow-key-free buttons (each is a
              normal button, works on mobile tap). */}
          <div>
            <span className="block text-sm font-semibold text-stone-700 mb-1">
              Visibilidad
            </span>
            <div
              className="grid grid-cols-2 gap-2"
              role="radiogroup"
              aria-label="Visibilidad de la observación"
            >
              <button
                type="button"
                role="radio"
                aria-checked={isPublic}
                onClick={() => setIsPublic(true)}
                className={`flex items-center justify-center space-x-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  isPublic
                    ? 'border-nature-500 bg-nature-50 text-nature-800'
                    : 'border-stone-300 bg-white text-stone-600 hover:border-stone-400'
                }`}
                data-testid="visibility-public-option"
              >
                <Globe className="w-4 h-4" />
                <span>Pública</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={!isPublic}
                onClick={() => setIsPublic(false)}
                className={`flex items-center justify-center space-x-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  !isPublic
                    ? 'border-amber-500 bg-amber-50 text-amber-800'
                    : 'border-stone-300 bg-white text-stone-600 hover:border-stone-400'
                }`}
                data-testid="visibility-private-option"
              >
                <Lock className="w-4 h-4" />
                <span>Privada</span>
              </button>
            </div>
            <p className="text-xs text-stone-500 mt-2">
              {isPublic
                ? VISIBILITY_EXPLANATIONS.public
                : VISIBILITY_EXPLANATIONS.private}
            </p>
          </div>

          {formError && (
            <p className="text-sm text-red-600" data-testid="observation-form-error">
              {formError}
            </p>
          )}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={closeForm}
              disabled={submitting}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex-1 disabled:opacity-50"
              data-testid="observation-submit"
            >
              {submitting ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Save confirmation — shown BEFORE any request is sent. The
          message depends on the selected visibility. Cancelling keeps
          the form content untouched. */}
      <Modal
        isOpen={confirming}
        onClose={handleCancelConfirm}
        title="Confirmar observación"
      >
        <div className="space-y-4">
          <p className="text-stone-700" data-testid="confirm-message">
            {confirmMessage}
          </p>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleCancelConfirm}
              className="btn-secondary flex-1"
              data-testid="confirm-cancel"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirmSave}
              disabled={submitting}
              className="btn-primary flex-1 disabled:opacity-50"
              data-testid="confirm-save"
            >
              {submitting ? 'Guardando…' : 'Confirmar'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Unpublish confirmation */}
      <Modal
        isOpen={unpublishing !== null}
        onClose={() => setUnpublishing(null)}
        title="Despublicar observación"
      >
        <div className="space-y-4">
          <p className="text-stone-700">
            La observación dejará de ser visible para ciudadanos y operadores.
            El registro se conserva y puedes volver a publicarla editándola.
          </p>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setUnpublishing(null)}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleUnpublish}
              className="btn-danger flex-1"
              data-testid="confirm-unpublish"
            >
              Despublicar
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
