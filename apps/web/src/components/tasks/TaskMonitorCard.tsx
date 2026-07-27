import { CheckCircle, Clock, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { clsx } from 'clsx';
import { useState } from 'react';

interface TaskMonitorUser {
  id: string;
  name: string;
  avatar?: string | null;
  role: string;
  groups: string[];
  totalTasks: number;
  completedTasks: number;
  percentage: number;
  status: 'not-started' | 'in-progress' | 'complete';
  entrada: { total: number; completed: number };
  salida: { total: number; completed: number };
  tasks: {
    id: string;
    text: string;
    type: string;
    groupName: string;
    completed: boolean;
    completedAt: string | null;
  }[];
}

interface TaskMonitorCardProps {
  user: TaskMonitorUser;
  onReset?: (userId: string) => void;
}

const statusConfig = {
  'not-started': {
    label: 'Sin iniciar',
    icon: XCircle,
    className: 'bg-stone-100 text-stone-600 dark:bg-neutral-800 dark:text-neutral-400',
  },
  'in-progress': {
    label: 'En progreso',
    icon: Clock,
    className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  },
  complete: {
    label: 'Completo',
    icon: CheckCircle,
    className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  },
};

export default function TaskMonitorCard({ user, onReset }: TaskMonitorCardProps) {
  const [expanded, setExpanded] = useState(false);
  const config = statusConfig[user.status];
  const StatusIcon = config.icon;

  return (
    <div className="card p-0 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 p-4 hover:bg-stone-50 dark:hover:bg-neutral-800/50 transition-colors"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cubo-orange text-white font-bold text-sm shrink-0">
          {user.avatar ? (
            <img src={user.avatar} alt={user.name} className="h-10 w-10 rounded-full object-cover" />
          ) : (
            user.name.charAt(0).toUpperCase()
          )}
        </div>
        <div className="flex-1 text-left min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-stone-900 dark:text-neutral-100 truncate">
              {user.name}
            </p>
            <span className={clsx('text-xs px-2 py-0.5 rounded-full font-medium', config.className)}>
              <StatusIcon className="h-3 w-3 inline mr-1" />
              {config.label}
            </span>
          </div>
          <p className="text-xs text-stone-500 dark:text-neutral-400 mt-0.5">
            {user.groups.join(', ')} - {user.completedTasks}/{user.totalTasks} tareas ({user.percentage}%)
          </p>
        </div>
        {expanded ? (
          <ChevronUp className="h-5 w-5 text-stone-400 shrink-0" />
        ) : (
          <ChevronDown className="h-5 w-5 text-stone-400 shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-stone-200 dark:border-neutral-700 p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-stone-50 dark:bg-neutral-800 p-3">
              <p className="text-stone-500 dark:text-neutral-400 text-xs">Entrada</p>
              <p className="font-bold text-stone-900 dark:text-neutral-100">
                {user.entrada.completed}/{user.entrada.total}
              </p>
            </div>
            <div className="rounded-lg bg-stone-50 dark:bg-neutral-800 p-3">
              <p className="text-stone-500 dark:text-neutral-400 text-xs">Salida</p>
              <p className="font-bold text-stone-900 dark:text-neutral-100">
                {user.salida.completed}/{user.salida.total}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            {user.tasks.map((task) => (
              <div
                key={task.id}
                className={clsx(
                  'flex items-center gap-2 text-sm p-2 rounded-lg',
                  task.completed
                    ? 'bg-green-50 dark:bg-green-900/20'
                    : 'bg-stone-50 dark:bg-neutral-800'
                )}
              >
                {task.completed ? (
                  <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-stone-300 dark:text-neutral-600 shrink-0" />
                )}
                <span
                  className={clsx(
                    'flex-1',
                    task.completed
                      ? 'text-green-700 dark:text-green-300'
                      : 'text-stone-600 dark:text-neutral-400'
                  )}
                >
                  {task.text}
                </span>
                <span className="text-xs text-stone-400 dark:text-neutral-500 shrink-0">
                  {task.groupName}
                </span>
                {task.completedAt && (
                  <span className="text-xs text-stone-400 dark:text-neutral-500 shrink-0">
                    {new Date(task.completedAt).toLocaleTimeString('es-AR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
              </div>
            ))}
          </div>

          {onReset && user.status !== 'not-started' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onReset(user.id);
              }}
              className="btn btn-secondary text-xs w-full"
            >
              Reiniciar tareas del día
            </button>
          )}
        </div>
      )}
    </div>
  );
}
