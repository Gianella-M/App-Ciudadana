import React, { useEffect, useState } from 'react';
import { Database, Settings, FileText, Clock, CheckCircle, XCircle, Search } from 'lucide-react';
import { StatsCard } from '../components/ui/StatsCard';
import { fossilService } from '../services/fossilService';
import { FossilRecord } from '../types';
import { FossilCard } from '../components/FossilCard';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';

export const OperatorDashboard: React.FC = () => {
  const [fossils, setFossils] = useState<FossilRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const response = await fossilService.getFossils(1, 100);
      const allFossils = response.data || [];
      setFossils(allFossils);
      setStats({
        total: allFossils.length,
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

  const filteredFossils = fossils.filter(fossil => {
    const matchesSearch = 
      (fossil.title?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (fossil.address?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
      (`${fossil.user?.firstName ?? ''} ${fossil.user?.lastName ?? ''}`.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'ALL' || fossil.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="section-title">Panel de Operador</h1>
        <p className="text-stone-600">
          Gestión de operaciones y mantenimiento del sistema
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Registros"
          value={stats.total}
          icon={FileText}
          color="earth"
        />
        <StatsCard
          title="Pendientes"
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

      <div className="card dark:bg-stone-100 dark:border dark:border-stone-300">
        <h2 className="text-xl font-bold text-earth-700 mb-4">Gestión de Registros</h2>
        
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="md:w-1/2 lg:w-1/3 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
            <input
              type="text"
              placeholder="Buscar por título, dirección o usuario..."
              className="input-field pl-10 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="md:w-1/2 lg:w-1/3">
            <select
              className="input-field w-full"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Todos los estados</option>
              <option value="PENDIENTE">Pendiente</option>
              <option value="APROBADO">Aprobado</option>
              <option value="RECHAZADO">Rechazado</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-3 gap-6">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : filteredFossils.length === 0 ? (
          <div className="text-center py-8 text-stone-500">
            No se encontraron registros
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFossils.map((fossil) => (
              <FossilCard key={fossil.id} fossil={fossil} showStatus={true} />
            ))}
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-bold text-earth-700 mb-4">Mantenimiento</h2>
          <p className="text-stone-600 mb-4">
            Realiza tareas de mantenimiento y actualizaciones del sistema
          </p>
          <div className="flex items-center space-x-2 text-stone-400">
            <Settings className="w-6 h-6" />
            <span>Funcionalidad próximamente disponible</span>
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold text-earth-700 mb-4">Base de Datos</h2>
          <p className="text-stone-600 mb-4">
            Estado de la base de datos y operaciones de respaldo
          </p>
          <div className="flex items-center space-x-2 text-stone-400">
            <Database className="w-6 h-6" />
            <span>Funcionalidad próximamente disponible</span>
          </div>
        </div>
      </div>
    </div>
  );
};
