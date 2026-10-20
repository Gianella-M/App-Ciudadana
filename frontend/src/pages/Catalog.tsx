import React, { useEffect, useState } from 'react';
import { fossilService } from '../services/fossilService';
import { catalogService } from '../services/catalogService';
import { FossilRecord, FossilTypeModel, MaterialTypeModel } from '../types';
import { FossilCard } from '../components/FossilCard';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';
import { Search, BookOpen } from 'lucide-react';

export const Catalog: React.FC = () => {
  const [fossils, setFossils] = useState<FossilRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [fossilTypeFilter, setFossilTypeFilter] = useState<string>('ALL');
  const [materialTypeFilter, setMaterialTypeFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<string>('newest');

  // Catalog data for filters
  const [fossilTypes, setFossilTypes] = useState<FossilTypeModel[]>([]);
  const [materialTypes, setMaterialTypes] = useState<MaterialTypeModel[]>([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(false);

  useEffect(() => {
    loadApprovedFossils();
    loadCatalogData();
  }, []);

  const loadCatalogData = async () => {
    setLoadingCatalogs(true);
    try {
      const [fossilTypesData, materialTypesData] = await Promise.all([
        catalogService.getActiveFossilTypes(),
        catalogService.getActiveMaterialTypes(),
      ]);
      setFossilTypes(fossilTypesData);
      setMaterialTypes(materialTypesData);
    } catch (error) {
      console.error('Error loading catalog data:', error);
    } finally {
      setLoadingCatalogs(false);
    }
  };

  const loadApprovedFossils = async () => {
    setLoading(true);
    try {
      const data = await fossilService.getApprovedFossils();
      setFossils(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error loading approved fossils:', error);
      setFossils([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredAndSortedFossils = fossils
    .filter((fossil) => {
      const matchesSearch =
        (fossil.title?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
        (fossil.description?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
        (fossil.address?.toLowerCase().includes(searchTerm.toLowerCase()) || false);
      
      const matchesType = fossilTypeFilter === 'ALL' || fossil.fossilTypeId === fossilTypeFilter;
      const matchesMaterial = materialTypeFilter === 'ALL' || fossil.materialTypeId === materialTypeFilter;

      return matchesSearch && matchesType && matchesMaterial;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      } else {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
    });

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
        <h1 className="section-title">Catálogo de Fósiles</h1>
        <p className="text-stone-600">
          Explora los hallazgos de fósiles validados y aprobados por expertos
        </p>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search */}
          <div className="lg:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
            <input
              type="text"
              placeholder="Buscar por nombre, descripción o ubicación..."
              className="input-field pl-10 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Fossil Type Filter */}
          {loadingCatalogs ? (
            <div className="input-field w-full text-stone-500">Cargando tipos...</div>
          ) : (
            <select
              className="input-field w-full"
              value={fossilTypeFilter}
              onChange={(e) => setFossilTypeFilter(e.target.value)}
            >
              <option value="ALL">Todos los tipos</option>
              {fossilTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          )}

          {/* Material Type Filter */}
          {loadingCatalogs ? (
            <div className="input-field w-full text-stone-500">Cargando materiales...</div>
          ) : (
            <select
              className="input-field w-full"
              value={materialTypeFilter}
              onChange={(e) => setMaterialTypeFilter(e.target.value)}
            >
              <option value="ALL">Todos los materiales</option>
              {materialTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Sort */}
        <div className="mt-4 flex items-center gap-4">
          <span className="text-sm text-stone-600">Ordenar por:</span>
          <div className="flex gap-2">
            <button
              onClick={() => setSortBy('newest')}
              className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                sortBy === 'newest'
                  ? 'bg-earth-600 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              Más recientes
            </button>
            <button
              onClick={() => setSortBy('oldest')}
              className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                sortBy === 'oldest'
                  ? 'bg-earth-600 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              Más antiguos
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {filteredAndSortedFossils.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No existen fósiles publicados todavía"
          description="Aún no hay fósiles aprobados en el catálogo. Vuelve más tarde para ver nuevos hallazgos."
        />
      ) : (
        <>
          <p className="text-stone-600 text-sm">
            Mostrando {filteredAndSortedFossils.length} fósil{filteredAndSortedFossils.length !== 1 ? 'es' : ''}
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAndSortedFossils.map((fossil) => (
              <FossilCard key={fossil.id} fossil={fossil} showStatus={false} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
