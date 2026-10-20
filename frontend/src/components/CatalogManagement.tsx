import React, { useState, useEffect } from 'react';
import { Settings, Plus, Edit, Trash2, Power } from 'lucide-react';
import { Modal } from './ui/Modal';
import { adminCatalogService } from '../services/catalogService';
import { FossilTypeModel, MaterialTypeModel, PlaceTypeModel, BuildingRelationModel } from '../types';

type CatalogType = 'fossil' | 'material' | 'place' | 'building';

interface CatalogManagementProps {
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export const CatalogManagement: React.FC<CatalogManagementProps> = ({ onSuccess, onError }) => {
  const [catalogType, setCatalogType] = useState<CatalogType>('fossil');
  const [fossilTypes, setFossilTypes] = useState<FossilTypeModel[]>([]);
  const [materialTypes, setMaterialTypes] = useState<MaterialTypeModel[]>([]);
  const [placeTypes, setPlaceTypes] = useState<PlaceTypeModel[]>([]);
  const [buildingRelations, setBuildingRelations] = useState<BuildingRelationModel[]>([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(false);
  const [catalogModal, setCatalogModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    type: CatalogType;
    data?: FossilTypeModel | MaterialTypeModel | PlaceTypeModel | BuildingRelationModel;
  }>({ isOpen: false, mode: 'create', type: 'fossil' });
  const [catalogForm, setCatalogForm] = useState({ name: '', description: '' });
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    loadCatalogs();
  }, []);

  const loadCatalogs = async () => {
    setLoadingCatalogs(true);
    try {
      const [fossilTypesData, materialTypesData, placeTypesData, buildingRelationsData] = await Promise.all([
        adminCatalogService.getAllFossilTypes(),
        adminCatalogService.getAllMaterialTypes(),
        adminCatalogService.getAllPlaceTypes(),
        adminCatalogService.getAllBuildingRelations(),
      ]);
      setFossilTypes(fossilTypesData);
      setMaterialTypes(materialTypesData);
      setPlaceTypes(placeTypesData);
      setBuildingRelations(buildingRelationsData);
    } catch (error) {
      console.error('Error loading catalogs:', error);
    } finally {
      setLoadingCatalogs(false);
    }
  };

  const handleCreateCatalog = (type: CatalogType) => {
    setCatalogModal({ isOpen: true, mode: 'create', type });
    setCatalogForm({ name: '', description: '' });
    setCatalogError('');
  };

  const handleEditCatalog = (type: CatalogType, data: FossilTypeModel | MaterialTypeModel | PlaceTypeModel | BuildingRelationModel) => {
    setCatalogModal({ isOpen: true, mode: 'edit', type, data });
    setCatalogForm({ name: data.name, description: data.description || '' });
    setCatalogError('');
  };

  const handleSaveCatalog = async () => {
    setCatalogError('');
    
    if (!catalogForm.name.trim()) {
      setCatalogError('El nombre es obligatorio');
      return;
    }

    try {
      if (catalogModal.mode === 'create') {
        if (catalogModal.type === 'fossil') {
          await adminCatalogService.createFossilType(catalogForm);
        } else if (catalogModal.type === 'material') {
          await adminCatalogService.createMaterialType(catalogForm);
        } else if (catalogModal.type === 'place') {
          await adminCatalogService.createPlaceType(catalogForm);
        } else if (catalogModal.type === 'building') {
          await adminCatalogService.createBuildingRelation(catalogForm);
        }
        onSuccess('Tipo creado correctamente');
      } else {
        const { id } = catalogModal.data!;
        if (catalogModal.type === 'fossil') {
          await adminCatalogService.updateFossilType(id, catalogForm);
        } else if (catalogModal.type === 'material') {
          await adminCatalogService.updateMaterialType(id, catalogForm);
        } else if (catalogModal.type === 'place') {
          await adminCatalogService.updatePlaceType(id, catalogForm);
        } else if (catalogModal.type === 'building') {
          await adminCatalogService.updateBuildingRelation(id, catalogForm);
        }
        onSuccess('Tipo actualizado correctamente');
      }
      
      await loadCatalogs();
      setCatalogModal({ isOpen: false, mode: 'create', type: 'fossil' });
    } catch (error: any) {
      setCatalogError(error.response?.data?.message || 'Error al guardar el tipo');
    }
  };

  const handleToggleCatalogActive = async (type: CatalogType, id: string, currentStatus: boolean) => {
    try {
      if (type === 'fossil') {
        await adminCatalogService.updateFossilType(id, { isActive: !currentStatus });
      } else if (type === 'material') {
        await adminCatalogService.updateMaterialType(id, { isActive: !currentStatus });
      } else if (type === 'place') {
        await adminCatalogService.updatePlaceType(id, { isActive: !currentStatus });
      } else if (type === 'building') {
        await adminCatalogService.updateBuildingRelation(id, { isActive: !currentStatus });
      }
      await loadCatalogs();
      onSuccess(!currentStatus ? 'Tipo activado correctamente' : 'Tipo desactivado correctamente');
    } catch (error: any) {
      onError(error.response?.data?.message || 'Error al cambiar el estado');
    }
  };

  const handleDeleteCatalog = async (type: CatalogType, id: string) => {
    if (!confirm('¿Está seguro que desea eliminar este tipo? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      if (type === 'fossil') {
        await adminCatalogService.deleteFossilType(id);
      } else if (type === 'material') {
        await adminCatalogService.deleteMaterialType(id);
      } else if (type === 'place') {
        await adminCatalogService.deletePlaceType(id);
      } else if (type === 'building') {
        await adminCatalogService.deleteBuildingRelation(id);
      }
      await loadCatalogs();
      onSuccess('Tipo eliminado correctamente');
    } catch (error: any) {
      onError(error.response?.data?.message || 'Error al eliminar el tipo');
    }
  };

  const getCatalogData = () => {
    switch (catalogType) {
      case 'fossil': return fossilTypes;
      case 'material': return materialTypes;
      case 'place': return placeTypes;
      case 'building': return buildingRelations;
      default: return [];
    }
  };

  const getCatalogName = () => {
    switch (catalogType) {
      case 'fossil': return 'Tipos de Fósil';
      case 'material': return 'Tipos de Material';
      case 'place': return 'Tipos de Lugar';
      case 'building': return 'Relación con el Edificio';
      default: return '';
    }
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-earth-700 flex items-center gap-2">
          <Settings className="w-5 h-5" />
          Gestión de Catálogos
        </h2>
      </div>

      {/* Catalog Type Tabs */}
      <div className="flex space-x-2 mb-6">
        <button
          onClick={() => setCatalogType('fossil')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            catalogType === 'fossil'
              ? 'bg-earth-600 text-white'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          }`}
        >
          Tipos de Fósil
        </button>
        <button
          onClick={() => setCatalogType('material')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            catalogType === 'material'
              ? 'bg-earth-600 text-white'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          }`}
        >
          Tipos de Material
        </button>
        <button
          onClick={() => setCatalogType('place')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            catalogType === 'place'
              ? 'bg-earth-600 text-white'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          }`}
        >
          Tipos de Lugar
        </button>
        <button
          onClick={() => setCatalogType('building')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            catalogType === 'building'
              ? 'bg-earth-600 text-white'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          }`}
        >
          Relación con Edificio
        </button>
      </div>

      <div className="flex justify-end mb-4">
        <button
          onClick={() => handleCreateCatalog(catalogType)}
          className="flex items-center space-x-2 px-4 py-2 bg-nature-600 text-white rounded-xl hover:bg-nature-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Crear {getCatalogName().toLowerCase()}</span>
        </button>
      </div>

      {loadingCatalogs ? (
        <div className="text-center py-8 text-stone-500">Cargando catálogos...</div>
      ) : getCatalogData().length === 0 ? (
        <div className="text-center py-8 text-stone-500">
          No hay {getCatalogName().toLowerCase()} registrados
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-stone-200">
                <th className="text-left py-3 px-4 font-semibold text-stone-700">Nombre</th>
                <th className="text-left py-3 px-4 font-semibold text-stone-700">Descripción</th>
                <th className="text-left py-3 px-4 font-semibold text-stone-700">Estado</th>
                <th className="text-left py-3 px-4 font-semibold text-stone-700">Creado</th>
                <th className="text-left py-3 px-4 font-semibold text-stone-700">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {getCatalogData().map((item) => (
                <tr key={item.id} className="border-b border-stone-100 hover:bg-stone-50">
                  <td className="py-3 px-4 text-stone-900 font-medium">{item.name}</td>
                  <td className="py-3 px-4 text-stone-600">{item.description || '-'}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${item.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {item.isActive ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-stone-600">
                    {new Date(item.createdAt).toLocaleDateString('es-ES')}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleEditCatalog(catalogType, item)}
                        className="text-sm px-2 py-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50"
                        title="Editar"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleToggleCatalogActive(catalogType, item.id, item.isActive)}
                        className="text-sm px-2 py-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50"
                        title={item.isActive ? 'Desactivar' : 'Activar'}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCatalog(catalogType, item.id)}
                        className="text-sm px-2 py-1 rounded-lg border border-red-300 bg-white hover:bg-red-50 text-red-600"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Catalog Modal */}
      {catalogModal.isOpen && (
        <Modal
          isOpen={catalogModal.isOpen}
          onClose={() => setCatalogModal({ isOpen: false, mode: 'create', type: 'fossil' })}
          title={catalogModal.mode === 'create' ? `Crear ${getCatalogName().toLowerCase()}` : `Editar ${getCatalogName().toLowerCase()}`}
        >
          <div className="space-y-4">
            {catalogError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                {catalogError}
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Nombre *</label>
              <input
                type="text"
                className="input-field"
                value={catalogForm.name}
                onChange={(e) => setCatalogForm({ ...catalogForm, name: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Descripción</label>
              <textarea
                className="input-field"
                rows={3}
                value={catalogForm.description}
                onChange={(e) => setCatalogForm({ ...catalogForm, description: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setCatalogModal({ isOpen: false, mode: 'create', type: 'fossil' })}
                className="px-4 py-2 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveCatalog}
                className="px-4 py-2 rounded-lg bg-earth-600 text-white hover:bg-earth-700 transition-colors"
              >
                {catalogModal.mode === 'create' ? 'Crear' : 'Guardar'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};