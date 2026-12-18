// User types
export type UserRole = 'SUPER_ADMIN' | 'EXPERTO' | 'OPERADOR' | 'CIUDADANO';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  birthDate?: string;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  birthDate?: string;
  phone?: string;
  role?: UserRole;
}

// Fossil types
export type ApprovalStatus = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';

// Deprecated: Use FossilTypeModel from catalog instead
export type FossilType = 'MOLUSCO' | 'VEGETAL' | 'VERTEBRADO' | 'INVERTEBRADO' | 'OTRO' | 'DESCONOCIDO';

// Deprecated: Use MaterialTypeModel from catalog instead
export type MaterialType = 'CALIZA' | 'ARCILLA' | 'SILICE' | 'HUESO' | 'MADERA' | 'OTRO';

// Deprecated: Use PlaceTypeModel from catalog instead
export type PlaceType = 'EDIFICIO' | 'PARQUE' | 'CALLE' | 'PLAZA' | 'CONSTRUCCION' | 'OTRO';

// Deprecated: Use BuildingRelationModel from catalog instead
export type BuildingRelation = 'PROPIETARIO' | 'INQUILINO' | 'VECINO' | 'TRANSEUNTE' | 'OTRO';

// Catalog types
export interface CatalogType {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FossilTypeModel extends CatalogType {}
export interface MaterialTypeModel extends CatalogType {}
export interface PlaceTypeModel extends CatalogType {}
export interface BuildingRelationModel extends CatalogType {}

export interface FossilImage {
  id: string;
  imagePath: string;
  order: number;
  isPrimary: boolean;
  fossilId: string;
  createdAt: string;
}

export type Era = 'PRECAMBRICO' | 'PALEOZOICO' | 'MESOZOICO' | 'CENOZOICO';

export interface Validation {
  id: string;
  fossilId: string;
  expertId: string;
  status: ApprovalStatus;
  reason?: string | null;
  comment?: string | null;
  validatedAt: string;
  updatedAt: string;
  /** Expert who performed the validation (included by admin endpoints). */
  expert?: {
    id: string;
    firstName: string;
    lastName: string;
    email?: string;
  };
}

/**
 * Scientific observation written by an expert about a fossil record.
 * Independent of Validation — never represents an approve/reject
 * decision. `isPublic=false` records are only visible to EXPERTO and
 * SUPER_ADMIN. There is no physical delete; unpublishing keeps the row.
 */
export interface ExpertObservation {
  id: string;
  fossilId: string;
  expertId: string;
  content: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  /** Author — public endpoints never include email. */
  expert?: {
    id: string;
    firstName: string;
    lastName: string;
    email?: string;
  };
}

export interface FossilRecord {
  id: string;
  userId: string;
  user?: User;
  title: string;
  description?: string;
  // Deprecated: Use placeTypeModel.name instead
  placeType?: PlaceType;
  latitude: number;
  longitude: number;
  address: string;
  city?: string;
  province?: string;
  contact?: string;
  consultedSite?: string;
  // Deprecated: Use buildingRelationModel.name instead
  buildingRelation?: BuildingRelation;
  // Deprecated: Use fossilTypeModel.name instead
  fossilType?: FossilType;
  era?: Era;
  internetConsultation: boolean;
  // Deprecated: Use materialTypeModel.name instead
  materialType?: MaterialType;
  images: FossilImage[];
  comments?: string;
  consent: boolean;
  status: ApprovalStatus;
  validations?: Validation[];
  /**
   * The Validation record matching the CURRENT rejection, computed by
   * the admin rejected-fossils endpoint. Null/undefined when the fossil
   * has no rejection record.
   */
  rejection?: Validation | null;
  assignedExpertId?: string;
  assignedExpert?: User;
  publishedAt?: string;
  featured: boolean;
  scientificName?: string;
  publicNotes?: string;
  createdAt: string;
  updatedAt: string;
  // Catalog relations - primary source of truth
  fossilTypeId?: string;
  fossilTypeModel?: FossilTypeModel;
  materialTypeId?: string;
  materialTypeModel?: MaterialTypeModel;
  placeTypeId?: string;
  placeTypeModel?: PlaceTypeModel;
  buildingRelationId?: string;
  buildingRelationModel?: BuildingRelationModel;
}

export interface FossilFormData {
  title: string;
  description?: string;
  latitude: number;
  longitude: number;
  address: string;
  internetConsultation: boolean;
  images: File[];
  comments?: string;
  consent: boolean;
  // Catalog IDs - primary source of truth
  fossilTypeId?: string;
  materialTypeId?: string;
  placeTypeId?: string;
  buildingRelationId?: string;
}

// Dashboard types
export interface DashboardStats {
  totalFossils: number;
  pendingFossils: number;
  approvedFossils: number;
  rejectedFossils: number;
  totalUsers: number;
  recentFossils: FossilRecord[];
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
