import { Check } from 'lucide-react';
import { clsx } from 'clsx';

interface TaskItemProps {
  id: string;
  text: string;
  type: 'ENTRADA' | 'SALIDA';
  completed: boolean;
  onToggle: (id: string) => void;
  disabled?: boolean;
}

export default function TaskItem({ id, text, type, completed, onToggle, disabled }: TaskItemProps) {
  return (
    <button
      onClick={() => !disabled && onToggle(id)}
      disabled={disabled}
      className={clsx(
        'w-full flex items-center gap-3 rounded-xl p-4 text-left transition-all duration-200 border',
        completed
          ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800'
          : 'bg-white border-stone-200 hover:border-cubo-orange/50 dark:bg-neutral-900 dark:border-neutral-700 dark:hover:border-cubo-orange/50',
        disabled && 'opacity-50 cursor-not-allowed',
        !disabled && !completed && 'cursor-pointer hover:shadow-sm'
      )}
    >
      <div
        className={clsx(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all',
          completed
            ? 'border-green-500 bg-green-500 text-white'
            : 'border-stone-300 dark:border-neutral-600'
        )}
      >
        {completed && <Check className="h-3.5 w-3.5" />}
      </div>
      <span
        className={clsx(
          'flex-1 text-sm font-medium',
          completed
            ? 'text-green-700 dark:text-green-300 line-through'
            : 'text-stone-800 dark:text-neutral-200'
        )}
      >
        {text}
      </span>
      <span
        className={clsx(
          'text-xs font-medium px-2 py-0.5 rounded-full',
          type === 'ENTRADA'
            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
            : 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300'
        )}
      >
        {type === 'ENTRADA' ? 'Ingreso' : 'Egreso'}
      </span>
    </button>
  );
}
