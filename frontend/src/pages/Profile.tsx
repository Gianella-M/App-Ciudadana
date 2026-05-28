import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { User, Mail, Calendar, Shield, Edit2, Save, X } from 'lucide-react';
import { authService } from '../services/authService';

export const Profile: React.FC = () => {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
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
            <div className="w-24 h-24 bg-earth-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-12 h-12 text-earth-600" />
            </div>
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
      </div>
    </div>
  );
};
