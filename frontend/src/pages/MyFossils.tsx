import React, { useEffect, useState } from 'react';
import { fossilService } from '../services/fossilService';
import { FossilRecord } from '../types';
import { Trash2, TrendingUp, Edit2, MessageCircle, Filter } from 'lucide-react';
import { FossilCard } from '../components/FossilCard';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';
import { useNavigate } from 'react-router-dom';

export const MyFossils: React.FC = () => {
  const navigate = useNavigate();
  const [fossils, setFossils] = useState<FossilRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  useEffect(() => {
    loadFossils();
  }, []);

  const loadFossils = async () => {
    try {
      const response = await fossilService.getMyFossils();
      const fossils = Array.isArray(response) ? response : (response as any).data || [];
      setFossils(fossils);
    } catch (err: any) {
      setError('Error al cargar tus fósiles');
      setFossils([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Estás seguro de eliminar este fósil?')) return;
    
    try {
      await fossilService.deleteFossil(id);
      setFossils(fossils.filter((f) => f.id !== id));
    } catch (err: any) {
      setError('Error al eliminar el fósil');
    }
  };

  const filteredFossils = statusFilter === 'ALL' 
    ? fossils 
    : fossils.filter(f => f.status === statusFilter);

  const stats = {
    total: fossils.length,
    pending: fossils.filter(f => f.status === 'PENDIENTE').length,
    approved: fossils.filter(f => f.status === 'APROBADO').length,
    rejected: fossils.filter(f => f.status === 'RECHAZADO').length,
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-12">
          <CardSkeleton />
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="section-title">Mis Fósiles Registrados</h1>
        <p className="text-stone-600">
          Gestiona y consulta todos los fósiles que has registrado
        </p>
      </div>

      {error && (
        <div className="card bg-red-50 border-red-200">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {fossils.length > 0 && (
        <div className="card-plain">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center space-x-6 text-sm">
              <span className="text-stone-600">Total: <strong>{stats.total}</strong></span>
              <span className="text-amber-600">Pendientes: <strong>{stats.pending}</strong></span>
              <span className="text-nature-600">Aprobados: <strong>{stats.approved}</strong></span>
              <span className="text-red-600">Rechazados: <strong>{stats.rejected}</strong></span>
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-stone-400" />
              <select
                className="input-field text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">Todos</option>
                <option value="PENDIENTE">Pendientes</option>
                <option value="APROBADO">Aprobados</option>
                <option value="RECHAZADO">Rechazados</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {fossils.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="Aún no tienes fósiles registrados"
          description="Comienza contribuyendo al proyecto registrando tu primer hallazgo"
          action={{
            label: 'Registrar Primer Fósil',
            onClick: () => window.location.href = '/fossil-form',
          }}
        />
      ) : filteredFossils.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-stone-600">No hay fósiles con el estado seleccionado</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFossils.map((fossil) => (
            <div key={fossil.id} className="relative">
              <FossilCard fossil={fossil} showStatus={true} />
              
              {/* Observaciones de expertos */}
              {fossil.validations && fossil.validations.length > 0 && (
                <div className="mt-3 card-plain p-3 bg-amber-50 border-amber-200">
                  <div className="flex items-start space-x-2">
                    <MessageCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs font-medium text-amber-800 mb-1">
                        Observación de experto
                      </p>
                      <p className="text-xs text-amber-700">
                        {fossil.validations[0].comment || 'Sin comentarios'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Acciones */}
              <div className="mt-4 flex space-x-2">
                {fossil.status === 'PENDIENTE' && (
                  <>
                    <button
                      onClick={() => navigate(`/fossil-form?edit=${fossil.id}`)}
                      className="btn-secondary flex-1 flex items-center justify-center space-x-2 text-sm"
                    >
                      <Edit2 className="w-4 h-4" />
                      <span>Editar</span>
                    </button>
                    <button
                      onClick={() => handleDelete(fossil.id)}
                      className="btn-danger flex-1 flex items-center justify-center space-x-2 text-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Eliminar</span>
                    </button>
                  </>
                )}
                {fossil.status === 'RECHAZADO' && (
                  <button
                    onClick={() => navigate(`/fossil-form?edit=${fossil.id}`)}
                    className="btn-secondary w-full flex items-center justify-center space-x-2 text-sm"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span>Editar y Reenviar</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
