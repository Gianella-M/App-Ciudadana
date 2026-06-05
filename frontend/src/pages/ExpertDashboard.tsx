import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, TrendingUp } from 'lucide-react';
import { StatsCard } from '../components/ui/StatsCard';
import { expertService } from '../services/expertService';
import { FossilRecord } from '../types';
import { FossilCard } from '../components/FossilCard';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';

/**
 * WU4 — Expert dashboard.
 *
 * Data source changes (vs WU3 baseline):
 *   - Replaces `fossilService.getFossils()` (generic paginated list with
 *     client-side filter) with `expertService.getPendingFossils()`
 *     (server-side `PENDIENTE` filter).
 *   - Replaces client-side `.filter()` counts with
 *     `expertService.getStats()` (server-side `count`).
 *
 * Card action callbacks:
 *   - Aprobar: delegated to `expertService.approveFossil(id)`, then
 *     refreshes the pending list so the approved fossil disappears.
 *   - Rechazar: navigates to `/dashboard/expert/fossils/:id/edit` so
 *     the expert can supply a mandatory comment (per spec R-Reject).
 *   - Ver/Editar: navigates to `/dashboard/expert/fossils/:id/edit`
 *     (the WU5 dedicated edit page).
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

  const handleReject = useCallback(
    (id: string) => {
      // Reject needs a mandatory comment, which the card does not collect.
      // Navigate to the edit page so the expert can supply the comment.
      navigate(`/dashboard/expert/fossils/${id}/edit`);
    },
    [navigate],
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
                onReject={handleReject}
                onEdit={handleEdit}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
