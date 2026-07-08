import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Home, LayoutDashboard, Plus, Menu, X, Map, BookOpen } from 'lucide-react';
import { UserDropdown } from './UserDropdown';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="bg-earth-700 text-white shadow-large sticky top-0 z-40">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-8">
            <div className="text-xl font-bold flex items-center space-x-2 select-none">
              <img 
                src="/logo-fondo-blanco.webp" 
                alt="Fósiles Urbanos" 
                className="h-14 w-14 rounded-full object-cover"
              />
              <span>Fósiles Urbanos</span>
            </div>
            
            <div className="hidden lg:flex items-center space-x-1">
              <NavLink to="/" icon={<Home className="w-4 h-4" />}>
                Inicio
              </NavLink>
              <NavLink to="/catalog" icon={<BookOpen className="w-4 h-4" />}>
                Catálogo
              </NavLink>
              
              {isAuthenticated && (
                <>
                  <NavLink to="/map" icon={<Map className="w-4 h-4" />}>
                    Mapa
                  </NavLink>
                  <NavLink to={
                    user?.role === 'CIUDADANO' ? '/my-fossils' :
                    user?.role === 'EXPERTO' ? '/dashboard/expert' :
                    user?.role === 'SUPER_ADMIN' ? '/dashboard/admin' :
                    user?.role === 'OPERADOR' ? '/dashboard/operator' :
                    '/dashboard'
                  } icon={<LayoutDashboard className="w-4 h-4" />}>
                    {user?.role === 'CIUDADANO' ? 'Mis Hallazgos' : 'Dashboard'}
                  </NavLink>
                  <NavLink to="/fossil-form" icon={<Plus className="w-4 h-4" />}>
                    Nuevo Hallazgo
                  </NavLink>
                  {user?.role === 'SUPER_ADMIN' && (
                    <NavLink to="/dashboard/admin">
                      Admin
                    </NavLink>
                  )}
                  {(user?.role === 'EXPERTO' || user?.role === 'SUPER_ADMIN') && (
                    <NavLink to="/dashboard/expert">
                      Validación
                    </NavLink>
                  )}
                  {(user?.role === 'OPERADOR' || user?.role === 'SUPER_ADMIN') && (
                    <NavLink to="/dashboard/operator">
                      Operaciones
                    </NavLink>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <UserDropdown />
            ) : (
              <div className="hidden md:flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl hover:bg-earth-600 transition-colors font-medium"
                >
                  Iniciar Sesión
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 bg-nature-600 hover:bg-nature-700 rounded-xl transition-colors font-medium"
                >
                  Registrarse
                </Link>
              </div>
            )}
            
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl hover:bg-earth-600 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-earth-600">
            <div className="flex flex-col space-y-2">
              <MobileNavLink to="/" onClick={() => setMobileMenuOpen(false)}>
                Inicio
              </MobileNavLink>
              <MobileNavLink to="/catalog" onClick={() => setMobileMenuOpen(false)}>
                Catálogo
              </MobileNavLink>
              
              {isAuthenticated ? (
                <>
                  <MobileNavLink to="/map" onClick={() => setMobileMenuOpen(false)}>
                    Mapa
                  </MobileNavLink>
                  <MobileNavLink to={
                    user?.role === 'CIUDADANO' ? '/my-fossils' :
                    user?.role === 'EXPERTO' ? '/dashboard/expert' :
                    user?.role === 'SUPER_ADMIN' ? '/dashboard/admin' :
                    user?.role === 'OPERADOR' ? '/dashboard/operator' :
                    '/dashboard'
                  } onClick={() => setMobileMenuOpen(false)}>
                    {user?.role === 'CIUDADANO' ? 'Mis Hallazgos' : 'Dashboard'}
                  </MobileNavLink>
                  <MobileNavLink to="/fossil-form" onClick={() => setMobileMenuOpen(false)}>
                    Nuevo Hallazgo
                  </MobileNavLink>
                  {user?.role === 'SUPER_ADMIN' && (
                    <MobileNavLink to="/dashboard/admin" onClick={() => setMobileMenuOpen(false)}>
                      Admin
                    </MobileNavLink>
                  )}
                  {(user?.role === 'EXPERTO' || user?.role === 'SUPER_ADMIN') && (
                    <MobileNavLink to="/dashboard/expert" onClick={() => setMobileMenuOpen(false)}>
                      Validación
                    </MobileNavLink>
                  )}
                  {(user?.role === 'OPERADOR' || user?.role === 'SUPER_ADMIN') && (
                    <MobileNavLink to="/dashboard/operator" onClick={() => setMobileMenuOpen(false)}>
                      Operaciones
                    </MobileNavLink>
                  )}
                </>
              ) : (
                <>
                  <MobileNavLink to="/login" onClick={() => setMobileMenuOpen(false)}>
                    Iniciar Sesión
                  </MobileNavLink>
                  <MobileNavLink to="/register" onClick={() => setMobileMenuOpen(false)}>
                    Registrarse
                  </MobileNavLink>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

interface NavLinkProps {
  to: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}

const NavLink: React.FC<NavLinkProps> = ({ to, children, icon }) => {
  const navigate = useNavigate();
  
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(to);
  };

  return (
    <Link
      to={to}
      className="flex items-center space-x-2 px-4 py-2 rounded-xl hover:bg-earth-600 transition-colors font-medium"
      onClick={handleClick}
    >
      {icon}
      <span>{children}</span>
    </Link>
  );
};

interface MobileNavLinkProps {
  to: string;
  children: React.ReactNode;
  onClick: () => void;
}

const MobileNavLink: React.FC<MobileNavLinkProps> = ({ to, children, onClick }) => {
  const navigate = useNavigate();
  
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(to);
    onClick();
  };

  return (
    <Link
      to={to}
      onClick={handleClick}
      className="px-4 py-3 rounded-xl hover:bg-earth-600 transition-colors font-medium"
    >
      {children}
    </Link>
  );
};
