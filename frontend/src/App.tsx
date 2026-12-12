import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { MainLayout } from './layouts/MainLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomeRedirect } from './components/HomeRedirect';
import { RoleDashboardRedirect } from './components/RoleDashboardRedirect';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { FossilForm } from './pages/FossilForm';
import { MapView } from './pages/MapView';
import { MyFossils } from './pages/MyFossils';
import { Fossils } from './pages/Fossils';
import { FossilDetail } from './pages/FossilDetail';
import { Catalog } from './pages/Catalog';
import { Profile } from './pages/Profile';
import { AdminDashboard } from './pages/AdminDashboard';
import { ExpertDashboard } from './pages/ExpertDashboard';
import { ExpertFossilEdit } from './pages/ExpertFossilEdit';
import { OperatorDashboard } from './pages/OperatorDashboard';
import { CitizenDashboard } from './pages/CitizenDashboard';
import { Settings } from './pages/Settings';

// Applies the `.dark` class based on the resolved theme (light / dark /
// system). The preference itself lives in ThemeContext + localStorage.
const RouteThemeSync = () => {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
  }, [resolvedTheme]);

  return null;
};

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
      <Router>
        <RouteThemeSync />
        <div className="min-h-screen flex flex-col bg-fossil-100">
          <Routes>
            <Route path="/" element={<MainLayout fullWidth><HomeRedirect /></MainLayout>} />
            <Route path="/login" element={<MainLayout fullWidth><Login /></MainLayout>} />
            <Route path="/register" element={<MainLayout fullWidth><Register /></MainLayout>} />
            <Route path="/map" element={<MainLayout><MapView /></MainLayout>} />
            <Route path="/catalog" element={<MainLayout><Catalog /></MainLayout>} />
            <Route path="/fossils" element={<MainLayout><Fossils /></MainLayout>} />
            <Route path="/fossils/:id" element={<MainLayout><FossilDetail /></MainLayout>} />
            
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <MainLayout><RoleDashboardRedirect /></MainLayout>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/dashboard/admin"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                  <MainLayout><AdminDashboard /></MainLayout>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/dashboard/expert"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'EXPERTO']}>
                  <MainLayout><ExpertDashboard /></MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/dashboard/expert/fossils/:id/edit"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'EXPERTO']}>
                  <MainLayout><ExpertFossilEdit /></MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/dashboard/operator"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'OPERADOR']}>
                  <MainLayout><OperatorDashboard /></MainLayout>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/dashboard/citizen"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'CIUDADANO']}>
                  <MainLayout><CitizenDashboard /></MainLayout>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/fossil-form"
              element={
                <ProtectedRoute>
                  <MainLayout><FossilForm /></MainLayout>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/my-fossils"
              element={
                <ProtectedRoute>
                  <MainLayout><MyFossils /></MainLayout>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <MainLayout><Profile /></MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <MainLayout><Settings /></MainLayout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
