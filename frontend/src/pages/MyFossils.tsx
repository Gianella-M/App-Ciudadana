import React, { useEffect, useState } from 'react';
import { fossilService } from '../services/fossilService';
import { FossilRecord } from '../types';
import { Trash2, TrendingUp } from 'lucide-react';
import { FossilCard } from '../components/FossilCard';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';

export const MyFossils: React.FC = () => {
  const [fossils, setFossils] = useState<FossilRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      ) : (
        <>
          <p className="text-stone-600 text-sm">
            Total de registros: {fossils.length}
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {fossils.map((fossil) => (
              <div key={fossil.id} className="relative">
                <FossilCard fossil={fossil} showStatus={true} />
                {fossil.status === 'PENDIENTE' && (
                  <div className="mt-4">
                    <button
                      onClick={() => handleDelete(fossil.id)}
                      className="btn-danger w-full flex items-center justify-center space-x-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
