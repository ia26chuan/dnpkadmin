import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '@/stores/authStore';
import toast from 'react-hot-toast';

export default function Register() {
  const navigate = useNavigate();
  const { register: registerUser, isLoading } = useAuthStore();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const password = watch('password');

  const onSubmit = async (data: any) => {
    try {
      await registerUser(data);
      toast.success('Cuenta creada exitosamente!');
      navigate('/');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Error al crear cuenta');
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Crear Cuenta</h2>
      <p className="mt-2 text-sm text-stone-600 dark:text-neutral-400">
        ¿Ya tenés cuenta?{' '}
        <Link to="/login" className="text-cubo-orange hover:underline">
          Iniciá sesión
        </Link>
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
        <div>
          <label htmlFor="businessName" className="label">
            Nombre del Negocio
          </label>
          <input
            id="businessName"
            type="text"
            className="input"
            {...register('businessName', {
              required: 'El nombre del negocio es requerido',
            })}
          />
          {errors.businessName && (
            <p className="mt-1 text-xs text-red-600">
              {errors.businessName.message as string}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="name" className="label">
            Tu Nombre
          </label>
          <input
            id="name"
            type="text"
            className="input"
            {...register('name', { required: 'El nombre es requerido' })}
          />
          {errors.name && (
            <p className="mt-1 text-xs text-red-600">{errors.name.message as string}</p>
          )}
        </div>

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
          <label htmlFor="phone" className="label">
            Teléfono (opcional)
          </label>
          <input
            id="phone"
            type="tel"
            className="input"
            {...register('phone')}
          />
        </div>

        <div>
          <label htmlFor="password" className="label">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className="input"
            {...register('password', {
              required: 'La contraseña es requerida',
              minLength: {
                value: 6,
                message: 'La contraseña debe tener al menos 6 caracteres',
              },
            })}
          />
          {errors.password && (
            <p className="mt-1 text-xs text-red-600">
              {errors.password.message as string}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="confirmPassword" className="label">
            Confirmar Contraseña
          </label>
          <input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            className="input"
            {...register('confirmPassword', {
              required: 'Confirmá tu contraseña',
              validate: (value) =>
                value === password || 'Las contraseñas no coinciden',
            })}
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-red-600">
              {errors.confirmPassword.message as string}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="btn btn-primary w-full"
        >
          {isLoading ? 'Creando cuenta...' : 'Crear Cuenta'}
        </button>
      </form>
    </div>
  );
}
