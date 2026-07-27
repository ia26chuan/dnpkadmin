import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { tasksApi } from '@/lib/api';
import { ClipboardCheck, History, Lock, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';
import { io } from 'socket.io-client';
import TaskItem from '@/components/tasks/TaskItem';
import TaskProgressBar from '@/components/tasks/TaskProgressBar';
import TaskProfileCard from '@/components/tasks/TaskProfileCard';
import TaskSuccessScreen from '@/components/tasks/TaskSuccessScreen';

type Tab = 'tasks' | 'history';

interface TaskData {
  date: string;
  groups: {
    id: string;
    name: string;
    tasks: {
      id: string;
      text: string;
      type: 'ENTRADA' | 'SALIDA';
      order: number;
      completed: boolean;
      completedAt: string | null;
    }[];
  }[];
  totalTasks: number;
  completedTasks: number;
  percentage: number;
}

interface HistoryDay {
  date: string;
  total: number;
  completed: number;
  percentage: number;
  tasks: {
    id: string;
    taskId: string;
    taskText: string;
    taskType: string;
    groupName: string;
    completed: boolean;
    completedAt: string | null;
  }[];
}

export default function Tasks() {
  const { user, business } = useAuthStore();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('tasks');
  const [showSuccess, setShowSuccess] = useState(false);

  const { data: taskData, isLoading: loadingTasks } = useQuery<TaskData>({
    queryKey: ['my-tasks'],
    queryFn: tasksApi.getMyTasks,
  });

  const { data: historyData, isLoading: loadingHistory } = useQuery<HistoryDay[]>({
    queryKey: ['tasks-history'],
    queryFn: tasksApi.getMyHistory,
    enabled: tab === 'history',
  });

  const toggleMutation = useMutation({
    mutationFn: tasksApi.toggleTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    },
  });

  useEffect(() => {
    const socket = io(import.meta.env.VITE_API_URL || window.location.origin, { path: '/socket.io' });
    socket.emit('join:tasks', business?.id);
    socket.on('task:updated', () => {
      queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    });
    return () => {
      socket.off('task:updated');
      socket.disconnect();
    };
  }, [business?.id, queryClient]);

  useEffect(() => {
    if (taskData && taskData.percentage === 100 && taskData.totalTasks > 0) {
      setShowSuccess(true);
    }
  }, [taskData]);

  const entradaTasks = taskData?.groups.flatMap((g) => g.tasks.filter((t) => t.type === 'ENTRADA')) ?? [];
  const salidaTasks = taskData?.groups.flatMap((g) => g.tasks.filter((t) => t.type === 'SALIDA')) ?? [];
  const allEntradaCompleted = entradaTasks.length > 0 && entradaTasks.every((t) => t.completed);

  if (loadingTasks) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-cubo-orange" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {showSuccess && taskData && (
        <TaskSuccessScreen
          totalTasks={taskData.totalTasks}
          onDismiss={() => setShowSuccess(false)}
        />
      )}

      <TaskProfileCard
        name={user?.name ?? ''}
        avatar={user?.avatar}
      />

      {taskData && (
        <TaskProgressBar
          percentage={taskData.percentage}
          total={taskData.totalTasks}
          completed={taskData.completedTasks}
        />
      )}

      <div className="flex gap-2">
        <button
          onClick={() => setTab('tasks')}
          className={clsx(
            'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors',
            tab === 'tasks'
              ? 'bg-cubo-orange text-white'
              : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700'
          )}
        >
          <ClipboardCheck className="h-4 w-4" />
          Mis Tareas
        </button>
        <button
          onClick={() => setTab('history')}
          className={clsx(
            'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors',
            tab === 'history'
              ? 'bg-cubo-orange text-white'
              : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700'
          )}
        >
          <History className="h-4 w-4" />
          Historial
        </button>
      </div>

      {tab === 'tasks' && (
        <div className="space-y-6">
          {entradaTasks.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-stone-700 dark:text-neutral-300 uppercase tracking-wider">
                Tareas de Ingreso
              </h3>
              <div className="space-y-2">
                {entradaTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    id={task.id}
                    text={task.text}
                    type={task.type}
                    completed={task.completed}
                    onToggle={(id) => toggleMutation.mutate(id)}
                    disabled={toggleMutation.isPending}
                  />
                ))}
              </div>
            </div>
          )}

          {salidaTasks.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-stone-700 dark:text-neutral-300 uppercase tracking-wider">
                Tareas de Egreso
              </h3>
              {allEntradaCompleted ? (
                <div className="space-y-2">
                  {salidaTasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      id={task.id}
                      text={task.text}
                      type={task.type}
                      completed={task.completed}
                      onToggle={(id) => toggleMutation.mutate(id)}
                      disabled={toggleMutation.isPending}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border-2 border-dashed border-stone-200 dark:border-neutral-700 p-6 text-center">
                  <Lock className="h-8 w-8 text-stone-300 dark:text-neutral-600 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-stone-500 dark:text-neutral-400">
                      Completa todas las tareas de ingreso para habilitar las de egreso
                    </p>
                    <p className="text-xs text-stone-400 dark:text-neutral-500 mt-1">
                      {entradaTasks.filter((t) => !t.completed).length} tareas de ingreso pendientes
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {taskData && taskData.totalTasks === 0 && (
            <div className="text-center py-12">
              <ClipboardCheck className="h-12 w-12 text-stone-300 dark:text-neutral-600 mx-auto mb-4" />
              <p className="text-stone-500 dark:text-neutral-400">
                No tenés tareas asignadas para hoy
              </p>
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-4">
          {loadingHistory ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="h-6 w-6 animate-spin text-cubo-orange" />
            </div>
          ) : historyData && historyData.length > 0 ? (
            historyData.map((day) => (
              <HistoryDayCard key={day.date} day={day} />
            ))
          ) : (
            <div className="text-center py-12">
              <History className="h-12 w-12 text-stone-300 dark:text-neutral-600 mx-auto mb-4" />
              <p className="text-stone-500 dark:text-neutral-400">
                Sin historial reciente
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function HistoryDayCard({ day }: { day: HistoryDay }) {
  const [expanded, setExpanded] = useState(false);

  const formattedDate = new Date(day.date + 'T12:00:00').toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="card p-0 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-stone-50 dark:hover:bg-neutral-800/50 transition-colors"
      >
        <div className="text-left">
          <p className="font-medium text-stone-900 dark:text-neutral-100 capitalize">
            {formattedDate}
          </p>
          <p className="text-sm text-stone-500 dark:text-neutral-400">
            {day.completed}/{day.total} tareas ({day.percentage}%)
          </p>
        </div>
        <div
          className={clsx(
            'h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold',
            day.percentage === 100
              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
              : day.percentage > 0
              ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
              : 'bg-stone-100 text-stone-500 dark:bg-neutral-800 dark:text-neutral-400'
          )}
        >
          {day.percentage}%
        </div>
      </button>

      {expanded && (
        <div className="border-t border-stone-200 dark:border-neutral-700 p-4 space-y-1.5">
          {day.tasks.map((task) => (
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
                <span className="text-green-500">&#10003;</span>
              ) : (
                <span className="text-stone-300 dark:text-neutral-600">&#10007;</span>
              )}
              <span
                className={clsx(
                  'flex-1',
                  task.completed
                    ? 'text-green-700 dark:text-green-300'
                    : 'text-stone-500 dark:text-neutral-400'
                )}
              >
                {task.taskText}
              </span>
              <span className="text-xs text-stone-400 dark:text-neutral-500">
                {task.groupName}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
