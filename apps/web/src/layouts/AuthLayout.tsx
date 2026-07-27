import { ReactNode } from 'react';
import { useThemeStore } from '@/stores/themeStore';
import { Sun, Moon } from 'lucide-react';

interface AuthLayoutProps {
  children: ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  const { isDark, toggleTheme } = useThemeStore();

  return (
    <div className="flex min-h-screen bg-stone-100 dark:bg-neutral-950">
      {/* Left side - Branding */}
      <div className="hidden w-1/2 bg-cubo-orange lg:flex lg:flex-col lg:items-center lg:justify-center">
        <div className="text-center text-white">
          <h1 className="text-5xl font-bold">Cubo</h1>
          <p className="mt-4 text-xl text-mustard-100">Entornos Unificados</p>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="flex w-full items-center justify-center lg:w-1/2">
        <div className="w-full max-w-md px-8">
          <div className="mb-8 text-center lg:hidden">
            <h1 className="text-3xl font-bold text-cubo-orange">Cubo</h1>
          </div>
          <button
            onClick={toggleTheme}
            className="absolute top-4 right-4 rounded-lg bg-stone-200 dark:bg-neutral-800 p-2 text-stone-600 dark:text-neutral-300 hover:bg-stone-300 dark:hover:bg-neutral-700 transition-colors"
            title={isDark ? 'Modo claro' : 'Modo oscuro'}
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          {children}
        </div>
      </div>
    </div>
  );
}
