import prisma from '../config/database';

// Fossil Type Catalog
export const getActiveFossilTypes = async () => {
  return await prisma.fossilTypeModel.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });
};

export const getAllFossilTypes = async () => {
  return await prisma.fossilTypeModel.findMany({
    orderBy: { name: 'asc' },
  });
};

export const getFossilTypeById = async (id: string) => {
  const fossilType = await prisma.fossilTypeModel.findUnique({
    where: { id },
  });

  if (!fossilType) {
    throw new Error('Tipo de fósil no encontrado');
  }

  return fossilType;
};

export const createFossilType = async (data: { name: string; description?: string }) => {
  // Check for duplicate name
  const existing = await prisma.fossilTypeModel.findUnique({
    where: { name: data.name },
  });

  if (existing) {
    throw new Error('Ya existe un tipo de fósil con ese nombre');
  }

  return await prisma.fossilTypeModel.create({
    data,
  });
};

export const updateFossilType = async (id: string, data: { name?: string; description?: string; isActive?: boolean }) => {
  const fossilType = await prisma.fossilTypeModel.findUnique({
    where: { id },
  });

  if (!fossilType) {
    throw new Error('Tipo de fósil no encontrado');
  }

  // Check for duplicate name if name is being changed
  if (data.name && data.name !== fossilType.name) {
    const existing = await prisma.fossilTypeModel.findUnique({
      where: { name: data.name },
    });

    if (existing) {
      throw new Error('Ya existe un tipo de fósil con ese nombre');
    }
  }

  return await prisma.fossilTypeModel.update({
    where: { id },
    data,
  });
};

export const deleteFossilType = async (id: string) => {
  const fossilType = await prisma.fossilTypeModel.findUnique({
    where: { id },
    include: {
      fossilRecords: true,
    },
  });

  if (!fossilType) {
    throw new Error('Tipo de fósil no encontrado');
  }

  // Check if it's being used by any fossil records
  if (fossilType.fossilRecords.length > 0) {
    throw new Error('No se puede eliminar este tipo de fósil porque está siendo utilizado por registros existentes. Desactívelo en su lugar.');
  }

  await prisma.fossilTypeModel.delete({
    where: { id },
  });
};

// Material Type Catalog
export const getActiveMaterialTypes = async () => {
  return await prisma.materialTypeModel.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });
};

export const getAllMaterialTypes = async () => {
  return await prisma.materialTypeModel.findMany({
    orderBy: { name: 'asc' },
  });
};

export const getMaterialTypeById = async (id: string) => {
  const materialType = await prisma.materialTypeModel.findUnique({
    where: { id },
  });

  if (!materialType) {
    throw new Error('Tipo de material no encontrado');
  }

  return materialType;
};

export const createMaterialType = async (data: { name: string; description?: string }) => {
  const existing = await prisma.materialTypeModel.findUnique({
    where: { name: data.name },
  });

  if (existing) {
    throw new Error('Ya existe un tipo de material con ese nombre');
  }

  return await prisma.materialTypeModel.create({
    data,
  });
};

export const updateMaterialType = async (id: string, data: { name?: string; description?: string; isActive?: boolean }) => {
  const materialType = await prisma.materialTypeModel.findUnique({
    where: { id },
  });

  if (!materialType) {
    throw new Error('Tipo de material no encontrado');
  }

  if (data.name && data.name !== materialType.name) {
    const existing = await prisma.materialTypeModel.findUnique({
      where: { name: data.name },
    });

    if (existing) {
      throw new Error('Ya existe un tipo de material con ese nombre');
    }
  }

  return await prisma.materialTypeModel.update({
    where: { id },
    data,
  });
};

export const deleteMaterialType = async (id: string) => {
  const materialType = await prisma.materialTypeModel.findUnique({
    where: { id },
    include: {
      fossilRecords: true,
    },
  });

  if (!materialType) {
    throw new Error('Tipo de material no encontrado');
  }

  if (materialType.fossilRecords.length > 0) {
    throw new Error('No se puede eliminar este tipo de material porque está siendo utilizado por registros existentes. Desactívelo en su lugar.');
  }

  await prisma.materialTypeModel.delete({
    where: { id },
  });
};

// Place Type Catalog
export const getActivePlaceTypes = async () => {
  return await prisma.placeTypeModel.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });
};

export const getAllPlaceTypes = async () => {
  return await prisma.placeTypeModel.findMany({
    orderBy: { name: 'asc' },
  });
};

export const getPlaceTypeById = async (id: string) => {
  const placeType = await prisma.placeTypeModel.findUnique({
    where: { id },
  });

  if (!placeType) {
    throw new Error('Tipo de lugar no encontrado');
  }

  return placeType;
};

export const createPlaceType = async (data: { name: string; description?: string }) => {
  const existing = await prisma.placeTypeModel.findUnique({
    where: { name: data.name },
  });

  if (existing) {
    throw new Error('Ya existe un tipo de lugar con ese nombre');
  }

  return await prisma.placeTypeModel.create({
    data,
  });
};

export const updatePlaceType = async (id: string, data: { name?: string; description?: string; isActive?: boolean }) => {
  const placeType = await prisma.placeTypeModel.findUnique({
    where: { id },
  });

  if (!placeType) {
    throw new Error('Tipo de lugar no encontrado');
  }

  if (data.name && data.name !== placeType.name) {
    const existing = await prisma.placeTypeModel.findUnique({
      where: { name: data.name },
    });

    if (existing) {
      throw new Error('Ya existe un tipo de lugar con ese nombre');
    }
  }

  return await prisma.placeTypeModel.update({
    where: { id },
    data,
  });
};

export const deletePlaceType = async (id: string) => {
  const placeType = await prisma.placeTypeModel.findUnique({
    where: { id },
    include: {
      fossilRecords: true,
    },
  });

  if (!placeType) {
    throw new Error('Tipo de lugar no encontrado');
  }

  if (placeType.fossilRecords.length > 0) {
    throw new Error('No se puede eliminar este tipo de lugar porque está siendo utilizado por registros existentes. Desactívelo en su lugar.');
  }

  await prisma.placeTypeModel.delete({
    where: { id },
  });
};

// Building Relation Catalog
export const getActiveBuildingRelations = async () => {
  return await prisma.buildingRelationModel.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });
};

export const getAllBuildingRelations = async () => {
  return await prisma.buildingRelationModel.findMany({
    orderBy: { name: 'asc' },
  });
};

export const getBuildingRelationById = async (id: string) => {
  const buildingRelation = await prisma.buildingRelationModel.findUnique({
    where: { id },
  });

  if (!buildingRelation) {
    throw new Error('Relación con el edificio no encontrada');
  }

  return buildingRelation;
};

export const createBuildingRelation = async (data: { name: string; description?: string }) => {
  const existing = await prisma.buildingRelationModel.findUnique({
    where: { name: data.name },
  });

  if (existing) {
    throw new Error('Ya existe una relación con el edificio con ese nombre');
  }

  return await prisma.buildingRelationModel.create({
    data,
  });
};

export const updateBuildingRelation = async (id: string, data: { name?: string; description?: string; isActive?: boolean }) => {
  const buildingRelation = await prisma.buildingRelationModel.findUnique({
    where: { id },
  });

  if (!buildingRelation) {
    throw new Error('Relación con el edificio no encontrada');
  }

  if (data.name && data.name !== buildingRelation.name) {
    const existing = await prisma.buildingRelationModel.findUnique({
      where: { name: data.name },
    });

    if (existing) {
      throw new Error('Ya existe una relación con el edificio con ese nombre');
    }
  }

  return await prisma.buildingRelationModel.update({
    where: { id },
    data,
  });
};

export const deleteBuildingRelation = async (id: string) => {
  const buildingRelation = await prisma.buildingRelationModel.findUnique({
    where: { id },
    include: {
      fossilRecords: true,
    },
  });

  if (!buildingRelation) {
    throw new Error('Relación con el edificio no encontrada');
  }

  if (buildingRelation.fossilRecords.length > 0) {
    throw new Error('No se puede eliminar esta relación con el edificio porque está siendo utilizada por registros existentes. Desactívela en su lugar.');
  }

  await prisma.buildingRelationModel.delete({
    where: { id },
  });
};