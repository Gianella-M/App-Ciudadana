import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Mail,
  Shield,
  Calendar,
  Lock,
  LogOut,
  Sun,
  Moon,
  Monitor,
  Bell,
  FileText,
  Info,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme, ThemePreference } from '../context/ThemeContext';
import { authService } from '../services/authService';
import { UserRole } from '../types';
import pkg from '../../package.json';

type SectionId = 'cuenta' | 'preferencias' | 'notificaciones' | 'privacidad' | 'acerca';

const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Administrador',
  EXPERTO: 'Experto',
  OPERADOR: 'Operador',
  CIUDADANO: 'Ciudadano',
};

const SECTIONS: { id: SectionId; label: string; icon: React.ReactNode }[] = [
  { id: 'cuenta', label: 'Cuenta y seguridad', icon: <Shield className="w-4 h-4" /> },
  { id: 'preferencias', label: 'Preferencias', icon: <Sun className="w-4 h-4" /> },
  { id: 'notificaciones', label: 'Notificaciones', icon: <Bell className="w-4 h-4" /> },
  { id: 'privacidad', label: 'Privacidad y datos', icon: <FileText className="w-4 h-4" /> },
  { id: 'acerca', label: 'Acerca de Fósiles Urbanos', icon: <Info className="w-4 h-4" /> },
];

const NotificationToggle: React.FC<{ label: string; description: string }> = ({ label, description }) => (
  <div className="flex items-center justify-between py-3 border-b border-stone-100 last:border-0">
    <div>
      <p className="text-sm font-medium text-stone-700">{label}</p>
      <p className="text-xs text-stone-500 dark:text-stone-600">{description}</p>
    </div>
    <button
      type="button"
      disabled
      aria-disabled="true"
      className="relative inline-flex h-6 w-11 shrink-0 cursor-not-allowed rounded-full bg-stone-300 dark:bg-stone-400"
    >
      <span className="inline-block h-5 w-5 translate-x-0.5 transform rounded-full bg-white shadow transition" />
    </button>
  </div>
);

const InfoRow: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode }> = ({ icon, label, value }) => (
  <div className="flex items-center justify-between py-3 border-b border-stone-100 last:border-0">
    <div className="flex items-center space-x-3 text-stone-600">
      {icon}
      <span className="text-sm">{label}</span>
    </div>
    <span className="text-sm font-medium text-stone-900">{value}</span>
  </div>
);

export const Settings: React.FC = () => {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const [activeSection, setActiveSection] = useState<SectionId>('cuenta');

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!user) return null;

  const handlePasswordChange = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'Las contraseñas no coinciden' });
      return;
    }

    const errors: string[] = [];
    if (passwordData.newPassword.length < 8) errors.push('al menos 8 caracteres');
    if (!/[A-Z]/.test(passwordData.newPassword)) errors.push('al menos una letra mayúscula');
    if (!/[a-z]/.test(passwordData.newPassword)) errors.push('al menos una letra minúscula');
    if (!/[0-9]/.test(passwordData.newPassword)) errors.push('al menos un número');
    if (errors.length > 0) {
      setPasswordMessage({ type: 'error', text: `La contraseña debe tener ${errors.join(', ')}` });
      return;
    }

    setPasswordLoading(true);
    setPasswordMessage(null);
    try {
      await authService.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      setPasswordMessage({ type: 'success', text: 'Contraseña actualizada correctamente' });
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setIsChangingPassword(false);
    } catch (error: any) {
      setPasswordMessage({ type: 'error', text: error.response?.data?.message || 'Error al actualizar la contraseña' });
    } finally {
      setPasswordLoading(false);
    }
  };

  const themeOptions: { value: ThemePreference; label: string; description: string; icon: React.ReactNode }[] = [
    { value: 'light', label: 'Claro', description: 'Tema claro', icon: <Sun className="w-5 h-5" /> },
    { value: 'dark', label: 'Oscuro', description: 'Tema oscuro', icon: <Moon className="w-5 h-5" /> },
    { value: 'system', label: 'Automático', description: 'Según el sistema', icon: <Monitor className="w-5 h-5" /> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="section-title">Configuración</h1>
        <p className="text-stone-600">
          Administra tu cuenta, preferencias y opciones de la plataforma
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Navegación de secciones */}
        <nav className="lg:w-64 shrink-0">
          <div className="card-plain p-2 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
            {SECTIONS.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-500 ${
                  activeSection === section.id
                    ? 'bg-earth-100 text-earth-700'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-200 dark:hover:text-stone-700 dark:active:bg-stone-300'
                }`}
              >
                {section.icon}
                <span>{section.label}</span>
              </button>
            ))}
          </div>
        </nav>

        {/* Contenido de la sección activa */}
        <div className="flex-1 min-w-0 space-y-6">
          {activeSection === 'cuenta' && (
            <>
              <div className="card">
                <h2 className="text-xl font-bold text-earth-700 mb-4">Información de cuenta</h2>
                <InfoRow icon={<User className="w-4 h-4 text-stone-400" />} label="Nombre" value={`${user.firstName} ${user.lastName}`} />
                <InfoRow icon={<Mail className="w-4 h-4 text-stone-400" />} label="Correo electrónico" value={user.email} />
                <InfoRow
                  icon={<Shield className="w-4 h-4 text-stone-400" />}
                  label="Rol"
                  value={<span className="badge-info">{ROLE_LABELS[user.role]}</span>}
                />
                <InfoRow
                  icon={<CheckCircle2 className="w-4 h-4 text-stone-400" />}
                  label="Estado de la cuenta"
                  value={user.isActive ? 'Activa' : 'Inactiva'}
                />
                <InfoRow
                  icon={<Calendar className="w-4 h-4 text-stone-400" />}
                  label="Miembro desde"
                  value={new Date(user.createdAt).toLocaleDateString('es-ES')}
                />
                <div className="pt-4">
                  <Link to="/profile" className="btn-secondary inline-flex items-center space-x-2 text-sm">
                    <User className="w-4 h-4" />
                    <span>Ir a Mi Perfil</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-earth-700 flex items-center space-x-2">
                    <Lock className="w-5 h-5" />
                    <span>Cambiar contraseña</span>
                  </h2>
                  {!isChangingPassword && (
                    <button
                      onClick={() => setIsChangingPassword(true)}
                      className="flex items-center space-x-2 px-4 py-2 bg-earth-100 text-earth-700 rounded-xl hover:bg-earth-200 transition-colors text-sm font-medium"
                    >
                      <Lock className="w-4 h-4" />
                      <span>Cambiar contraseña</span>
                    </button>
                  )}
                </div>

                {isChangingPassword && passwordMessage && (
                  <div className={`mb-4 p-3 rounded-xl border text-sm flex items-start space-x-2 ${
                    passwordMessage.type === 'success'
                      ? 'bg-nature-50 border-nature-200 text-nature-700'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}>
                    {passwordMessage.type === 'success'
                      ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                      : <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />}
                    <span>{passwordMessage.text}</span>
                  </div>
                )}

                {isChangingPassword && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-2">Contraseña actual</label>
                    <input
                      type="password"
                      className="input-field"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      autoComplete="current-password"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-2">Nueva contraseña</label>
                    <input
                      type="password"
                      className="input-field"
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      autoComplete="new-password"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-2">Confirmar nueva contraseña</label>
                    <input
                      type="password"
                      className="input-field"
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      autoComplete="new-password"
                    />
                  </div>
                  <div className="flex space-x-3 pt-2">
                    <button
                      onClick={handlePasswordChange}
                      disabled={passwordLoading}
                      className="btn-primary flex items-center space-x-2"
                    >
                      <Lock className="w-4 h-4" />
                      <span>{passwordLoading ? 'Actualizando...' : 'Actualizar contraseña'}</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsChangingPassword(false);
                        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                        setPasswordMessage(null);
                      }}
                      disabled={passwordLoading}
                      className="btn-secondary flex items-center space-x-2"
                    >
                      <X className="w-4 h-4" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                </div>
                )}
              </div>

              <div className="card">
                <h2 className="text-xl font-bold text-earth-700 mb-4 flex items-center space-x-2">
                  <LogOut className="w-5 h-5" />
                  <span>Sesiones</span>
                </h2>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-stone-700">Cerrar todas las sesiones</p>
                    <p className="text-xs text-stone-500 dark:text-stone-600">Finaliza tu sesión en todos los dispositivos</p>
                  </div>
                  <span className="badge-warning">Próximamente</span>
                </div>
                <button type="button" disabled className="mt-4 w-full py-3 rounded-xl bg-stone-200 text-stone-500 dark:text-stone-600 text-sm font-medium cursor-not-allowed">
                  Cerrar todas las sesiones
                </button>
              </div>
            </>
          )}

          {activeSection === 'preferencias' && (
            <div className="card">
              <h2 className="text-xl font-bold text-earth-700 mb-2">Tema de la aplicación</h2>
              <p className="text-sm text-stone-600 mb-6">
                El tema seleccionado se aplica a toda la plataforma y se conserva al volver a ingresar.
              </p>
              <div className="grid sm:grid-cols-3 gap-4">
                {themeOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setTheme(option.value)}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      theme === option.value
                        ? 'border-earth-500 bg-earth-50'
                        : 'border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={theme === option.value ? 'text-earth-600' : 'text-stone-500'}>{option.icon}</span>
                      {theme === option.value && <CheckCircle2 className="w-5 h-5 text-earth-600" />}
                    </div>
                    <p className="font-semibold text-stone-900">{option.label}</p>
                    <p className="text-xs text-stone-500">{option.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'notificaciones' && (
            <div className="card">
              <h2 className="text-xl font-bold text-earth-700 mb-2">Notificaciones</h2>
              <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>El sistema de notificaciones se encuentra previsto para una próxima versión de la plataforma.</span>
              </div>
              <NotificationToggle label="Estado de mis hallazgos" description="Avisos cuando cambie el estado de tus registros" />
              <NotificationToggle label="Aprobaciones y rechazos" description="Notificaciones de validaciones de expertos" />
              <NotificationToggle label="Solicitudes de corrección" description="Pedidos de ajustes sobre tus hallazgos" />
              <NotificationToggle label="Novedades de la plataforma" description="Anuncios y actualizaciones generales" />
            </div>
          )}

          {activeSection === 'privacidad' && (
            <div className="card">
              <h2 className="text-xl font-bold text-earth-700 mb-2">Privacidad y datos</h2>
              <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>Las políticas de privacidad y tratamiento de datos se encuentran pendientes de definición y aprobación institucional.</span>
              </div>
              <p className="text-sm text-stone-600 mb-4">
                Los siguientes apartados describen las cuestiones previstas sobre el tratamiento de datos en la plataforma.
                Estarán disponibles como preferencias configurables en una próxima versión.
              </p>
              <ul className="space-y-3 text-sm text-stone-700">
                <li className="flex items-start space-x-2">
                  <ChevronRight className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                  <span><strong>Tratamiento de datos personales:</strong> información prevista sobre el uso de tus datos de cuenta.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <ChevronRight className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                  <span><strong>Uso de fotografías:</strong> tratamiento previsto de las imágenes de los hallazgos.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <ChevronRight className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                  <span><strong>Coordenadas y geolocalización:</strong> uso previsto de la ubicación de cada hallazgo.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <ChevronRight className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                  <span><strong>Publicación de hallazgos:</strong> visibilidad prevista de la información registrada.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <ChevronRight className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                  <span><strong>Políticas de privacidad y condiciones de uso:</strong> documentos pendientes de aprobación institucional.</span>
                </li>
              </ul>
            </div>
          )}

          {activeSection === 'acerca' && (
            <div className="card">
              <h2 className="text-xl font-bold text-earth-700 mb-2">Acerca de Fósiles Urbanos</h2>
              <p className="text-sm text-stone-600 mb-6">
                Plataforma de ciencia ciudadana para el registro y validación de fósiles urbanos en Corrientes, Argentina.
              </p>
              <div className="space-y-1">
                <InfoRow icon={<Info className="w-4 h-4 text-stone-400" />} label="Proyecto" value="Fósiles Urbanos Corrientes - Ciencia Comunitaria" />
                <InfoRow icon={<Shield className="w-4 h-4 text-stone-400" />} label="Institución" value="Proyecto Final de Carrera - Universidad" />
                <InfoRow icon={<CheckCircle2 className="w-4 h-4 text-stone-400" />} label="Versión" value={pkg.version} />
              </div>
              <div className="mt-4">
                <p className="text-sm font-medium text-stone-700 mb-2">Tecnologías principales</p>
                <div className="flex flex-wrap gap-2">
                  {['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'Express', 'Prisma', 'Leaflet', 'Vite'].map((tech) => (
                    <span key={tech} className="px-3 py-1 bg-stone-100 text-stone-700 rounded-full text-xs font-medium">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
              <p className="mt-4 text-xs text-stone-500">
                La información del equipo desarrollador se encuentra pendiente de confirmación institucional.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
