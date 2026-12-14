import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Users, FileText, CheckCircle, Search, XCircle, UserPlus, Mail, Lock, Calendar, Phone, Eye, EyeOff, Settings, LayoutDashboard, ArrowRight, Clock } from 'lucide-react';
import { StatsCard } from '../components/ui/StatsCard';
import { StatusDistributionChart } from '../components/ui/StatusDistributionChart';
import { Modal } from '../components/ui/Modal';
import { FossilDetailModal } from '../components/FossilDetailModal';
import { CatalogManagement } from '../components/CatalogManagement';
import { RejectedFossilsPanel } from '../components/RejectedFossilsPanel';
import { adminService } from '../services/adminService';
import { FossilRecord, User, UserRole } from '../types';
import { useAuth } from '../context/AuthContext';

export const AdminDashboard: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalFossils: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [recentFossils, setRecentFossils] = useState<FossilRecord[]>([]);
  const [detailFossil, setDetailFossil] = useState<FossilRecord | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const messageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Tab navigation
  const [activeTab, setActiveTab] = useState<'summary' | 'users' | 'catalogs' | 'rejected'>('summary');
  // Modal state for role change confirmation
  const [roleChangeModal, setRoleChangeModal] = useState<{
    isOpen: boolean;
    userId: string;
    userName: string;
    currentRole: string;
    newRole: string;
  } | null>(null);

  // Modal state for creating new user
  const [createUserModal, setCreateUserModal] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    birthDate: '',
    phone: '',
    role: 'CIUDADANO' as UserRole,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [createUserError, setCreateUserError] = useState('');
  const [phoneError, setPhoneError] = useState('');

  const validatePassword = (password: string): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];
    
    if (password.length < 8) {
      errors.push('La contraseña debe tener al menos 8 caracteres');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('La contraseña debe tener al menos una letra mayúscula');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('La contraseña debe tener al menos una letra minúscula');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('La contraseña debe tener al menos un número');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  };

  const validatePhone = (phone: string | undefined): boolean => {
    if (!phone) return true; // Empty or undefined is valid (optional field)
    const phoneRegex = /^[\d\s\-]+$/;
    if (phone.length > 20) {
      setPhoneError('El teléfono no puede tener más de 20 caracteres');
      return false;
    }
    if (!phoneRegex.test(phone)) {
      setPhoneError('El teléfono solo puede contener números, espacios y guiones');
      return false;
    }
    setPhoneError('');
    return true;
  };

  const flashMessage = useCallback(
    (setter: React.Dispatch<React.SetStateAction<string | null>>, message: string) => {
      setter(message);
      if (messageTimerRef.current) {
        clearTimeout(messageTimerRef.current);
      }
      messageTimerRef.current = setTimeout(() => setter(null), 4000);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (messageTimerRef.current) {
        clearTimeout(messageTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Users are loaded lazily the first time the Usuarios tab is opened.
  useEffect(() => {
    if (activeTab === 'users') {
      loadUsers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const loadDashboardData = async () => {
    try {
      const response = await adminService.getStats();
      setStats({
        totalUsers: response.totalUsers,
        totalFossils: response.totalFossils,
        pending: response.pendingFossils,
        approved: response.approvedFossils,
        rejected: response.rejectedFossils,
      });
      setRecentFossils(response.recentFossils ?? []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const response = await adminService.getAllUsers();
      setUsers(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error('Error loading users:', error);
      setUsers([]);
    } finally {
      setLoadingUsers(false);
    }
  };

  const filteredUsers = users.filter(user => {
    const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
    const matchesSearch = fullName.includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'ALL' || 
                         (statusFilter === 'ACTIVE' && user.isActive) ||
                         (statusFilter === 'INACTIVE' && !user.isActive);
    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleRoleChange = async (userId: string, newRole: string) => {
    const user = users.find(u => u.id === userId);
    if (!user) return;

    // Prevent user from changing their own role
    if (currentUser?.id === userId) {
      flashMessage(setErrorMessage, 'No puedes cambiar tu propio rol');
      return;
    }

    // Open confirmation modal
    setRoleChangeModal({
      isOpen: true,
      userId,
      userName: `${user.firstName} ${user.lastName}`,
      currentRole: user.role,
      newRole,
    });
  };

  const confirmRoleChange = async () => {
    if (!roleChangeModal) return;

    try {
      await adminService.updateUserRole(roleChangeModal.userId, roleChangeModal.newRole as any);
      await loadUsers();
      flashMessage(setSuccessMessage, 'Rol actualizado correctamente.');
    } catch (error) {
      console.error('Error updating user role:', error);
      flashMessage(setErrorMessage, 'No fue posible actualizar el rol.');
    } finally {
      setRoleChangeModal(null);
    }
  };

  const cancelRoleChange = () => {
    setRoleChangeModal(null);
  };

  const handleCreateUser = async () => {
    setCreateUserError('');

    // Validate phone
    if (!validatePhone(newUserForm.phone)) {
      return;
    }

    // Validate passwords match
    if (newUserForm.password !== newUserForm.confirmPassword) {
      setCreateUserError('Las contraseñas no coinciden');
      return;
    }

    // Validate password strength
    const passwordValidation = validatePassword(newUserForm.password);
    if (!passwordValidation.isValid) {
      setCreateUserError(passwordValidation.errors.join('. '));
      return;
    }

    try {
      await adminService.createUser({
        email: newUserForm.email,
        password: newUserForm.password,
        firstName: newUserForm.firstName,
        lastName: newUserForm.lastName,
        birthDate: newUserForm.birthDate || undefined,
        phone: newUserForm.phone || undefined,
        role: newUserForm.role,
      });
      await loadUsers();
      flashMessage(setSuccessMessage, 'Usuario creado correctamente');
      setCreateUserModal(false);
      setNewUserForm({
        email: '',
        password: '',
        confirmPassword: '',
        firstName: '',
        lastName: '',
        birthDate: '',
        phone: '',
        role: 'CIUDADANO',
      });
      setPhoneError('');
    } catch (error: any) {
      setCreateUserError(error.response?.data?.message || 'Error al crear usuario');
    }
  };

  const handleToggleActive = async (userId: string, isActive: boolean) => {
    const user = users.find(u => u.id === userId);
    if (!user) return;

    // Prevent user from deactivating themselves
    if (currentUser?.id === userId && !isActive) {
      flashMessage(setErrorMessage, 'No puedes desactivar tu propia cuenta');
      return;
    }

    try {
      await adminService.toggleUserActive(userId, isActive);
      await loadUsers();
      flashMessage(setSuccessMessage, isActive ? 'Usuario activado correctamente.' : 'Usuario desactivado correctamente.');
    } catch (error) {
      console.error('Error toggling user active status:', error);
      flashMessage(setErrorMessage, 'No fue posible cambiar el estado del usuario.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="section-title">Panel de Administración</h1>
        <p className="text-stone-600">
          Gestión general del sistema y métricas de plataforma
        </p>
      </div>

      {/* Inline banners for feedback — visible on every tab */}
      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-nature-200 bg-nature-50 px-4 py-3 text-nature-800"
        >
          {successMessage}
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800"
        >
          {errorMessage}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex space-x-4 border-b border-stone-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('summary')}
          className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
            activeTab === 'summary'
              ? 'text-earth-600 border-b-2 border-earth-600'
              : 'text-stone-600 hover:text-earth-600'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 inline mr-2" />
          Resumen
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'users'
              ? 'text-earth-600 border-b-2 border-earth-600'
              : 'text-stone-600 hover:text-earth-600'
          }`}
        >
          <Users className="w-4 h-4 inline mr-2" />
          Usuarios
        </button>
        <button
          onClick={() => setActiveTab('rejected')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'rejected'
              ? 'text-earth-600 border-b-2 border-earth-600'
              : 'text-stone-600 hover:text-earth-600'
          }`}
        >
          <XCircle className="w-4 h-4 inline mr-2" />
          Fósiles Rechazados
        </button>
        <button
          onClick={() => setActiveTab('catalogs')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'catalogs'
              ? 'text-earth-600 border-b-2 border-earth-600'
              : 'text-stone-600 hover:text-earth-600'
          }`}
        >
          <Settings className="w-4 h-4 inline mr-2" />
          Catálogos
        </button>
      </div>

      {/* Summary Section — platform overview */}
      {activeTab === 'summary' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <StatsCard
              title="Total Usuarios"
              value={stats.totalUsers}
              icon={Users}
              color="earth"
            />
            <StatsCard
              title="Total Hallazgos"
              value={stats.totalFossils}
              icon={FileText}
              color="nature"
            />
            <StatsCard
              title="Pendientes"
              value={stats.pending}
              icon={Clock}
              color="amber"
            />
            <StatsCard
              title="Aprobados"
              value={stats.approved}
              icon={CheckCircle}
              color="nature"
            />
            <div
              className="card-plain cursor-pointer hover:border-red-300 transition-colors"
              onClick={() => setActiveTab('rejected')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setActiveTab('rejected');
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-stone-600 mb-1">Rechazados</p>
                  <p className="text-3xl font-bold text-red-600">{stats.rejected}</p>
                </div>
                <div className="p-4 rounded-xl bg-red-100 text-red-600">
                  <XCircle className="w-8 h-8" />
                </div>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="card flex flex-col">
              <h2 className="text-xl font-bold text-earth-700 mb-4">
                Distribución de hallazgos
              </h2>
              <StatusDistributionChart
                counts={{
                  PENDIENTE: stats.pending,
                  APROBADO: stats.approved,
                  RECHAZADO: stats.rejected,
                }}
              />
            </div>

            <div className="card">
              <h2 className="text-xl font-bold text-earth-700 mb-4">
                Actividad reciente
              </h2>
              {recentFossils.length === 0 ? (
                <p className="text-stone-500 text-sm">
                  No hay actividad reciente para mostrar.
                </p>
              ) : (
                <ul className="space-y-3">
                  {recentFossils.map((fossil) => (
                    <li
                      key={fossil.id}
                      className="flex items-center justify-between gap-3 border-b border-stone-100 last:border-0 pb-3 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-800 truncate">
                          {fossil.title || 'Sin título'}
                        </p>
                        <p className="text-xs text-stone-500">
                          {fossil.user
                            ? `${fossil.user.firstName} ${fossil.user.lastName}`
                            : 'Anónimo'}
                          {' · '}
                          {new Date(fossil.createdAt).toLocaleDateString('es-AR')}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 shrink-0">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            fossil.status === 'APROBADO'
                              ? 'bg-green-100 text-green-700'
                              : fossil.status === 'RECHAZADO'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {fossil.status === 'APROBADO'
                            ? 'Aprobado'
                            : fossil.status === 'RECHAZADO'
                              ? 'Rechazado'
                              : 'Pendiente'}
                        </span>
                        <button
                          onClick={() => setDetailFossil(fossil)}
                          className="text-earth-600 hover:text-earth-700"
                          title="Ver detalle"
                          aria-label="Ver detalle"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Quick access */}
          <div>
            <h2 className="text-xl font-bold text-earth-700 mb-4">Accesos rápidos</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <button
                onClick={() => setActiveTab('users')}
                className="card text-left hover:border-earth-300 transition-colors"
              >
                <Users className="w-8 h-8 text-earth-600 mb-3" />
                <h3 className="font-bold text-earth-700">Gestión de Usuarios</h3>
                <p className="text-sm text-stone-600 mt-1">
                  Roles, estados y creación de cuentas
                </p>
              </button>
              <button
                onClick={() => setActiveTab('rejected')}
                className="card text-left hover:border-red-300 transition-colors"
              >
                <XCircle className="w-8 h-8 text-red-600 mb-3" />
                <h3 className="font-bold text-earth-700">Fósiles Rechazados</h3>
                <p className="text-sm text-stone-600 mt-1">
                  Motivos y expertos de cada rechazo
                </p>
              </button>
              <button
                onClick={() => setActiveTab('catalogs')}
                className="card text-left hover:border-nature-300 transition-colors"
              >
                <Settings className="w-8 h-8 text-nature-600 mb-3" />
                <h3 className="font-bold text-earth-700">Catálogos</h3>
                <p className="text-sm text-stone-600 mt-1">
                  Tipos de fósil, materiales y lugares
                </p>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Users Section */}
      {activeTab === 'users' && (
        <>
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-earth-700">Gestión de Usuarios</h2>
          <button
            onClick={() => setCreateUserModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-nature-600 text-white rounded-xl hover:bg-nature-700 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            <span>Crear Usuario</span>
          </button>
        </div>
        
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="md:w-1/2 lg:w-1/3 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
            <input
              type="text"
              placeholder="Buscar por nombre o email..."
              className="input-field pl-10 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="md:w-1/4 lg:w-1/4">
            <select
              className="input-field w-full"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="ALL">Todos los roles</option>
              <option value="SUPER_ADMIN">Super Admin</option>
              <option value="EXPERTO">Experto</option>
              <option value="OPERADOR">Operador</option>
              <option value="CIUDADANO">Ciudadano</option>
            </select>
          </div>
          <div className="md:w-1/4 lg:w-1/4">
            <select
              className="input-field w-full"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Todos los estados</option>
              <option value="ACTIVE">Activos</option>
              <option value="INACTIVE">Inactivos</option>
            </select>
          </div>
        </div>

        {loadingUsers ? (
          <div className="text-center py-8 text-stone-500">Cargando usuarios...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-8 text-stone-500">
            No se encontraron usuarios
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200">
                  <th className="text-left py-3 px-4 font-semibold text-stone-700">Nombre</th>
                  <th className="text-left py-3 px-4 font-semibold text-stone-700">Email</th>
                  <th className="text-left py-3 px-4 font-semibold text-stone-700">Rol</th>
                  <th className="text-left py-3 px-4 font-semibold text-stone-700">Estado</th>
                  <th className="text-left py-3 px-4 font-semibold text-stone-700">Registrado</th>
                  <th className="text-left py-3 px-4 font-semibold text-stone-700">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="border-b border-stone-100 hover:bg-stone-50">
                    <td className="py-3 px-4 text-stone-900">{user.firstName} {user.lastName}</td>
                    <td className="py-3 px-4 text-stone-600">{user.email}</td>
                    <td className="py-3 px-4">
                      <span className="badge-info">{user.role}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {user.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-stone-600">
                      {new Date(user.createdAt).toLocaleDateString('es-ES')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <select
                          className="text-sm border border-stone-300 rounded-lg px-2 py-1 bg-white"
                          value={user.role}
                          onChange={(e) => handleRoleChange(user.id, e.target.value)}
                          disabled={currentUser?.id === user.id}
                        >
                          <option value="SUPER_ADMIN">Super Admin</option>
                          <option value="EXPERTO">Experto</option>
                          <option value="OPERADOR">Operador</option>
                          <option value="CIUDADANO">Ciudadano</option>
                        </select>
                        {currentUser?.id === user.id ? (
                          <span className="text-xs px-2 py-1 rounded-lg bg-stone-100 text-stone-600">Propio</span>
                        ) : (
                          <button
                            onClick={() => handleToggleActive(user.id, !user.isActive)}
                            className="text-sm px-2 py-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50"
                          >
                            {user.isActive ? 'Desactivar' : 'Activar'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Role Change Confirmation Modal */}
      {roleChangeModal && (
        <Modal
          isOpen={roleChangeModal.isOpen}
          onClose={cancelRoleChange}
          title="Confirmar cambio de rol"
        >
          <div className="space-y-4">
            <p className="text-stone-700">
              ¿Está seguro que desea cambiar el rol del usuario{' '}
              <span className="font-bold">{roleChangeModal.userName}</span>
            </p>
            <div className="bg-stone-50 rounded-lg p-4 space-y-2">
              <p className="text-stone-600">
                <span className="font-semibold">De:</span> {roleChangeModal.currentRole}
              </p>
              <p className="text-stone-600">
                <span className="font-semibold">A:</span> {roleChangeModal.newRole}
              </p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={cancelRoleChange}
                className="px-4 py-2 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={confirmRoleChange}
                className="px-4 py-2 rounded-lg bg-earth-600 text-white hover:bg-earth-700 transition-colors"
              >
                Confirmar
              </button>
            </div>
          </div>
        </Modal>
      )}
        </>
      )}

      {/* Create User Modal */}
      <Modal
        isOpen={createUserModal}
        onClose={() => {
          setCreateUserModal(false);
          setNewUserForm({
            email: '',
            password: '',
            confirmPassword: '',
            firstName: '',
            lastName: '',
            birthDate: '',
            phone: '',
            role: 'CIUDADANO',
          });
          setCreateUserError('');
        }}
        title="Crear Nuevo Usuario"
      >
        <div className="space-y-4">
          {createUserError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
              {createUserError}
            </div>
          )}
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Nombre</label>
              <input
                type="text"
                className="input-field"
                value={newUserForm.firstName}
                onChange={(e) => setNewUserForm({ ...newUserForm, firstName: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Apellido</label>
              <input
                type="text"
                className="input-field"
                value={newUserForm.lastName}
                onChange={(e) => setNewUserForm({ ...newUserForm, lastName: e.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
              <input
                type="email"
                className="input-field pl-10"
                value={newUserForm.email}
                onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field pl-10 pr-10"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Confirmar Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="input-field pl-10 pr-10"
                  value={newUserForm.confirmPassword}
                  onChange={(e) => setNewUserForm({ ...newUserForm, confirmPassword: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Password requirements */}
          <div className="space-y-1">
            <p className="text-xs text-stone-500">La contraseña debe cumplir:</p>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className={newUserForm.password.length >= 8 ? 'text-green-600' : 'text-stone-400'}>
                {newUserForm.password.length >= 8 ? '✓' : '○'} Mínimo 8 caracteres
              </span>
              <span className={/[A-Z]/.test(newUserForm.password) ? 'text-green-600' : 'text-stone-400'}>
                {/[A-Z]/.test(newUserForm.password) ? '✓' : '○'} Una mayúscula
              </span>
              <span className={/[a-z]/.test(newUserForm.password) ? 'text-green-600' : 'text-stone-400'}>
                {/[a-z]/.test(newUserForm.password) ? '✓' : '○'} Una minúscula
              </span>
              <span className={/[0-9]/.test(newUserForm.password) ? 'text-green-600' : 'text-stone-400'}>
                {/[0-9]/.test(newUserForm.password) ? '✓' : '○'} Un número
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Fecha de Nacimiento</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="date"
                  className="input-field pl-10"
                  value={newUserForm.birthDate}
                  onChange={(e) => setNewUserForm({ ...newUserForm, birthDate: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Teléfono (opcional)</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="tel"
                  className="input-field pl-10"
                  value={newUserForm.phone}
                  onChange={(e) => {
                    setNewUserForm({ ...newUserForm, phone: e.target.value });
                    validatePhone(e.target.value);
                  }}
                  maxLength={20}
                />
              </div>
              {phoneError && (
                <p className="text-red-600 text-xs mt-1">{phoneError}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">Rol</label>
            <select
              className="input-field"
              value={newUserForm.role}
              onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value as UserRole })}
            >
              <option value="CIUDADANO">Ciudadano</option>
              <option value="OPERADOR">Operador</option>
              <option value="EXPERTO">Experto</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              onClick={() => {
                setCreateUserModal(false);
                setNewUserForm({
                  email: '',
                  password: '',
                  confirmPassword: '',
                  firstName: '',
                  lastName: '',
                  birthDate: '',
                  phone: '',
                  role: 'CIUDADANO',
                });
                setCreateUserError('');
                setPhoneError('');
              }}
              className="px-4 py-2 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleCreateUser}
              className="px-4 py-2 rounded-lg bg-nature-600 text-white hover:bg-nature-700 transition-colors"
            >
              Crear Usuario
            </button>
          </div>
        </div>
      </Modal>

      {/* Rejected Fossils Section — read-only listing */}
      {activeTab === 'rejected' && <RejectedFossilsPanel />}

      {/* Recent-activity detail modal — shared read-only component */}
      <FossilDetailModal
        fossil={detailFossil}
        onClose={() => setDetailFossil(null)}
      />

      {/* Catalog Management Section */}
      {activeTab === 'catalogs' && (
        <CatalogManagement
          onSuccess={(message) => flashMessage(setSuccessMessage, message)}
          onError={(message) => flashMessage(setErrorMessage, message)}
        />
      )}
    </div>
  );
};
