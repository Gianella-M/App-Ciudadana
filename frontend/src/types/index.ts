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

export type FossilType = 'MOLUSCO' | 'VEGETAL' | 'VERTEBRADO' | 'INVERTEBRADO' | 'OTRO' | 'DESCONOCIDO';

export type MaterialType = 'CALIZA' | 'ARCILLA' | 'SILICE' | 'HUESO' | 'MADERA' | 'OTRO';

export type PlaceType = 'EDIFICIO' | 'PARQUE' | 'CALLE' | 'PLAZA' | 'CONSTRUCCION' | 'OTRO';

export type BuildingRelation = 'PROPIETARIO' | 'INQUILINO' | 'VECINO' | 'TRANSEUNTE' | 'OTRO';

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
}

export interface FossilRecord {
  id: string;
  userId: string;
  user?: User;
  title: string;
  description?: string;
  placeType: PlaceType;
  latitude: number;
  longitude: number;
  address: string;
  buildingRelation: BuildingRelation;
  fossilType: FossilType;
  era?: Era;
  internetConsultation: boolean;
  materialType: MaterialType;
  images: FossilImage[];
  comments?: string;
  consent: boolean;
  status: ApprovalStatus;
  validations?: Validation[];
  assignedExpertId?: string;
  assignedExpert?: User;
  publishedAt?: string;
  featured: boolean;
  scientificName?: string;
  publicNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FossilFormData {
  title: string;
  description?: string;
  placeType: PlaceType;
  latitude: number;
  longitude: number;
  address: string;
  buildingRelation: BuildingRelation;
  fossilType: FossilType;
  internetConsultation: boolean;
  materialType: MaterialType;
  images: File[];
  comments?: string;
  consent: boolean;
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
