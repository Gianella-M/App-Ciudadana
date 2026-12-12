import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPath } from '../utils/roleDashboard';

/**
 * Redirects /dashboard to the dashboard matching the authenticated user's role.
 * Must be rendered inside a ProtectedRoute.
 */
export const RoleDashboardRedirect: React.FC = () => {
  const { user } = useAuth();
  return <Navigate to={getDashboardPath(user?.role)} replace />;
};
