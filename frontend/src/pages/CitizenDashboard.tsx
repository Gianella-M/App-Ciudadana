import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Plus, FileText, CheckCircle, Clock, TrendingUp, MapPin, Award, ChevronRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fossilService } from '../services/fossilService';
import { FossilRecord } from '../types';
import { FossilCard } from '../components/FossilCard';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';

export const CitizenDashboard: React.FC = () => {
  const { user } = useAuth();
  const [myFossils, setMyFossils] = useState<FossilRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    approved: 0,
    pending: 0,
    rejected: 0,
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
        rejected: fossils.filter((f: FossilRecord) => f.status === 'RECHAZADO').length,
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setMyFossils([]);
    } finally {
      setLoading(false);
    }
  };

  const recentFossils = myFossils.slice(0, 3);

  const capitalizeName = (name: string | undefined) => {
    if (!name) return '';
    return name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  const getContributorLevel = (total: number) => {
    if (total >= 20) return { label: 'Investigador Senior', color: 'from-amber-500 to-orange-600', icon: Award };
    if (total >= 10) return { label: 'Explorador Avanzado', color: 'from-nature-500 to-nature-700', icon: MapPin };
    if (total >= 5) return { label: 'Observador Curioso', color: 'from-earth-500 to-earth-700', icon: FileText };
    return { label: 'Nuevo Descubridor', color: 'from-stone-400 to-stone-600', icon: Sparkles };
  };

  const contributorLevel = getContributorLevel(stats.total);
  const approvalRate = stats.total > 0 ? Math.round((stats.approved / stats.total) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Hero Welcome */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-earth-800 via-earth-700 to-stone-800 p-8 md:p-12 shadow-2xl">
        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-earth-600/20 blur-3xl animate-pulse" />
        <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-nature-600/15 blur-2xl" />
        
        <div className="relative z-10">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="space-y-3 max-w-xl">
              <p className="text-earth-200 text-sm font-medium tracking-widest uppercase">
                Ciencia Ciudadana
              </p>
              <h1 className="text-3xl md:text-5xl font-bold text-white leading-tight">
                Bienvenido, <span className="text-nature-300">{capitalizeName(user?.name)}</span>
              </h1>
              <p className="text-earth-100/80 text-base md:text-lg leading-relaxed">
                Tu contribución ayuda a preservar el patrimonio geológico de la ciudad. 
                Cada hallazgo cuenta una historia de millones de años.
              </p>
              
              {/* Contributor Badge */}
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r ${contributorLevel.color} shadow-lg mt-4`}>
                <contributorLevel.icon className="w-5 h-5 text-white" />
                <span className="text-white font-semibold text-sm">{contributorLevel.label}</span>
              </div>
            </div>
            
            <div className="hidden md:block relative">
              <div className="w-24 h-24 rounded-full border-2 border-nature-400/30 flex items-center justify-center animate-spin" style={{ animationDuration: '20s' }}>
                <div className="w-16 h-16 rounded-full border border-earth-400/40 flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-nature-500/40" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats with Progress */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card-plain relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-stone-600 mb-1">Mis Hallazgos</p>
              <p className="text-3xl font-bold text-stone-900">{stats.total}</p>
            </div>
            <div className="p-4 rounded-xl bg-earth-100 text-earth-600">
              <FileText className="w-8 h-8" />
            </div>
          </div>
          <div className="w-full bg-stone-200 rounded-full h-2">
            <div 
              className="bg-earth-500 h-2 rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(stats.total * 5, 100)}%` }}
            />
          </div>
          <p className="text-xs text-stone-500 mt-2">+{stats.total} registros en total</p>
        </div>

        <div className="card-plain relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-stone-600 mb-1">Tasa de Aprobación</p>
              <p className="text-3xl font-bold text-stone-900">{approvalRate}%</p>
            </div>
            <div className="p-4 rounded-xl bg-nature-100 text-nature-600">
              <CheckCircle className="w-8 h-8" />
            </div>
          </div>
          <div className="w-full bg-stone-200 rounded-full h-2">
            <div 
              className="bg-nature-500 h-2 rounded-full transition-all duration-500" 
              style={{ width: `${approvalRate}%` }}
            />
          </div>
          <p className="text-xs text-stone-500 mt-2">{stats.approved} de {stats.total} aprobados</p>
        </div>

        <div className="card-plain relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-stone-600 mb-1">Pendientes</p>
              <p className="text-3xl font-bold text-stone-900">{stats.pending}</p>
            </div>
            <div className="p-4 rounded-xl bg-amber-100 text-amber-600">
              <Clock className="w-8 h-8" />
            </div>
          </div>
          <div className="w-full bg-stone-200 rounded-full h-2">
            <div 
              className="bg-amber-500 h-2 rounded-full transition-all duration-500" 
              style={{ width: `${stats.total > 0 ? (stats.pending / stats.total) * 100 : 0}%` }}
            />
          </div>
          <p className="text-xs text-stone-500 mt-2">
            {stats.pending > 0 ? 'Esperando revisión de expertos' : 'Sin hallazgos pendientes'}
          </p>
        </div>
      </div>

      {/* Action Cards with Gradients */}
      <div className="grid md:grid-cols-2 gap-6">
        <Link
          to="/fossil-form"
          className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-nature-500 to-nature-700 p-6 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
          <div className="relative z-10 flex items-center space-x-4">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
              <Plus className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-white text-lg">Cargar Nuevo Hallazgo</h3>
              <p className="text-nature-100 text-sm mt-1">Registra un fósil que hayas encontrado</p>
            </div>
            <ChevronRight className="w-6 h-6 text-white/70 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          to="/my-fossils"
          className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-earth-500 to-earth-700 p-6 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
          <div className="relative z-10 flex items-center space-x-4">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
              <FileText className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-white text-lg">Ver Mis Hallazgos</h3>
              <p className="text-earth-100 text-sm mt-1">Consulta todos tus registros</p>
            </div>
            <ChevronRight className="w-6 h-6 text-white/70 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>
      </div>

      {/* Recent Fossils */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="section-title mb-0">Mis Hallazgos Recientes</h2>
          {myFossils.length > 3 && (
            <Link 
              to="/my-fossils" 
              className="text-nature-600 hover:text-nature-700 font-medium text-sm flex items-center gap-1 group"
            >
              Ver todos 
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          )}
        </div>
        
        {loading ? (
          <div className="grid md:grid-cols-3 gap-6">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : recentFossils.length === 0 ? (
          <div className="card-plain p-8 text-center">
            <div className="w-16 h-16 bg-earth-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-8 h-8 text-earth-600" />
            </div>
            <h3 className="text-xl font-bold text-earth-700 mb-2">Aún no tienes hallazgos</h3>
            <p className="text-stone-600 mb-6 max-w-md mx-auto">
              Comienza tu viaje como científico ciudadano. Cada hallazgo que registres 
              contribuye al conocimiento geológico de nuestra ciudad.
            </p>
            <Link 
              to="/fossil-form"
              className="inline-flex items-center gap-2 px-6 py-3 bg-nature-600 hover:bg-nature-700 text-white rounded-xl font-medium transition-colors"
            >
              <Plus className="w-5 h-5" />
              Registrar Primer Fósil
            </Link>
          </div>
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
