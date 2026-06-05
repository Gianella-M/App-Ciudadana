import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, TrendingUp } from 'lucide-react';
import { StatsCard } from '../components/ui/StatsCard';
import { expertService } from '../services/expertService';
import { FossilRecord } from '../types';
import { FossilCard } from '../components/FossilCard';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';

/**
 * WU6 — Expert dashboard with inline reject.
 *
 * What changed vs WU4 baseline:
 *   - Reject is now an inline action performed on the FossilCard (a
 *     textarea + Confirmar/Cancelar). The card calls back with
 *     `(id, comment)` once the expert confirms. The dashboard wires
 *     that directly to `expertService.rejectFossil(id, comment)`.
 *   - The reject flow uses optimistic UI: the card is removed from
 *     `pendingFossils` BEFORE the API call. If the call fails, the
 *     previous snapshot is restored and an error banner is shown.
 *   - On success, a success banner is shown and the stats are
 *     refreshed so the "Rechazados" counter ticks up.
 *   - The "Ver/Editar" button still navigates to the dedicated edit
 *     page (the only path for actual data modification).
 */
export const ExpertDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [pendingFossils, setPendingFossils] = useState<FossilRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Used to clear the success/error timer if the component unmounts
  // or a new message comes in before the previous one expired.
  const messageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Snapshot of the pending list captured at the start of a reject.
  // Stored in a ref (not a local variable) so the async catch block
  // can always restore the exact pre-reject array even if the
  // component has re-rendered in the meantime.
  const rejectSnapshotRef = useRef<FossilRecord[] | null>(null);

  const flashMessage = (
    setter: React.Dispatch<React.SetStateAction<string | null>>,
    message: string,
  ) => {
    setter(message);
    if (messageTimerRef.current) {
      clearTimeout(messageTimerRef.current);
    }
    messageTimerRef.current = setTimeout(() => setter(null), 4000);
  };

  useEffect(() => {
    return () => {
      if (messageTimerRef.current) {
        clearTimeout(messageTimerRef.current);
      }
    };
  }, []);

  const loadDashboardData = useCallback(async () => {
    try {
      const [pending, serverStats] = await Promise.all([
        expertService.getPendingFossils(),
        expertService.getStats(),
      ]);

      setPendingFossils(pending);
      setStats(serverStats);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const handleApprove = useCallback(
    async (id: string) => {
      try {
        // The card does not collect a comment (the comment UI lives on
        // the dedicated edit page). Approve with an empty body — the
        // server treats this as "no comment".
        await expertService.approveFossil(id);
        await loadDashboardData();
      } catch (error) {
        console.error('Error approving fossil:', error);
      }
    },
    [loadDashboardData],
  );

  const handleRejectInline = useCallback(
    async (id: string, comment: string) => {
      // Optimistic UI: remove the card from the visible pending list
      // BEFORE the network round-trip so the expert gets instant
      // feedback.
      // The snapshot must survive the async/await boundary even if
      // React re-creates this callback mid-flight. We use a ref (set
      // here, before the setState) so the catch block can read the
      // exact pre-reject array regardless of closure staleness.
      rejectSnapshotRef.current = pendingFossils;
      setPendingFossils((current) => current.filter((f) => f.id !== id));

      try {
        await expertService.rejectFossil(id, comment);
        // Refresh stats so the "Rechazados" counter increments.
        await loadDashboardData();
        flashMessage(
          setSuccessMessage,
          'Hallazgo rechazado correctamente.',
        );
      } catch (error) {
        console.error('Error rejecting fossil:', error);
        const snapshot = rejectSnapshotRef.current;
        if (snapshot) {
          setPendingFossils(snapshot);
        }
        flashMessage(
          setErrorMessage,
          'No se pudo rechazar el hallazgo. Intentá de nuevo.',
        );
      }
    },
    [pendingFossils, loadDashboardData],
  );

  const handleEdit = useCallback(
    (id: string) => {
      navigate(`/dashboard/expert/fossils/${id}/edit`);
    },
    [navigate],
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="section-title">Panel de Experto</h1>
        <p className="text-stone-600">
          Valida y revisa los hallazgos de fósiles registrados por ciudadanos
        </p>
      </div>

      {/* Inline banners — replace a full toast library for now. */}
      {successMessage && (
        <div
          role="status"
          data-testid="success-banner"
          className="rounded-xl border border-nature-200 bg-nature-50 px-4 py-3 text-nature-800"
        >
          {successMessage}
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          data-testid="error-banner"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatsCard
          title="Pendientes de Validación"
          value={stats.pending}
          icon={Clock}
          color="amber"
        />
        <StatsCard
          title="Aprobados"
          value={stats.approved}
          icon={CheckCircle}
          color="nature"
        />
        <StatsCard
          title="Rechazados"
          value={stats.rejected}
          icon={XCircle}
          color="earth"
        />
      </div>

      <div>
        <h2 className="section-title">Hallazgos Pendientes de Validación</h2>
        {loading ? (
          <div className="grid md:grid-cols-3 gap-6">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : pendingFossils.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="No hay hallazgos pendientes"
            description="Todos los hallazgos han sido procesados"
          />
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {pendingFossils.map((fossil) => (
              <FossilCard
                key={fossil.id}
                fossil={fossil}
                showStatus
                expertMode
                onApprove={handleApprove}
                onRejectInline={handleRejectInline}
                onEdit={handleEdit}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
