import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Plus, FileText, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatsCard } from '../components/ui/StatsCard';
import { fossilService } from '../services/fossilService';
import { FossilRecord } from '../types';
import { FossilCard } from '../components/FossilCard';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';

export const CitizenDashboard: React.FC = () => {
  const { user } = useAuth();
  const [myFossils, setMyFossils] = useState<FossilRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    approved: 0,
    pending: 0,
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await fossilService.getMyFossils();
      const fossils = Array.isArray(response) ? response : (response as any).data || [];
      setMyFossils(fossils);
      
      setStats({
        total: fossils.length,
        approved: fossils.filter((f: FossilRecord) => f.status === 'APROBADO').length,
        pending: fossils.filter((f: FossilRecord) => f.status === 'PENDIENTE').length,
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setMyFossils([]);
    } finally {
      setLoading(false);
    }
  };

  const recentFossils = myFossils.slice(0, 3);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="section-title">Mi Panel</h1>
        <p className="text-stone-600">Bienvenido de nuevo, {user?.name}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatsCard
          title="Mis Hallazgos"
          value={stats.total}
          icon={FileText}
          color="earth"
        />
        <StatsCard
          title="Aprobados"
          value={stats.approved}
          icon={CheckCircle}
          color="nature"
        />
        <StatsCard
          title="Pendientes"
          value={stats.pending}
          icon={Clock}
          color="amber"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Link
          to="/fossil-form"
          className="card-plain flex items-center space-x-4 group hover:shadow-large transition-all"
        >
          <div className="p-4 bg-nature-100 rounded-xl group-hover:bg-nature-200 transition-colors">
            <Plus className="w-8 h-8 text-nature-600" />
          </div>
          <div>
            <h3 className="font-semibold text-earth-700">Cargar Nuevo Hallazgo</h3>
            <p className="text-sm text-stone-600">Registra un fósil que hayas encontrado</p>
          </div>
        </Link>
        <Link
          to="/my-fossils"
          className="card-plain flex items-center space-x-4 group hover:shadow-large transition-all"
        >
          <div className="p-4 bg-earth-100 rounded-xl group-hover:bg-earth-200 transition-colors">
            <FileText className="w-8 h-8 text-earth-600" />
          </div>
          <div>
            <h3 className="font-semibold text-earth-700">Ver Mis Hallazgos</h3>
            <p className="text-sm text-stone-600">Consulta todos tus registros</p>
          </div>
        </Link>
      </div>

      <div>
        <h2 className="section-title">Mis Hallazgos Recientes</h2>
        {loading ? (
          <div className="grid md:grid-cols-3 gap-6">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : recentFossils.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="Aún no tienes hallazgos"
            description="Comienza contribuyendo al proyecto registrando tu primer fósil"
            action={{
              label: 'Registrar Primer Fósil',
              onClick: () => window.location.href = '/fossil-form',
            }}
          />
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {recentFossils.map((fossil) => (
              <FossilCard key={fossil.id} fossil={fossil} showStatus={true} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
