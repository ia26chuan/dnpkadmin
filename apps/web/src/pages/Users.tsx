import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/lib/api';
import api from '@/lib/api';
import { Search, Plus, Edit, Trash2, X, Copy, RotateCcw, Phone, Shield, Key } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

export default function Users() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);

  const {
    register,
    handleSubmit,
    reset,
  } = useForm();

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['users', search],
    queryFn: () => usersApi.list({ search }),
  });

  const { data: rolesData } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get('/users/roles'),
  });
  const roleOptions = rolesData?.data?.data || [];

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      const payload: any = {
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        roleId: data.roleId,
        pin: data.pin || null,
        isActive: data.isActive !== false,
      };
      if (data.password) payload.password = data.password;
      return editingUser
        ? usersApi.update(editingUser.id, payload)
        : usersApi.create({ ...payload, password: data.password });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(editingUser ? 'Usuario actualizado' : 'Usuario creado');
      closeModal();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Error al guardar');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => usersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Usuario eliminado');
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: ({ id, password }: { id: string; password: string }) =>
      usersApi.update(id, { password }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Contraseña actualizada');
    },
  });

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let pass = '';
    for (let i = 0; i < 8; i++) pass += chars.charAt(Math.floor(Math.random() * chars.length));
    return pass;
  };

  const handleResetPassword = (userId: string) => {
    const newPass = generateTempPassword();
    resetPasswordMutation.mutate(
      { id: userId, password: newPass },
      {
        onSuccess: () => {
          navigator.clipboard.writeText(newPass);
          toast.success(`Nueva clave: ${newPass}`, { duration: 8000 });
        },
      }
    );
  };

  const users = usersData?.data?.data || [];

  const openModal = (user?: any) => {
    setEditingUser(user || null);
    reset(
      user
        ? {
            name: user.name || '',
            email: user.email || '',
            phone: user.phone || '',
            roleId: user.role?.id || '',
            pin: user.pin || '',
            password: '',
            isActive: user.isActive,
          }
        : { name: '', email: '', phone: '', password: '', roleId: '', pin: '', isActive: true }
    );
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingUser(null);
    reset();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">
            <Shield className="mr-2 inline h-6 w-6" />
            Usuarios
          </h1>
          <p className="text-sm text-stone-500 dark:text-neutral-400">{users.length} usuarios registrados</p>
        </div>
        <button onClick={() => openModal()} className="btn btn-primary">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Usuario
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
        <input
          type="text"
          placeholder="Buscar por nombre o email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input pl-10"
        />
      </div>

      <div className="card overflow-hidden p-0">
        <table className="w-full">
          <thead className="bg-stone-50 dark:bg-neutral-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">Usuario</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">Contacto</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">Rol</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">Clave</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">PIN</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">Estado</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-cubo-orange border-t-transparent" />
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-stone-500 dark:text-neutral-400">
                  No se encontraron usuarios
                </td>
              </tr>
            ) : (
              users.map((user: any) => (
                <tr key={user.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cubo-orange text-white font-bold text-sm">
                        {user.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-stone-900 dark:text-neutral-50">{user.name}</p>
                        <p className="text-xs text-stone-500 dark:text-neutral-400">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                    {user.phone ? (
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" /> {user.phone}
                      </span>
                    ) : (
                      <span className="text-stone-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="badge badge-info">{user.role?.name}</span>
                  </td>
                  <td className="px-4 py-3 text-sm font-mono">
                    <div className="flex items-center gap-1">
                      <Key className="h-3 w-3 text-stone-400" />
                      <span className="text-stone-400">••••••••</span>
                      <button
                        onClick={() => handleResetPassword(user.id)}
                        className="rounded p-1 text-stone-400 hover:bg-blue-50 hover:text-blue-500"
                        title="Resetear clave"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm font-mono">
                    {user.pin ? (
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-stone-900 dark:text-neutral-50">{user.pin}</span>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(user.pin);
                            toast.success(`PIN copiado: ${user.pin}`);
                          }}
                          className="rounded p-1 text-stone-400 hover:bg-green-50 hover:text-green-500"
                          title="Copiar PIN"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-stone-400">Sin PIN</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${user.isActive ? 'badge-success' : 'badge-danger'}`}>
                      {user.isActive ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openModal(user)}
                        className="rounded p-1 text-stone-400 hover:text-blue-500"
                        title="Editar"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('¿Eliminar usuario?')) {
                            deleteMutation.mutate(user.id);
                          }
                        }}
                        className="rounded p-1 text-stone-400 hover:text-red-500"
                        title="Eliminar"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white dark:bg-neutral-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-stone-900 dark:text-neutral-50">
                {editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}
              </h2>
              <button onClick={closeModal} className="text-stone-400 hover:text-stone-600 dark:text-neutral-400">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit((data: any) => saveMutation.mutate(data))} className="space-y-4">
              <div>
                <label className="label">Nombre completo *</label>
                <input {...register('name', { required: true })} className="input" placeholder="Ej: Juan Pérez" />
              </div>

              <div>
                <label className="label">Email *</label>
                <input
                  type="email"
                  {...register('email', { required: true })}
                  className="input"
                  placeholder="juan@restaurante.com"
                />
              </div>

              <div>
                <label className="label">Teléfono</label>
                <input {...register('phone')} className="input" placeholder="+54 11 1234-5678" />
              </div>

              <div>
                <label className="label">Rol *</label>
                <select {...register('roleId', { required: true })} className="input">
                  <option value="">Seleccionar rol...</option>
                  {roleOptions.map((role: any) => (
                    <option key={role.id} value={role.id}>
                      {role.name} — {role.description}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">
                    {editingUser ? 'Nueva contraseña (vacío = mantener)' : 'Contraseña *'}
                  </label>
                  <input
                    type="password"
                    {...register('password', !editingUser ? { required: true } : {})}
                    className="input"
                    placeholder="Mínimo 6 caracteres"
                  />
                </div>
                <div>
                  <label className="label">PIN (4 dígitos)</label>
                  <input
                    type="text"
                    maxLength={4}
                    pattern="[0-9]{4}"
                    {...register('pin')}
                    className="input"
                    placeholder="1234"
                  />
                  <p className="mt-1 text-xs text-stone-500 dark:text-neutral-400">Para login rápido por PIN</p>
                </div>
              </div>

              {editingUser && (
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isActive"
                    {...register('isActive')}
                    className="h-4 w-4 rounded border-stone-300 dark:border-neutral-700 text-cubo-orange focus:ring-cubo-orange"
                  />
                  <label htmlFor="isActive" className="text-sm text-stone-700 dark:text-neutral-300">
                    Usuario activo
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" onClick={closeModal} className="btn btn-secondary">
                  Cancelar
                </button>
                <button type="submit" disabled={saveMutation.isPending} className="btn btn-primary">
                  {saveMutation.isPending ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
