import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { RegisterData } from '../types';
import { Mail, Lock, User, AlertCircle, Eye, EyeOff, ArrowRight, Sparkles, Calendar, Phone } from 'lucide-react';

export const Register: React.FC = () => {
  const [formData, setFormData] = useState<RegisterData>({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    birthDate: '',
    phone: '',
    role: 'CIUDADANO',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate phone
    if (!validatePhone(formData.phone)) {
      return;
    }

    // Validate password strength
    const passwordValidation = validatePassword(formData.password);
    if (!passwordValidation.isValid) {
      setError(passwordValidation.errors.join('. '));
      return;
    }

    // Validate passwords match
    if (formData.password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setLoading(true);

    try {
      await register(formData);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al registrar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center pt-24 pb-12 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-earth-800 via-earth-700 to-stone-900" />
      <div className="absolute inset-0 opacity-20">
        <div className="absolute inset-0" style={{
          backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.4\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
        }} />
      </div>
      
      {/* Decorative circles */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-nature-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-earth-500/10 rounded-full blur-3xl" />

      <div className="relative z-10 w-full max-w-md px-4">
        {/* Logo and title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-white rounded-3xl shadow-2xl mb-6">
            <img 
              src="/logo-fondo-blanco.webp" 
              alt="Fósiles Urbanos" 
              className="h-20 w-20 object-contain rounded-2xl"
            />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            Únete al proyecto
          </h1>
          <p className="text-earth-200">
            Crea tu cuenta para comenzar a contribuir
          </p>
        </div>

        {/* Register card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6 flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* First Name field */}
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Nombre
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="text"
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-stone-200 focus:border-nature-500 focus:ring-2 focus:ring-nature-200 transition-all outline-none text-stone-900 placeholder-stone-400"
                  placeholder="Juan"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Last Name field */}
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Apellido
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="text"
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-stone-200 focus:border-nature-500 focus:ring-2 focus:ring-nature-200 transition-all outline-none text-stone-900 placeholder-stone-400"
                  placeholder="Pérez"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Birth Date field */}
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Fecha de Nacimiento
              </label>
              <div className="relative">
                <Calendar className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="date"
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-stone-200 focus:border-nature-500 focus:ring-2 focus:ring-nature-200 transition-all outline-none text-stone-900 placeholder-stone-400"
                  value={formData.birthDate}
                  onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                />
              </div>
            </div>

            {/* Phone field */}
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Teléfono (opcional)
              </label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="tel"
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-stone-200 focus:border-nature-500 focus:ring-2 focus:ring-nature-200 transition-all outline-none text-stone-900 placeholder-stone-400"
                  placeholder="+54 11 1234-5678"
                  value={formData.phone}
                  onChange={(e) => {
                    setFormData({ ...formData, phone: e.target.value });
                    validatePhone(e.target.value);
                  }}
                  maxLength={20}
                />
              </div>
              {phoneError && (
                <p className="text-red-600 text-xs mt-1">{phoneError}</p>
              )}
            </div>

            {/* Email field */}
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="email"
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-stone-200 focus:border-nature-500 focus:ring-2 focus:ring-nature-200 transition-all outline-none text-stone-900 placeholder-stone-400"
                  placeholder="tu@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Password field */}
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="w-full pl-12 pr-12 py-3 rounded-xl border border-stone-200 focus:border-nature-500 focus:ring-2 focus:ring-nature-200 transition-all outline-none text-stone-900 placeholder-stone-400"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {/* Password requirements */}
              <div className="mt-2 space-y-1">
                <p className="text-xs text-stone-500">La contraseña debe cumplir:</p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className={formData.password.length >= 8 ? 'text-green-600' : 'text-stone-400'}>
                    {formData.password.length >= 8 ? '✓' : '○'} Mínimo 8 caracteres
                  </span>
                  <span className={/[A-Z]/.test(formData.password) ? 'text-green-600' : 'text-stone-400'}>
                    {/[A-Z]/.test(formData.password) ? '✓' : '○'} Una mayúscula
                  </span>
                  <span className={/[a-z]/.test(formData.password) ? 'text-green-600' : 'text-stone-400'}>
                    {/[a-z]/.test(formData.password) ? '✓' : '○'} Una minúscula
                  </span>
                  <span className={/[0-9]/.test(formData.password) ? 'text-green-600' : 'text-stone-400'}>
                    {/[0-9]/.test(formData.password) ? '✓' : '○'} Un número
                  </span>
                </div>
              </div>
            </div>

            {/* Confirm Password field */}
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Confirmar Contraseña
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="w-full pl-12 pr-12 py-3 rounded-xl border border-stone-200 focus:border-nature-500 focus:ring-2 focus:ring-nature-200 transition-all outline-none text-stone-900 placeholder-stone-400"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-gradient-to-r from-nature-600 to-nature-700 hover:from-nature-700 hover:to-nature-800 text-white rounded-xl font-semibold transition-all hover:shadow-lg hover:shadow-nature-500/25 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Registrando...
                </>
              ) : (
                <>
                  Crear Cuenta
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="mt-6 mb-6 flex items-center">
            <div className="flex-1 border-t border-stone-200" />
            <span className="px-4 text-sm text-stone-400">o</span>
            <div className="flex-1 border-t border-stone-200" />
          </div>

          {/* Login link */}
          <div className="text-center">
            <p className="text-stone-600">
              ¿Ya tienes cuenta?{' '}
              <Link to="/login" className="text-nature-600 hover:text-nature-700 font-semibold inline-flex items-center gap-1">
                Inicia Sesión
                <Sparkles className="w-4 h-4" />
              </Link>
            </p>
          </div>
        </div>

        {/* Back to home */}
        <div className="text-center mt-6">
          <Link to="/" className="text-white/70 hover:text-white text-sm transition-colors inline-flex items-center gap-1">
            <ArrowRight className="w-4 h-4 rotate-180" />
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  );
};
