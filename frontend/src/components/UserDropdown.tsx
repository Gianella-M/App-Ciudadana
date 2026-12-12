import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, ChevronDown, LogOut, Settings, FileText, MapPin } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const UserDropdown: React.FC = () => {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-3 px-4 py-2 rounded-xl hover:bg-stone-100 transition-colors"
      >
        <div className="w-8 h-8 bg-earth-600 rounded-full flex items-center justify-center">
          <User className="w-5 h-5 text-white" />
        </div>
        <div className="hidden md:block text-left">
          <p className="text-sm font-medium text-stone-900">{user.firstName} {user.lastName}</p>
          <p className="text-xs text-stone-500">{user.role}</p>
        </div>
        <ChevronDown className={`w-4 h-4 text-stone-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-large border border-stone-100 py-2 z-50">
          <div className="px-4 py-3 border-b border-stone-100">
            <p className="text-sm font-semibold text-stone-900">{user.firstName} {user.lastName}</p>
            <p className="text-xs text-stone-500">{user.email}</p>
            <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium bg-earth-100 text-earth-700 rounded-full">
              {user.role}
            </span>
          </div>
          
          <div className="py-2">
            <Link
              to="/profile"
              className="flex items-center px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 transition-colors"
              onClick={() => setIsOpen(false)}
            >
              <User className="w-4 h-4 mr-3 text-stone-400" />
              Mi Perfil
            </Link>
            <Link
              to="/my-fossils"
              className="flex items-center px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 transition-colors"
              onClick={() => setIsOpen(false)}
            >
              <FileText className="w-4 h-4 mr-3 text-stone-400" />
              Mis Hallazgos
            </Link>
            <Link
              to="/map"
              className="flex items-center px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 transition-colors"
              onClick={() => setIsOpen(false)}
            >
              <MapPin className="w-4 h-4 mr-3 text-stone-400" />
              Mapa
            </Link>
          </div>

          <div className="border-t border-stone-100 py-2">
            <Link
              to="/settings"
              className="flex items-center px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 transition-colors"
              onClick={() => setIsOpen(false)}
            >
              <Settings className="w-4 h-4 mr-3 text-stone-400" />
              Configuración
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-4 h-4 mr-3" />
              Cerrar Sesión
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
