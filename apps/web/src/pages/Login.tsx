import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '@/stores/authStore';
import { Key } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Login() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data: any) => {
    try {
      await login(data.email, data.password);
      toast.success('Bienvenido!');
      const { user } = useAuthStore.getState();
      if (user?.role === 'admin') {
        navigate('/');
      } else {
        navigate('/select-event');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Error al iniciar sesión');
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Iniciar Sesión</h2>
      <p className="mt-2 text-sm text-stone-600 dark:text-neutral-400">
        ¿No tenés cuenta?{' '}
        <Link to="/register" className="text-cubo-orange hover:underline">
          Registrate aquí
        </Link>
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="input"
            {...register('email', { required: 'El email es requerido' })}
          />
          {errors.email && (
            <p className="mt-1 text-xs text-red-600">{errors.email.message as string}</p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="label">
            Contraseña
          </label>
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            className="input"
            {...register('password', { required: 'La contraseña es requerida' })}
          />
          {errors.password && (
            <p className="mt-1 text-xs text-red-600">{errors.password.message as string}</p>
          )}
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-stone-300 dark:border-neutral-700 text-cubo-orange focus:ring-cubo-orange"
              onChange={(e) => setShowPassword(e.target.checked)}
            />
            <span className="text-sm text-stone-600 dark:text-neutral-400">Mostrar contraseña</span>
          </label>
          <a href="#" className="text-sm text-cubo-orange hover:underline">
            ¿Olvidaste tu contraseña?
          </a>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="btn btn-primary w-full"
        >
          {isLoading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
        </button>
      </form>

      <div className="mt-4 text-center">
        <Link
          to="/pin-login"
          className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-neutral-400 hover:text-cubo-orange"
        >
          <Key className="h-4 w-4" />
          Acceso rápido con PIN
        </Link>
      </div>
    </div>
  );
}
