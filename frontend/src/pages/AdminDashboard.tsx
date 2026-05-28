import React, { useEffect, useState } from 'react';
import { Users, FileText, Shield, CheckCircle, TrendingUp } from 'lucide-react';
import { StatsCard } from '../components/ui/StatsCard';
import { fossilService } from '../services/fossilService';
import { FossilRecord } from '../types';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalFossils: 0,
    pending: 0,
    approved: 0,
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await fossilService.getFossils();
      const allFossils = Array.isArray(response) ? response : (response as any).data || [];
      
      setStats({
        totalUsers: 0,
        totalFossils: allFossils.length,
        pending: allFossils.filter((f: FossilRecord) => f.status === 'PENDIENTE').length,
        approved: allFossils.filter((f: FossilRecord) => f.status === 'APROBADO').length,
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="section-title">Panel de Administración</h1>
        <p className="text-stone-600">
          Gestión general del sistema y métricas de plataforma
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Usuarios"
          value={stats.totalUsers}
          icon={Users}
          color="earth"
        />
        <StatsCard
          title="Total Hallazgos"
          value={stats.totalFossils}
          icon={FileText}
          color="nature"
        />
        <StatsCard
          title="Pendientes"
          value={stats.pending}
          icon={Shield}
          color="amber"
        />
        <StatsCard
          title="Aprobados"
          value={stats.approved}
          icon={CheckCircle}
          color="nature"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-bold text-earth-700 mb-4">Gestión de Usuarios</h2>
          <p className="text-stone-600 mb-4">
            Administra los usuarios del sistema y sus roles
          </p>
          <div className="flex items-center space-x-2 text-stone-400">
            <Users className="w-6 h-6" />
            <span>Funcionalidad próximamente disponible</span>
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold text-earth-700 mb-4">Configuración del Sistema</h2>
          <p className="text-stone-600 mb-4">
            Ajusta la configuración general de la plataforma
          </p>
          <div className="flex items-center space-x-2 text-stone-400">
            <TrendingUp className="w-6 h-6" />
            <span>Funcionalidad próximamente disponible</span>
          </div>
        </div>
      </div>
    </div>
  );
};
