import React from 'react';
import { Database, Map, BarChart3, Settings, TrendingUp } from 'lucide-react';
import { StatsCard } from '../components/ui/StatsCard';

export const OperatorDashboard: React.FC = () => {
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
          title="Base de Datos"
          value="Activa"
          icon={Database}
          color="nature"
        />
        <StatsCard
          title="Registros"
          value="0"
          icon={BarChart3}
          color="earth"
        />
        <StatsCard
          title="Mapa"
          value="0"
          icon={Map}
          color="amber"
        />
        <StatsCard
          title="Sistema"
          value="OK"
          icon={Settings}
          color="nature"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-bold text-earth-700 mb-4">Gestión de Operaciones</h2>
          <p className="text-stone-600 mb-4">
            Administra las operaciones del sistema y tareas de mantenimiento
          </p>
          <div className="flex items-center space-x-2 text-stone-400">
            <TrendingUp className="w-6 h-6" />
            <span>Funcionalidad próximamente disponible</span>
          </div>
        </div>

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
      </div>
    </div>
  );
};
