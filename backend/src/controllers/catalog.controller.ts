import { Response, Request } from 'express';
import * as catalogService from '../services/catalog.service';

// Fossil Type Controllers
export const getActiveFossilTypes = async (req: Request, res: Response) => {
  try {
    const fossilTypes = await catalogService.getActiveFossilTypes();
    res.json({ success: true, data: fossilTypes });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllFossilTypes = async (req: Request, res: Response) => {
  try {
    const fossilTypes = await catalogService.getAllFossilTypes();
    res.json({ success: true, data: fossilTypes });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFossilTypeById = async (req: Request, res: Response) => {
  try {
    const fossilType = await catalogService.getFossilTypeById(req.params.id);
    res.json({ success: true, data: fossilType });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message });
  }
};

export const createFossilType = async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'El nombre es obligatorio' });
    }

    const fossilType = await catalogService.createFossilType({ name: name.trim(), description });
    res.status(201).json({ success: true, data: fossilType });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateFossilType = async (req: Request, res: Response) => {
  try {
    const { name, description, isActive } = req.body;
    const data: any = {};
    
    if (name !== undefined) {
      if (name.trim() === '') {
        return res.status(400).json({ success: false, message: 'El nombre no puede estar vacío' });
      }
      data.name = name.trim();
    }
    
    if (description !== undefined) data.description = description;
    if (isActive !== undefined) data.isActive = isActive;

    const fossilType = await catalogService.updateFossilType(req.params.id, data);
    res.json({ success: true, data: fossilType });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteFossilType = async (req: Request, res: Response) => {
  try {
    await catalogService.deleteFossilType(req.params.id);
    res.json({ success: true, message: 'Tipo de fósil eliminado correctamente' });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Material Type Controllers
export const getActiveMaterialTypes = async (req: Request, res: Response) => {
  try {
    const materialTypes = await catalogService.getActiveMaterialTypes();
    res.json({ success: true, data: materialTypes });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllMaterialTypes = async (req: Request, res: Response) => {
  try {
    const materialTypes = await catalogService.getAllMaterialTypes();
    res.json({ success: true, data: materialTypes });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMaterialTypeById = async (req: Request, res: Response) => {
  try {
    const materialType = await catalogService.getMaterialTypeById(req.params.id);
    res.json({ success: true, data: materialType });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message });
  }
};

export const createMaterialType = async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'El nombre es obligatorio' });
    }

    const materialType = await catalogService.createMaterialType({ name: name.trim(), description });
    res.status(201).json({ success: true, data: materialType });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateMaterialType = async (req: Request, res: Response) => {
  try {
    const { name, description, isActive } = req.body;
    const data: any = {};
    
    if (name !== undefined) {
      if (name.trim() === '') {
        return res.status(400).json({ success: false, message: 'El nombre no puede estar vacío' });
      }
      data.name = name.trim();
    }
    
    if (description !== undefined) data.description = description;
    if (isActive !== undefined) data.isActive = isActive;

    const materialType = await catalogService.updateMaterialType(req.params.id, data);
    res.json({ success: true, data: materialType });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteMaterialType = async (req: Request, res: Response) => {
  try {
    await catalogService.deleteMaterialType(req.params.id);
    res.json({ success: true, message: 'Tipo de material eliminado correctamente' });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Place Type Controllers
export const getActivePlaceTypes = async (req: Request, res: Response) => {
  try {
    const placeTypes = await catalogService.getActivePlaceTypes();
    res.json({ success: true, data: placeTypes });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllPlaceTypes = async (req: Request, res: Response) => {
  try {
    const placeTypes = await catalogService.getAllPlaceTypes();
    res.json({ success: true, data: placeTypes });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPlaceTypeById = async (req: Request, res: Response) => {
  try {
    const placeType = await catalogService.getPlaceTypeById(req.params.id);
    res.json({ success: true, data: placeType });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message });
  }
};

export const createPlaceType = async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'El nombre es obligatorio' });
    }

    const placeType = await catalogService.createPlaceType({ name: name.trim(), description });
    res.status(201).json({ success: true, data: placeType });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updatePlaceType = async (req: Request, res: Response) => {
  try {
    const { name, description, isActive } = req.body;
    const data: any = {};
    
    if (name !== undefined) {
      if (name.trim() === '') {
        return res.status(400).json({ success: false, message: 'El nombre no puede estar vacío' });
      }
      data.name = name.trim();
    }
    
    if (description !== undefined) data.description = description;
    if (isActive !== undefined) data.isActive = isActive;

    const placeType = await catalogService.updatePlaceType(req.params.id, data);
    res.json({ success: true, data: placeType });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deletePlaceType = async (req: Request, res: Response) => {
  try {
    await catalogService.deletePlaceType(req.params.id);
    res.json({ success: true, message: 'Tipo de lugar eliminado correctamente' });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Building Relation Controllers
export const getActiveBuildingRelations = async (req: Request, res: Response) => {
  try {
    const buildingRelations = await catalogService.getActiveBuildingRelations();
    res.json({ success: true, data: buildingRelations });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllBuildingRelations = async (req: Request, res: Response) => {
  try {
    const buildingRelations = await catalogService.getAllBuildingRelations();
    res.json({ success: true, data: buildingRelations });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getBuildingRelationById = async (req: Request, res: Response) => {
  try {
    const buildingRelation = await catalogService.getBuildingRelationById(req.params.id);
    res.json({ success: true, data: buildingRelation });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message });
  }
};

export const createBuildingRelation = async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'El nombre es obligatorio' });
    }

    const buildingRelation = await catalogService.createBuildingRelation({ name: name.trim(), description });
    res.status(201).json({ success: true, data: buildingRelation });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateBuildingRelation = async (req: Request, res: Response) => {
  try {
    const { name, description, isActive } = req.body;
    const data: any = {};

    if (name !== undefined) {
      if (name.trim() === '') {
        return res.status(400).json({ success: false, message: 'El nombre no puede estar vacío' });
      }
      data.name = name.trim();
    }

    if (description !== undefined) data.description = description;
    if (isActive !== undefined) data.isActive = isActive;

    const buildingRelation = await catalogService.updateBuildingRelation(req.params.id, data);
    res.json({ success: true, data: buildingRelation });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteBuildingRelation = async (req: Request, res: Response) => {
  try {
    await catalogService.deleteBuildingRelation(req.params.id);
    res.json({ success: true, message: 'Relación con el edificio eliminada correctamente' });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};