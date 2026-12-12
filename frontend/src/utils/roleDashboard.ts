import { UserRole } from '../types';

/**
 * Centralized mapping between a user role and its personal dashboard route.
 * Used by login redirection, the /dashboard alias and the navbar.
 */
export const getDashboardPath = (role?: UserRole | null): string => {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/dashboard/admin';
    case 'EXPERTO':
      return '/dashboard/expert';
    case 'OPERADOR':
      return '/dashboard/operator';
    case 'CIUDADANO':
    default:
      return '/dashboard/citizen';
  }
};
