// User types
export type UserRole = 'SUPER_ADMIN' | 'EXPERTO' | 'OPERADOR' | 'CIUDADANO';

export interface User {
  id: string;
  email: string;
  name: string;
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
  name: string;
  role?: UserRole;
}

// Fossil types
export type ApprovalStatus = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';

export type FossilType = 'MOLUSCO' | 'VEGETAL' | 'VERTEBRADO' | 'INVERTEBRADO' | 'OTRO' | 'DESCONOCIDO';

export type MaterialType = 'CALIZA' | 'ARCILLA' | 'SILICE' | 'HUESO' | 'MADERA' | 'OTRO';

export type PlaceType = 'EDIFICIO' | 'PARQUE' | 'CALLE' | 'PLAZA' | 'CONSTRUCCION' | 'OTRO';

export type AgeRange = "AGE_18_25" | "AGE_26_35" | "AGE_36_45" | "AGE_46_55" | "AGE_56_65" | "AGE_65_PLUS";

export type Era = 'PRECAMBRICO' | 'PALEOZOICO' | 'MESOZOICO' | 'CENOZOICO';

export interface Validation {
  id: string;
  fossilId: string;
  expertId: string;
  status: ApprovalStatus;
  comment?: string | null;
  validatedAt: string;
}

export interface FossilRecord {
  id: string;
  userId: string;
  user?: User;
  name: string;
  contact?: string;
  ageRange: AgeRange;
  placeType: PlaceType;
  latitude: number;
  longitude: number;
  address: string;
  buildingRelation: string;
  fossilType: FossilType;
  era?: Era;
  internetConsultation: boolean;
  materialType: MaterialType;
  imagePath: string;
  comments?: string;
  consent: boolean;
  status: ApprovalStatus;
  validations?: Validation[];
  createdAt: string;
  updatedAt: string;
}

export interface FossilFormData {
  name: string;
  contact?: string;
  ageRange: AgeRange;
  placeType: PlaceType;
  latitude: number;
  longitude: number;
  address: string;
  buildingRelation: string;
  fossilType: FossilType;
  internetConsultation: boolean;
  materialType: MaterialType;
  image: File;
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
