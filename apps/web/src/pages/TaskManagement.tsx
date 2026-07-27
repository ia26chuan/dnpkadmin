import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from '@/lib/api';
import {
  LayoutDashboard,
  FolderOpen,
  Users,
  History,
  Plus,
  Trash2,
  Pencil,
  Loader2,
  X,
  Save,
} from 'lucide-react';
import { clsx } from 'clsx';
import TaskMonitorCard from '@/components/tasks/TaskMonitorCard';

type Tab = 'monitor' | 'groups' | 'employees' | 'history';

interface TaskGroup {
  id: string;
  name: string;
  tasks: { id: string; text: string; type: string; order: number }[];
  _count: { userGroups: number; tasks: number };
}

interface MonitorUser {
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

interface Employee {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
  role: { id: string; name: string };
  groups: { id: string; name: string }[];
  todayStats: { totalTasks: number; completedTasks: number; percentage: number };
}

export default function TaskManagement() {
  const [tab, setTab] = useState<Tab>('monitor');
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">
          Gestión de Tareas
        </h1>
        <p className="text-sm text-stone-500 dark:text-neutral-400">
          Administra las tareas diarias del equipo
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {([
          { key: 'monitor', label: 'Monitoreo', icon: LayoutDashboard },
          { key: 'groups', label: 'Grupos', icon: FolderOpen },
          { key: 'employees', label: 'Empleados', icon: Users },
          { key: 'history', label: 'Historial', icon: History },
        ] as const).map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={clsx(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
              tab === item.key
                ? 'bg-cubo-orange text-white'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700'
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'monitor' && (
        <MonitorTab selectedDate={selectedDate} setSelectedDate={setSelectedDate} />
      )}
      {tab === 'groups' && <GroupsTab />}
      {tab === 'employees' && <EmployeesTab />}
      {tab === 'history' && <HistoryTab />}
    </div>
  );
}

function MonitorTab({
  selectedDate,
  setSelectedDate,
}: {
  selectedDate: string;
  setSelectedDate: (d: string) => void;
}) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<MonitorUser[]>({
    queryKey: ['tasks-monitor', selectedDate],
    queryFn: () =>
      selectedDate === new Date().toISOString().split('T')[0]
        ? tasksApi.getMonitor()
        : tasksApi.getMonitorByDate(selectedDate).then((d: any) => d.users),
  });

  const resetMutation = useMutation({
    mutationFn: tasksApi.resetUserTasks,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks-monitor'] });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-stone-700 dark:text-neutral-300">
          Fecha:
        </label>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="input max-w-xs"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="h-6 w-6 animate-spin text-cubo-orange" />
        </div>
      ) : data && data.length > 0 ? (
        <div className="space-y-3">
          {data.map((user) => (
            <TaskMonitorCard
              key={user.id}
              user={user}
              onReset={(userId) => resetMutation.mutate(userId)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Users className="h-12 w-12 text-stone-300 dark:text-neutral-600 mx-auto mb-4" />
          <p className="text-stone-500 dark:text-neutral-400">
            Sin datos para esta fecha
          </p>
        </div>
      )}
    </div>
  );
}

function GroupsTab() {
  const queryClient = useQueryClient();
  const [newGroupName, setNewGroupName] = useState('');
  const [editingGroup, setEditingGroup] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskType, setNewTaskType] = useState<'ENTRADA' | 'SALIDA'>('ENTRADA');

  const { data: groups, isLoading } = useQuery<TaskGroup[]>({
    queryKey: ['task-groups'],
    queryFn: tasksApi.getGroups,
  });

  const createGroupMutation = useMutation({
    mutationFn: tasksApi.createGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-groups'] });
      setNewGroupName('');
    },
  });

  const updateGroupMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      tasksApi.updateGroup(id, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-groups'] });
      setEditingGroup(null);
    },
  });

  const deleteGroupMutation = useMutation({
    mutationFn: tasksApi.deleteGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-groups'] });
      if (selectedGroupId) setSelectedGroupId(null);
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: ({ groupId, data }: { groupId: string; data: any }) =>
      tasksApi.createTask(groupId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-groups'] });
      setNewTaskText('');
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: tasksApi.deleteTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-groups'] });
    },
  });

  const selectedGroup = groups?.find((g) => g.id === selectedGroupId);

  return (
    <div className="space-y-6">
      <div className="card space-y-4">
        <h3 className="font-semibold text-stone-900 dark:text-neutral-100">
          Crear Grupo
        </h3>
        <div className="flex gap-2">
          <input
            type="text"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="Nombre del grupo (ej: COCINA)"
            className="input flex-1"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newGroupName.trim()) {
                createGroupMutation.mutate({ name: newGroupName.trim() });
              }
            }}
          />
          <button
            onClick={() => {
              if (newGroupName.trim()) {
                createGroupMutation.mutate({ name: newGroupName.trim() });
              }
            }}
            disabled={!newGroupName.trim() || createGroupMutation.isPending}
            className="btn btn-primary"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card space-y-3">
          <h3 className="font-semibold text-stone-900 dark:text-neutral-100">
            Grupos ({groups?.length ?? 0})
          </h3>
          {isLoading ? (
            <Loader2 className="h-6 w-6 animate-spin text-cubo-orange" />
          ) : groups && groups.length > 0 ? (
            <div className="space-y-2">
              {groups.map((group) => (
                <div
                  key={group.id}
                  className={clsx(
                    'flex items-center gap-2 p-3 rounded-lg border transition-colors cursor-pointer',
                    selectedGroupId === group.id
                      ? 'border-cubo-orange bg-cubo-orange/5'
                      : 'border-stone-200 dark:border-neutral-700 hover:border-stone-300 dark:hover:border-neutral-600'
                  )}
                  onClick={() => setSelectedGroupId(group.id)}
                >
                  {editingGroup === group.id ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="input flex-1 py-1"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && editName.trim()) {
                            updateGroupMutation.mutate({ id: group.id, name: editName.trim() });
                          }
                          if (e.key === 'Escape') setEditingGroup(null);
                        }}
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (editName.trim()) {
                            updateGroupMutation.mutate({ id: group.id, name: editName.trim() });
                          }
                        }}
                        className="p-1 text-green-600 hover:bg-green-100 rounded"
                      >
                        <Save className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingGroup(null);
                        }}
                        className="p-1 text-stone-400 hover:bg-stone-100 rounded"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-stone-900 dark:text-neutral-100 truncate">
                          {group.name}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-neutral-400">
                          {group._count.userGroups} miembros, {group._count.tasks} tareas
                        </p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingGroup(group.id);
                          setEditName(group.name);
                        }}
                        className="p-1 text-stone-400 hover:text-stone-600 dark:hover:text-neutral-300 hover:bg-stone-100 dark:hover:bg-neutral-700 rounded"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('¿Eliminar este grupo y todas sus tareas?')) {
                            deleteGroupMutation.mutate(group.id);
                          }
                        }}
                        className="p-1 text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-stone-500 dark:text-neutral-400 text-sm">
              No hay grupos creados
            </p>
          )}
        </div>

        <div className="card space-y-3">
          <h3 className="font-semibold text-stone-900 dark:text-neutral-100">
            {selectedGroup ? `Tareas de ${selectedGroup.name}` : 'Seleccioná un grupo'}
          </h3>
          {selectedGroup ? (
            <>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  placeholder="Nueva tarea..."
                  className="input flex-1"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newTaskText.trim()) {
                      createTaskMutation.mutate({
                        groupId: selectedGroupId!,
                        data: { text: newTaskText.trim(), type: newTaskType },
                      });
                    }
                  }}
                />
                <select
                  value={newTaskType}
                  onChange={(e) => setNewTaskType(e.target.value as 'ENTRADA' | 'SALIDA')}
                  className="input w-28"
                >
                  <option value="ENTRADA">Entrada</option>
                  <option value="SALIDA">Salida</option>
                </select>
                <button
                  onClick={() => {
                    if (newTaskText.trim()) {
                      createTaskMutation.mutate({
                        groupId: selectedGroupId!,
                        data: { text: newTaskText.trim(), type: newTaskType },
                      });
                    }
                  }}
                  disabled={!newTaskText.trim() || createTaskMutation.isPending}
                  className="btn btn-primary"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {selectedGroup.tasks.length > 0 ? (
                <div className="space-y-2">
                  {selectedGroup.tasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center gap-2 p-2 rounded-lg bg-stone-50 dark:bg-neutral-800"
                    >
                      <span
                        className={clsx(
                          'text-xs px-2 py-0.5 rounded-full font-medium',
                          task.type === 'ENTRADA'
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                            : 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300'
                        )}
                      >
                        {task.type === 'ENTRADA' ? 'E' : 'S'}
                      </span>
                      <span className="flex-1 text-sm text-stone-800 dark:text-neutral-200">
                        {task.text}
                      </span>
                      <button
                        onClick={() => {
                          if (confirm('¿Eliminar esta tarea?')) {
                            deleteTaskMutation.mutate(task.id);
                          }
                        }}
                        className="p-1 text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-stone-500 dark:text-neutral-400 text-sm text-center py-4">
                  Sin tareas en este grupo
                </p>
              )}
            </>
          ) : (
            <p className="text-stone-500 dark:text-neutral-400 text-sm text-center py-8">
              Seleccioná un grupo para ver y editar sus tareas
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function EmployeesTab() {
  const queryClient = useQueryClient();

  const { data: employees, isLoading } = useQuery<Employee[]>({
    queryKey: ['task-employees'],
    queryFn: tasksApi.getEmployees,
  });

  const { data: groups } = useQuery<TaskGroup[]>({
    queryKey: ['task-groups'],
    queryFn: tasksApi.getGroups,
  });

  const assignMutation = useMutation({
    mutationFn: ({ userId, groupId }: { userId: string; groupId: string }) =>
      tasksApi.assignGroup(userId, groupId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-employees'] });
    },
  });

  return (
    <div className="card space-y-4">
      <h3 className="font-semibold text-stone-900 dark:text-neutral-100">
        Empleados ({employees?.length ?? 0})
      </h3>
      {isLoading ? (
        <Loader2 className="h-6 w-6 animate-spin text-cubo-orange" />
      ) : employees && employees.length > 0 ? (
        <div className="space-y-2">
          {employees.map((emp) => (
            <div
              key={emp.id}
              className="flex items-center gap-3 p-3 rounded-lg border border-stone-200 dark:border-neutral-700"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cubo-orange text-white font-bold text-sm shrink-0">
                {emp.avatar ? (
                  <img src={emp.avatar} alt={emp.name} className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  emp.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-stone-900 dark:text-neutral-100 truncate">
                    {emp.name}
                  </p>
                  <span
                    className={clsx(
                      'text-xs px-2 py-0.5 rounded-full font-medium',
                      emp.role.name === 'admin'
                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                        : emp.role.name === 'gerente'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                        : 'bg-stone-100 text-stone-600 dark:bg-neutral-800 dark:text-neutral-400'
                    )}
                  >
                    {emp.role.name}
                  </span>
                </div>
                <p className="text-xs text-stone-500 dark:text-neutral-400">
                  Grupo: {emp.groups.length > 0 ? emp.groups.map((g) => g.name).join(', ') : 'Sin asignar'}
                  {emp.todayStats.totalTasks > 0 && (
                    <> - Hoy: {emp.todayStats.completedTasks}/{emp.todayStats.totalTasks} ({emp.todayStats.percentage}%)</>
                  )}
                </p>
              </div>
              <select
                value={emp.groups[0]?.id ?? ''}
                onChange={(e) => {
                  assignMutation.mutate({
                    userId: emp.id,
                    groupId: e.target.value,
                  });
                }}
                className="input max-w-[180px] text-sm"
              >
                <option value="">Sin grupo</option>
                {groups?.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-stone-500 dark:text-neutral-400 text-sm">
          No hay empleados registrados
        </p>
      )}
    </div>
  );
}

function HistoryTab() {
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const { data, isLoading } = useQuery<{ date: string; users: MonitorUser[] }>({
    queryKey: ['tasks-history-admin', selectedDate],
    queryFn: () => tasksApi.getMonitorByDate(selectedDate),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-stone-700 dark:text-neutral-300">
          Fecha:
        </label>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="input max-w-xs"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="h-6 w-6 animate-spin text-cubo-orange" />
        </div>
      ) : data && data.users.length > 0 ? (
        <div className="space-y-3">
          {data.users.map((user) => (
            <TaskMonitorCard key={user.id} user={user} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <History className="h-12 w-12 text-stone-300 dark:text-neutral-600 mx-auto mb-4" />
          <p className="text-stone-500 dark:text-neutral-400">
            Sin datos para esta fecha
          </p>
        </div>
      )}
    </div>
  );
}
