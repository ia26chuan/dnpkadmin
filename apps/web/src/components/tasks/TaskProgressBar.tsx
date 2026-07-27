import { clsx } from 'clsx';

interface TaskProgressBarProps {
  percentage: number;
  total: number;
  completed: number;
  className?: string;
}

export default function TaskProgressBar({ percentage, total, completed, className }: TaskProgressBarProps) {
  return (
    <div className={clsx('space-y-2', className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-stone-700 dark:text-neutral-300">
          Progreso diario
        </span>
        <span className="font-bold text-stone-900 dark:text-neutral-100">
          {completed}/{total}
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-neutral-700">
        <div
          className={clsx(
            'h-full rounded-full transition-all duration-500 ease-out',
            percentage === 100
              ? 'bg-green-500'
              : 'bg-gradient-to-r from-cubo-orange to-green-500'
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <p className="text-xs text-stone-500 dark:text-neutral-400 text-right">
        {percentage}% completado
      </p>
    </div>
  );
}
