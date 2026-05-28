import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Clock, TrendingUp } from 'lucide-react';
import { StatsCard } from '../components/ui/StatsCard';
import { fossilService } from '../services/fossilService';
import { FossilRecord } from '../types';
import { FossilCard } from '../components/FossilCard';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';

export const ExpertDashboard: React.FC = () => {
  const [pendingFossils, setPendingFossils] = useState<FossilRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await fossilService.getFossils();
      const allFossils = Array.isArray(response) ? response : (response as any).data || [];
      
      setPendingFossils(allFossils.filter((f: FossilRecord) => f.status === 'PENDIENTE'));
      
      setStats({
        pending: allFossils.filter((f: FossilRecord) => f.status === 'PENDIENTE').length,
        approved: allFossils.filter((f: FossilRecord) => f.status === 'APROBADO').length,
        rejected: allFossils.filter((f: FossilRecord) => f.status === 'RECHAZADO').length,
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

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
              <FossilCard key={fossil.id} fossil={fossil} showStatus={true} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
