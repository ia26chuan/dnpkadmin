import { CalendarDays, User } from 'lucide-react';

interface TaskProfileCardProps {
  name: string;
  avatar?: string | null;
  date?: string;
}

export default function TaskProfileCard({ name, avatar, date }: TaskProfileCardProps) {
  const formattedDate = date || new Date().toLocaleDateString('es-AR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="card flex items-center gap-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cubo-orange text-white text-xl font-bold shrink-0">
        {avatar ? (
          <img src={avatar} alt={name} className="h-14 w-14 rounded-full object-cover" />
        ) : (
          name.charAt(0).toUpperCase()
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-stone-400 dark:text-neutral-500" />
          <h2 className="text-lg font-bold text-stone-900 dark:text-neutral-50 truncate">
            {name}
          </h2>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <CalendarDays className="h-3.5 w-3.5 text-stone-400 dark:text-neutral-500" />
          <p className="text-sm text-stone-500 dark:text-neutral-400 capitalize">
            {formattedDate}
          </p>
        </div>
      </div>
    </div>
  );
}
