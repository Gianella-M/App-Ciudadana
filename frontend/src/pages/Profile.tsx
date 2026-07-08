import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { User, Mail, Calendar, Shield, Edit2, Save, X, Lock, Camera, Upload } from 'lucide-react';
import { authService } from '../services/authService';

/**
 * FUTURE PROFILE FIELD REQUIREMENTS
 * =================================
 * 
 * To support additional profile fields, the following changes would be needed:
 * 
 * 1. PRISMA SCHEMA CHANGES (backend/prisma/schema.prisma):
 *    - Split User.name into User.firstName and User.lastName
 *    - Add User.dni (String, unique)
 *    - Add User.birthDate (DateTime)
 *    - Add User.phoneNumber (String)
 *    - Add User.profileImageUrl (String, optional)
 * 
 * 2. BACKEND API CHANGES:
 *    - Update User type definitions
 *    - Update registration endpoint to accept new fields
 *    - Update profile update endpoint to handle new fields
 *    - Add image upload endpoint for profile pictures
 *    - Add validation for DNI format and uniqueness
 *    - Add validation for phone number format
 * 
 * 3. FRONTEND COMPONENT CHANGES:
 *    - Update Profile.tsx form to include separate firstName/lastName fields
 *    - Add DNI input field with validation
 *    - Add birthDate date picker
 *    - Add phoneNumber input field with validation
 *    - Implement actual image upload functionality (currently placeholder)
 *    - Update Register.tsx to collect new fields during registration
 *    - Update UserDropdown to display avatar if available
 * 
 * 4. MIGRATION:
 *    - Create Prisma migration to add new columns
 *    - Data migration script to split existing name into firstName/lastName
 *    - Handle existing users without new fields (make them optional initially)
 */

export const Profile: React.FC = () => {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name,
        email: user.email,
      });
    }
  }, [user]);

  const handleSave = async () => {
    setLoading(true);
    setMessage(null);

    try {
      await authService.updateProfile(formData);
      setMessage({ type: 'success', text: 'Perfil actualizado correctamente' });
      setIsEditing(false);
    } catch (error: any) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Error al actualizar perfil' });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
    });
    setIsEditing(false);
    setMessage(null);
  };

  const handlePasswordChange = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage({ type: 'error', text: 'Las contraseñas no coinciden' });
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setMessage({ type: 'error', text: 'La contraseña debe tener al menos 6 caracteres' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      await authService.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      setMessage({ type: 'success', text: 'Contraseña actualizada correctamente' });
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setIsChangingPassword(false);
    } catch (error: any) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Error al actualizar contraseña' });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="section-title">Mi Perfil</h1>
        <p className="text-stone-600">
          Gestiona tu información personal y configuración de cuenta
        </p>
      </div>

      {message && (
        <div className={`card ${
          message.type === 'success' ? 'bg-nature-50 border-nature-200' : 'bg-red-50 border-red-200'
        }`}>
          <p className={message.type === 'success' ? 'text-nature-700' : 'text-red-700'}>
            {message.text}
          </p>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <div className="card-plain text-center">
            <div className="relative inline-block mb-4">
              <div className="w-24 h-24 bg-earth-100 rounded-full flex items-center justify-center mx-auto overflow-hidden border-4 border-white shadow-lg">
                <User className="w-12 h-12 text-earth-600" />
              </div>
              <button
                onClick={() => setIsEditingAvatar(!isEditingAvatar)}
                className="absolute bottom-0 right-0 w-8 h-8 bg-nature-600 hover:bg-nature-700 text-white rounded-full flex items-center justify-center shadow-lg transition-colors"
                title="Cambiar foto de perfil"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>
            
            {isEditingAvatar && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm">
                <p className="text-amber-800 mb-2">
                  <Upload className="w-4 h-4 inline mr-1" />
                  El almacenamiento de imágenes aún no está implementado
                </p>
                <p className="text-amber-700 text-xs">
                  Próximamente podrás subir tu foto de perfil
                </p>
              </div>
            )}
            
            <h3 className="text-xl font-bold text-earth-700 mb-2">{user.name}</h3>
            <span className="badge-info">{user.role}</span>
          </div>

          <div className="card-plain mt-6">
            <h4 className="font-semibold text-earth-700 mb-4">Información de Cuenta</h4>
            <div className="space-y-3 text-sm">
              <div className="flex items-center space-x-3 text-stone-600">
                <Calendar className="w-4 h-4 text-stone-400" />
                <span>Miembro desde: {new Date(user.createdAt).toLocaleDateString('es-ES')}</span>
              </div>
              <div className="flex items-center space-x-3 text-stone-600">
                <Shield className="w-4 h-4 text-stone-400" />
                <span>Rol: {user.role}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-2">
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-earth-700">Información Personal</h2>
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center space-x-2 px-4 py-2 bg-earth-100 text-earth-700 rounded-xl hover:bg-earth-200 transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                  <span>Editar</span>
                </button>
              )}
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">
                  Nombre Completo
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    className="input-field"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                ) : (
                  <div className="flex items-center space-x-3">
                    <User className="w-5 h-5 text-stone-400" />
                    <span className="text-stone-900">{user.name}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">
                  Email
                </label>
                {isEditing ? (
                  <input
                    type="email"
                    className="input-field"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                ) : (
                  <div className="flex items-center space-x-3">
                    <Mail className="w-5 h-5 text-stone-400" />
                    <span className="text-stone-900">{user.email}</span>
                  </div>
                )}
              </div>

              {isEditing && (
                <div className="flex space-x-3 pt-4">
                  <button
                    onClick={handleSave}
                    disabled={loading}
                    className="btn-primary flex items-center space-x-2"
                  >
                    <Save className="w-4 h-4" />
                    <span>{loading ? 'Guardando...' : 'Guardar Cambios'}</span>
                  </button>
                  <button
                    onClick={handleCancel}
                    disabled={loading}
                    className="btn-secondary flex items-center space-x-2"
                  >
                    <X className="w-4 h-4" />
                    <span>Cancelar</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="md:col-span-2">
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-earth-700">Cambiar Contraseña</h2>
              {!isChangingPassword && (
                <button
                  onClick={() => setIsChangingPassword(true)}
                  className="flex items-center space-x-2 px-4 py-2 bg-earth-100 text-earth-700 rounded-xl hover:bg-earth-200 transition-colors"
                >
                  <Lock className="w-4 h-4" />
                  <span>Cambiar</span>
                </button>
              )}
            </div>

            {isChangingPassword ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-2">
                    Contraseña Actual
                  </label>
                  <input
                    type="password"
                    className="input-field"
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-2">
                    Nueva Contraseña
                  </label>
                  <input
                    type="password"
                    className="input-field"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-2">
                    Confirmar Nueva Contraseña
                  </label>
                  <input
                    type="password"
                    className="input-field"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  />
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    onClick={handlePasswordChange}
                    disabled={loading}
                    className="btn-primary flex items-center space-x-2"
                  >
                    <Save className="w-4 h-4" />
                    <span>{loading ? 'Actualizando...' : 'Actualizar Contraseña'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsChangingPassword(false);
                      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                      setMessage(null);
                    }}
                    disabled={loading}
                    className="btn-secondary flex items-center space-x-2"
                  >
                    <X className="w-4 h-4" />
                    <span>Cancelar</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-stone-600">
                Haz clic en "Cambiar" para actualizar tu contraseña
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
