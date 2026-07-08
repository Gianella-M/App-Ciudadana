import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Users, FileText, Shield, CheckCircle, Search, XCircle } from 'lucide-react';
import { StatsCard } from '../components/ui/StatsCard';
import { Modal } from '../components/ui/Modal';
import { adminService } from '../services/adminService';
import { User } from '../types';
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
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const messageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Modal state for role change confirmation
  const [roleChangeModal, setRoleChangeModal] = useState<{
    isOpen: boolean;
    userId: string;
    userName: string;
    currentRole: string;
    newRole: string;
  } | null>(null);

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
    loadUsers();
  }, []);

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
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || user.role === roleFilter;
    return matchesSearch && matchesRole;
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
      userName: user.name,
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="section-title">Panel de Administración</h1>
        <p className="text-stone-600">
          Gestión general del sistema y métricas de plataforma
        </p>
      </div>

      {/* Inline banners for feedback */}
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
          icon={Shield}
          color="amber"
        />
        <StatsCard
          title="Aprobados"
          value={stats.approved}
          icon={CheckCircle}
          color="nature"
        />
      </div>

      <div className="card">
        <h2 className="text-xl font-bold text-earth-700 mb-4 flex items-center gap-2">
          <XCircle className="w-5 h-5 text-red-600" />
          Fósiles Rechazados
        </h2>
        <p className="text-stone-600 mb-4">
          Total de fósiles rechazados: <span className="font-bold text-red-600">{stats.rejected}</span>
        </p>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
          <p className="font-semibold mb-1">Nota:</p>
          <p>Para mostrar el detalle de cada fósil rechazado (título, ciudadano, experto, fecha, motivo), se requiere ampliar el backend.</p>
          <p className="mt-2">El endpoint <code className="bg-amber-100 px-1 rounded">/admin/stats</code> actualmente solo devuelve el contador total.</p>
          <p className="mt-2">Se necesita un nuevo endpoint que retorne los fósiles rechazados con sus relaciones:</p>
          <ul className="list-disc list-inside mt-1 space-y-1">
            <li>FossilRecord (título, fecha)</li>
            <li>User (ciudadano que registró)</li>
            <li>Validation (experto que rechazó, motivo del rechazo, fecha de validación)</li>
          </ul>
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-bold text-earth-700 mb-4">Gestión de Usuarios</h2>
        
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
          <div className="md:w-1/2 lg:w-1/3">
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
                  <th className="text-left py-3 px-4 font-semibold text-stone-700">Registrado</th>
                  <th className="text-left py-3 px-4 font-semibold text-stone-700">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="border-b border-stone-100 hover:bg-stone-50">
                    <td className="py-3 px-4 text-stone-900">{user.name}</td>
                    <td className="py-3 px-4 text-stone-600">{user.email}</td>
                    <td className="py-3 px-4">
                      <span className="badge-info">{user.role}</span>
                    </td>
                    <td className="py-3 px-4 text-stone-600">
                      {new Date(user.createdAt).toLocaleDateString('es-ES')}
                    </td>
                    <td className="py-3 px-4">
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
                      {currentUser?.id === user.id && (
                        <span className="text-xs text-stone-400 ml-2">(Propio)</span>
                      )}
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
    </div>
  );
};
