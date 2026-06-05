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
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-earth-800 via-earth-700 to-stone-800 p-8 md:p-12 shadow-2xl">
        {/* Decorative organic shapes */}
        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-earth-600/20 blur-3xl animate-pulse" />
        <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-nature-600/15 blur-2xl" />
        
        {/* Subtle texture overlay */}
        <div className="absolute inset-0 opacity-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMSIvPgo8L3N2Zz4=')]" />
        
        <div className="relative z-10">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="space-y-3">
              <p className="text-earth-200 text-sm font-medium tracking-widest uppercase">
                Ciencia Ciudadana
              </p>
              <h1 className="text-3xl md:text-5xl font-bold text-white leading-tight">
                Bienvenido de nuevo,
                <span className="block text-nature-300 mt-1">{user?.name}</span>
              </h1>
              <p className="text-earth-100/80 max-w-lg text-base md:text-lg leading-relaxed">
                Tu contribución ayuda a preservar el patrimonio geológico de la ciudad. 
                Cada hallazgo cuenta una historia de millones de años.
              </p>
            </div>
            
            {/* Animated decorative element */}
            <div className="hidden md:block relative">
              <div className="w-24 h-24 rounded-full border-2 border-nature-400/30 flex items-center justify-center animate-spin" style={{ animationDuration: '20s' }}>
                <div className="w-16 h-16 rounded-full border border-earth-400/40 flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-nature-500/40" />
                </div>
              </div>
            </div>
          </div>
          
          {/* Stats summary bar */}
          <div className="mt-8 flex flex-wrap gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-6 py-3 border border-white/10">
              <span className="text-2xl font-bold text-white">{stats.total}</span>
              <span className="text-earth-200 text-sm ml-2">hallazgos registrados</span>
            </div>
            {stats.approved > 0 && (
              <div className="bg-nature-500/20 backdrop-blur-sm rounded-2xl px-6 py-3 border border-nature-400/20">
                <span className="text-2xl font-bold text-nature-300">{stats.approved}</span>
                <span className="text-nature-200 text-sm ml-2">aprobados</span>
              </div>
            )}
          </div>
        </div>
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
