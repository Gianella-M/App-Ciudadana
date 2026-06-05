import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Home } from '../pages/Home';

/**
 * Redirects authenticated users to their role-specific dashboard.
 * Unauthenticated users see the Home page.
 */
export const HomeRedirect: React.FC = () => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Home />;
  }

  // Redirect to role-specific dashboard
  let redirectPath = '/dashboard';
  if (user?.role === 'SUPER_ADMIN') {
    redirectPath = '/dashboard/admin';
  } else if (user?.role === 'EXPERTO') {
    redirectPath = '/dashboard/expert';
  } else if (user?.role === 'OPERADOR') {
    redirectPath = '/dashboard/operator';
  } else {
    redirectPath = '/dashboard/citizen';
  }

  return <Navigate to={redirectPath} replace />;
};
