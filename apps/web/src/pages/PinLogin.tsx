import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { ArrowLeft, User } from 'lucide-react';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'cubo_pin_user';

export default function PinLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(() => localStorage.getItem(STORAGE_KEY) || '');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState<'email' | 'pin'>(email ? 'pin' : 'email');

  const loginMutation = useMutation({
    mutationFn: (data: { email: string; pin: string }) =>
      api.post('/auth/login-pin', data),
    onSuccess: (response) => {
      const { user, business, token } = response.data.data;
      localStorage.setItem('token', token);
      localStorage.setItem(STORAGE_KEY, email);
      useAuthStore.setState({
        user,
        business,
        token,
        isAuthenticated: true,
        isLoading: false,
      });
      toast.success(`Bienvenido, ${user.name}!`);
      if (user.role === 'admin') {
        navigate('/');
      } else {
        navigate('/select-event');
      }
    },
    onError: (error: any) => {
      const msg = error.response?.data?.error || 'PIN incorrecto';
      setError(msg);
      toast.error(msg);
      setPin('');
    },
  });

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Ingresá tu email');
      return;
    }
    setError('');
    setStep('pin');
  };

  const handlePinInput = (digit: string) => {
    if (pin.length >= 4 || loginMutation.isPending) return;
    const newPin = pin + digit;
    setPin(newPin);
    setError('');

    if (newPin.length === 4) {
      loginMutation.mutate({ email: email.trim(), pin: newPin });
    }
  };

  const handlePinDelete = () => {
    if (loginMutation.isPending) return;
    setPin(pin.slice(0, -1));
    setError('');
  };

  const handleClearUser = () => {
    localStorage.removeItem(STORAGE_KEY);
    setEmail('');
    setStep('email');
    setPin('');
    setError('');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-cubo-orange to-mustard-600 p-4">
      <div className="w-full max-w-md">
        <button
          onClick={() => navigate('/login')}
          className="mb-6 flex items-center gap-2 text-white/80 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al login
        </button>

        <div className="rounded-2xl bg-white dark:bg-neutral-900 p-8 shadow-2xl">
          <h1 className="mb-2 text-center text-2xl font-bold text-stone-900 dark:text-neutral-50">
            Acceso rápido con PIN
          </h1>
          <p className="mb-6 text-center text-sm text-stone-500 dark:text-neutral-400">
            {step === 'email' ? 'Ingresá tu email' : 'Ingresá tu PIN de 4 dígitos'}
          </p>

          {step === 'email' ? (
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  placeholder="tu@email.com"
                  className="input pl-10"
                  autoFocus
                />
              </div>
              {error && (
                <p className="text-center text-sm font-medium text-red-500 bg-red-50 rounded-lg p-2">{error}</p>
              )}
              <button type="submit" className="btn btn-primary w-full">
                Continuar
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-3 rounded-xl bg-stone-50 dark:bg-neutral-800 px-4 py-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cubo-orange text-white font-bold">
                    {email.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-medium text-stone-900 dark:text-neutral-50">{email}</span>
                </div>
                <button
                  onClick={handleClearUser}
                  className="text-xs text-stone-400 hover:text-stone-600 dark:text-neutral-400"
                >
                  Usar otra cuenta
                </button>
              </div>

              <div className="flex justify-center gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`h-14 w-14 rounded-xl border-2 flex items-center justify-center text-2xl font-bold transition-all ${
                      i < pin.length
                        ? 'border-cubo-orange bg-cubo-orange text-white scale-110'
                        : 'border-stone-200 dark:border-neutral-800 bg-stone-50 dark:bg-neutral-800'
                    }`}
                  >
                    {i < pin.length ? '•' : ''}
                  </div>
                ))}
              </div>

              {error && (
                <p className="text-center text-sm font-medium text-red-500 bg-red-50 rounded-lg p-2">{error}</p>
              )}

              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                  <button
                    key={digit}
                    onClick={() => handlePinInput(String(digit))}
                    disabled={loginMutation.isPending}
                    className="flex h-14 items-center justify-center rounded-xl bg-stone-100 dark:bg-neutral-800 text-xl font-bold text-stone-800 dark:text-neutral-200 transition-colors hover:bg-stone-200 dark:bg-neutral-700 active:bg-stone-300 dark:active:bg-[#3a3a40] disabled:opacity-50"
                  >
                    {digit}
                  </button>
                ))}
                <div />
                <button
                  onClick={() => handlePinInput('0')}
                  disabled={loginMutation.isPending}
                  className="flex h-14 items-center justify-center rounded-xl bg-stone-100 dark:bg-neutral-800 text-xl font-bold text-stone-800 dark:text-neutral-200 transition-colors hover:bg-stone-200 dark:bg-neutral-700 disabled:opacity-50"
                >
                  0
                </button>
                <button
                  onClick={handlePinDelete}
                  disabled={loginMutation.isPending}
                  className="flex h-14 items-center justify-center rounded-xl bg-red-50 text-red-500 text-xl transition-colors hover:bg-red-100 disabled:opacity-50"
                >
                  ⌫
                </button>
              </div>

              {loginMutation.isPending && (
                <div className="flex justify-center">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-cubo-orange border-t-transparent" />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
