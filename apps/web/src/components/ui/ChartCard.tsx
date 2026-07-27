import { ReactNode } from 'react';
import { Download } from 'lucide-react';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  actions?: {
    label: string;
    onClick: () => void;
    icon?: ReactNode;
  }[];
  className?: string;
  height?: number;
}

export default function ChartCard({
  title,
  subtitle,
  children,
  actions,
  className,
  height = 300,
}: ChartCardProps) {
  return (
    <div className={`card ${className}`}>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-stone-900 dark:text-neutral-50">{title}</h3>
          {subtitle && <p className="text-sm text-stone-500 dark:text-neutral-400">{subtitle}</p>}
        </div>
        {actions && (
          <div className="flex gap-2">
            {actions.map((action, index) => (
              <button
                key={index}
                onClick={action.onClick}
                className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 dark:hover:bg-neutral-800 hover:text-stone-600 dark:hover:text-neutral-300"
                title={action.label}
              >
                {action.icon || <Download className="h-4 w-4" />}
              </button>
            ))}
          </div>
        )}
      </div>
      <div style={{ height }} className="w-full">
        {children}
      </div>
    </div>
  );
}
