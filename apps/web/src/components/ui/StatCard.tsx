import { ReactNode } from 'react';
import { clsx } from 'clsx';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: 'green' | 'blue' | 'purple' | 'orange' | 'red' | 'gray';
  className?: string;
}

const colorClasses = {
  green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  orange: 'bg-mustard-100 text-mustard-600 dark:bg-mustard-900/30 dark:text-mustard-400',
  red: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
  gray: 'bg-stone-100 text-stone-600 dark:bg-neutral-800 dark:text-neutral-400',
};

export default function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  color = 'orange',
  className,
}: StatCardProps) {
  return (
    <div className={clsx('stat-card hover:shadow-md transition-all duration-200', className)}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-stone-500 dark:text-neutral-400">{title}</p>
          <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-neutral-50">{value}</p>
          {subtitle && (
            <p className="mt-1 text-xs text-stone-500 dark:text-neutral-400">{subtitle}</p>
          )}
          {trend && (
            <div
              className={clsx(
                'mt-2 flex items-center gap-1 text-xs font-medium',
                trend.isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              )}
            >
              {trend.isPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              <span>
                {trend.isPositive ? '+' : ''}
                {trend.value}% vs período anterior
              </span>
            </div>
          )}
        </div>
        <div
          className={clsx(
            'rounded-xl p-3 transition-transform group-hover:scale-110',
            colorClasses[color]
          )}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
