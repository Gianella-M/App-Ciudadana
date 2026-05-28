import { useAuth as useAuthContext } from '../context/AuthContext';
import { UserRole } from '../types';

export const useAuth = () => {
  const auth = useAuthContext();

  const hasRole = (roles: UserRole[]): boolean => {
    return auth.user ? roles.includes(auth.user.role) : false;
  };

  const isSuperAdmin = (): boolean => hasRole(['SUPER_ADMIN']);
  const isExpert = (): boolean => hasRole(['SUPER_ADMIN', 'EXPERTO']);
  const isOperator = (): boolean => hasRole(['SUPER_ADMIN', 'OPERADOR']);
  const isCitizen = (): boolean => hasRole(['SUPER_ADMIN', 'EXPERTO', 'OPERADOR', 'CIUDADANO']);

  return {
    ...auth,
    hasRole,
    isSuperAdmin,
    isExpert,
    isOperator,
    isCitizen,
  };
};
