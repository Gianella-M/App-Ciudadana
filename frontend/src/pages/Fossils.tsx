import React, { useEffect, useState } from 'react';
import { fossilService } from '../services/fossilService';
import { catalogService } from '../services/catalogService';
import { FossilRecord, FossilTypeModel, MaterialTypeModel } from '../types';
import { FossilCard } from '../components/FossilCard';
import { SearchBar } from '../components/ui/SearchBar';
import { FilterPanel } from '../components/ui/FilterPanel';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/LoadingSkeleton';
import { Search } from 'lucide-react';

export const Fossils: React.FC = () => {
  const [fossils, setFossils] = useState<FossilRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  
  const [filters, setFilters] = useState({
    fossilType: '',
    status: '',
    materialType: '',
  });

  // Catalog data for filters
  const [fossilTypes, setFossilTypes] = useState<FossilTypeModel[]>([]);
  const [materialTypes, setMaterialTypes] = useState<MaterialTypeModel[]>([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(false);

  useEffect(() => {
    loadFossils();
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

  const loadFossils = async () => {
    try {
      const response = await fossilService.getFossils(1, 100);
      setFossils(response.data || []);
    } catch (err: any) {
      setError('Error al cargar los fósiles');
      setFossils([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredFossils = fossils.filter((fossil) => {
    const fossilTypeName = fossil.fossilTypeModel?.name || fossil.fossilType || '';
    const matchesSearch = 
      fossilTypeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fossil.address.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = !filters.fossilType || fossil.fossilTypeId === filters.fossilType;
    const matchesStatus = !filters.status || fossil.status === filters.status;
    const matchesMaterial = !filters.materialType || fossil.materialTypeId === filters.materialType;

    return matchesSearch && matchesType && matchesStatus && matchesMaterial;
  });

  const fossilTypeOptions = loadingCatalogs
    ? [{ label: 'Cargando...', value: '' }]
    : fossilTypes.map(type => ({ label: type.name, value: type.id }));

  const statusOptions = [
    { label: 'Aprobado', value: 'APROBADO' },
    { label: 'Pendiente', value: 'PENDIENTE' },
    { label: 'Rechazado', value: 'RECHAZADO' },
  ];

  const materialOptions = loadingCatalogs
    ? [{ label: 'Cargando...', value: '' }]
    : materialTypes.map(type => ({ label: type.name, value: type.id }));

  const filterGroups = [
    {
      label: 'Tipo de Fósil',
      options: fossilTypeOptions,
      selected: filters.fossilType,
      onChange: (value: string) => setFilters({ ...filters, fossilType: value }),
    },
    {
      label: 'Estado',
      options: statusOptions,
      selected: filters.status,
      onChange: (value: string) => setFilters({ ...filters, status: value }),
    },
    {
      label: 'Material',
      options: materialOptions,
      selected: filters.materialType,
      onChange: (value: string) => setFilters({ ...filters, materialType: value }),
    },
  ];

  const clearFilters = () => {
    setFilters({ fossilType: '', status: '', materialType: '' });
    setSearchTerm('');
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

  if (error) {
    return (
      <div className="card">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="section-title">Hallazgos de Fósiles</h1>
        <p className="text-stone-600">
          Explora el catálogo completo de fósiles registrados en la plataforma
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <SearchBar
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar por tipo o ubicación..."
          />
        </div>
      </div>

      <FilterPanel
        filters={filterGroups}
        onClear={clearFilters}
        isOpen={filtersOpen}
        onToggle={() => setFiltersOpen(!filtersOpen)}
      />

      {filteredFossils.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No se encontraron fósiles"
          description="Intenta ajustar los filtros de búsqueda o busca con otros términos"
          action={{
            label: 'Limpiar Filtros',
            onClick: clearFilters,
          }}
        />
      ) : (
        <>
          <p className="text-stone-600 text-sm">
            Mostrando {filteredFossils.length} de {fossils.length} fósiles
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFossils.map((fossil) => (
              <FossilCard key={fossil.id} fossil={fossil} showStatus={true} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
