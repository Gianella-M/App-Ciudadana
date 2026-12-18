import axios from 'axios';
import { FossilTypeModel, MaterialTypeModel, PlaceTypeModel, BuildingRelationModel } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Public catalog services - for form dropdowns
export const catalogService = {
  // Fossil Types
  getActiveFossilTypes: async (): Promise<FossilTypeModel[]> => {
    const response = await axios.get(`${API_URL}/catalog/fossil-types/active`);
    return response.data.data;
  },

  // Material Types
  getActiveMaterialTypes: async (): Promise<MaterialTypeModel[]> => {
    const response = await axios.get(`${API_URL}/catalog/material-types/active`);
    return response.data.data;
  },

  // Place Types
  getActivePlaceTypes: async (): Promise<PlaceTypeModel[]> => {
    const response = await axios.get(`${API_URL}/catalog/place-types/active`);
    return response.data.data;
  },

  // Building Relations
  getActiveBuildingRelations: async (): Promise<BuildingRelationModel[]> => {
    const response = await axios.get(`${API_URL}/catalog/building-relations/active`);
    return response.data.data;
  },
};

// Admin catalog services - for catalog management
export const adminCatalogService = {
  // Fossil Types
  getAllFossilTypes: async (): Promise<FossilTypeModel[]> => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_URL}/catalog/fossil-types`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  getFossilTypeById: async (id: string): Promise<FossilTypeModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_URL}/catalog/fossil-types/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  createFossilType: async (data: { name: string; description?: string }): Promise<FossilTypeModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${API_URL}/catalog/fossil-types`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  updateFossilType: async (id: string, data: { name?: string; description?: string; isActive?: boolean }): Promise<FossilTypeModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.put(`${API_URL}/catalog/fossil-types/${id}`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  deleteFossilType: async (id: string): Promise<void> => {
    const token = localStorage.getItem('token');
    await axios.delete(`${API_URL}/catalog/fossil-types/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  // Material Types
  getAllMaterialTypes: async (): Promise<MaterialTypeModel[]> => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_URL}/catalog/material-types`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  getMaterialTypeById: async (id: string): Promise<MaterialTypeModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_URL}/catalog/material-types/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  createMaterialType: async (data: { name: string; description?: string }): Promise<MaterialTypeModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${API_URL}/catalog/material-types`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  updateMaterialType: async (id: string, data: { name?: string; description?: string; isActive?: boolean }): Promise<MaterialTypeModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.put(`${API_URL}/catalog/material-types/${id}`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  deleteMaterialType: async (id: string): Promise<void> => {
    const token = localStorage.getItem('token');
    await axios.delete(`${API_URL}/catalog/material-types/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  // Place Types
  getAllPlaceTypes: async (): Promise<PlaceTypeModel[]> => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_URL}/catalog/place-types`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  getPlaceTypeById: async (id: string): Promise<PlaceTypeModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_URL}/catalog/place-types/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  createPlaceType: async (data: { name: string; description?: string }): Promise<PlaceTypeModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${API_URL}/catalog/place-types`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  updatePlaceType: async (id: string, data: { name?: string; description?: string; isActive?: boolean }): Promise<PlaceTypeModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.put(`${API_URL}/catalog/place-types/${id}`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  deletePlaceType: async (id: string): Promise<void> => {
    const token = localStorage.getItem('token');
    await axios.delete(`${API_URL}/catalog/place-types/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  // Building Relations
  getAllBuildingRelations: async (): Promise<BuildingRelationModel[]> => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_URL}/catalog/building-relations`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  getBuildingRelationById: async (id: string): Promise<BuildingRelationModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_URL}/catalog/building-relations/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  createBuildingRelation: async (data: { name: string; description?: string }): Promise<BuildingRelationModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${API_URL}/catalog/building-relations`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  updateBuildingRelation: async (id: string, data: { name?: string; description?: string; isActive?: boolean }): Promise<BuildingRelationModel> => {
    const token = localStorage.getItem('token');
    const response = await axios.put(`${API_URL}/catalog/building-relations/${id}`, data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.data;
  },

  deleteBuildingRelation: async (id: string): Promise<void> => {
    const token = localStorage.getItem('token');
    await axios.delete(`${API_URL}/catalog/building-relations/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },
};