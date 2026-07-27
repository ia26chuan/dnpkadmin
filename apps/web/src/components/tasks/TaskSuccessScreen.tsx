import { PartyPopper, CheckCircle } from 'lucide-react';

interface TaskSuccessScreenProps {
  totalTasks: number;
  onDismiss: () => void;
}

export default function TaskSuccessScreen({ totalTasks, onDismiss }: TaskSuccessScreenProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-50 dark:bg-neutral-950">
      <div className="text-center space-y-6 p-8 animate-in fade-in zoom-in duration-500">
        <div className="flex justify-center">
          <div className="relative">
            <div className="h-24 w-24 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center animate-bounce">
              <PartyPopper className="h-12 w-12 text-green-600 dark:text-green-400" />
            </div>
            <div className="absolute -top-1 -right-1 h-8 w-8 rounded-full bg-green-500 flex items-center justify-center">
              <CheckCircle className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-3xl font-bold text-stone-900 dark:text-neutral-50">
            ¡Jornada completada!
          </h2>
          <p className="text-stone-500 dark:text-neutral-400">
            Completaste todas las {totalTasks} tareas del día
          </p>
        </div>

        <div className="flex justify-center gap-1">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-2 w-2 rounded-full bg-green-500"
              style={{ animationDelay: `${i * 0.1}s` }}
            />
          ))}
        </div>

        <button onClick={onDismiss} className="btn btn-primary px-8">
          Cerrar
        </button>
      </div>
    </div>
  );
}
