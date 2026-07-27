import { ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { clsx } from 'clsx';

interface FilterOption {
  label: string;
  value: string;
}

interface FilterBarProps {
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
  };
  filters?: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: FilterOption[];
  }[];
  dateRange?: {
    start: string;
    end: string;
    onStartChange: (value: string) => void;
    onEndChange: (value: string) => void;
  };
  children?: ReactNode;
  className?: string;
}

export default function FilterBar({
  search,
  filters,
  dateRange,
  children,
  className,
}: FilterBarProps) {
  return (
    <div className={clsx('flex flex-col gap-3 sm:flex-row sm:items-center', className)}>
      {search && (
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400 dark:text-neutral-500" />
          <input
            type="text"
            placeholder={search.placeholder || 'Buscar...'}
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
            className="input pl-10"
          />
          {search.value && (
            <button
              onClick={() => search.onChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-neutral-300"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {filters?.map((filter) => (
        <select
          key={filter.label}
          value={filter.value}
          onChange={(e) => filter.onChange(e.target.value)}
          className="input w-full sm:w-auto"
        >
          <option value="">{filter.label}</option>
          {filter.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ))}

      {dateRange && (
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => dateRange.onStartChange(e.target.value)}
            className="input"
          />
          <span className="text-stone-500 dark:text-neutral-400">a</span>
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => dateRange.onEndChange(e.target.value)}
            className="input"
          />
        </div>
      )}

      {children}
    </div>
  );
}
