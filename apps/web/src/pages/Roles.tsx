import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Plus, Pencil, Trash2, X, Save } from 'lucide-react';
import { usersApi } from '../lib/api';

interface Role {
  id: string;
  name: string;
  description?: string;
  permissions: any;
}

const DEFAULT_PERMISSIONS = [
  { key: 'pos', label: 'Punto de Venta' },
  { key: 'products', label: 'Productos' },
  { key: 'stock', label: 'Stock' },
  { key: 'cash_register', label: 'Caja' },
  { key: 'tables', label: 'Mesas' },
  { key: 'kitchen', label: 'Cocina' },
  { key: 'bar', label: 'Barra' },
  { key: 'reservations', label: 'Reservas' },
  { key: 'clients', label: 'Clientes' },
  { key: 'suppliers', label: 'Proveedores' },
  { key: 'users', label: 'Usuarios' },
  { key: 'events', label: 'Eventos' },
  { key: 'coupons', label: 'Cupones' },
  { key: 'tasks', label: 'Tareas' },
  { key: 'loyalty', label: 'Fidelización' },
  { key: 'expenses', label: 'Gastos' },
  { key: 'reports', label: 'Reportes' },
  { key: 'settings', label: 'Configuración' },
];

export default function Roles() {
  const navigate = useNavigate();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPermissions, setFormPermissions] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadRoles(); }, []);

  const loadRoles = async () => {
    try {
      const data = await usersApi.getRoles();
      setRoles(data);
    } catch (error) {
      console.error('Error loading roles:', error);
    } finally {
      setLoading(false);
    }
  };

  const startCreate = () => {
    setIsCreating(true);
    setEditingRole(null);
    setFormName('');
    setFormDesc('');
    setFormPermissions({});
  };

  const startEdit = (role: Role) => {
    setIsCreating(false);
    setEditingRole(role);
    setFormName(role.name);
    setFormDesc(role.description || '');
    setFormPermissions(role.permissions || {});
  };

  const cancelForm = () => {
    setIsCreating(false);
    setEditingRole(null);
    setFormName('');
    setFormDesc('');
    setFormPermissions({});
  };

  const togglePermission = (key: string) => {
    setFormPermissions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    setSaving(true);
    try {
      if (editingRole) {
        await usersApi.updateRole(editingRole.id, {
          name: formName,
          description: formDesc,
          permissions: formPermissions,
        });
      } else {
        await usersApi.createRole({
          name: formName,
          description: formDesc,
          permissions: formPermissions,
        });
      }
      await loadRoles();
      cancelForm();
    } catch (error) {
      console.error('Error saving role:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (role: Role) => {
    if (!confirm(`¿Eliminar el rol "${role.name}"?`)) return;
    try {
      await usersApi.deleteRole(role.id);
      await loadRoles();
    } catch (error: any) {
      alert(error?.response?.data?.error || 'Error al eliminar');
    }
  };

  const isFormOpen = isCreating || editingRole;

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      <button
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200 mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al Dashboard
      </button>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="w-6 h-6" />
            Gestión de Roles
          </h1>
          <p className="text-neutral-500 dark:text-neutral-400 mt-1">
            Crea y administra los roles de tu negocio
          </p>
        </div>
        {!isFormOpen && (
          <button
            onClick={startCreate}
            className="flex items-center gap-2 px-4 py-2 bg-cubo-orange text-white rounded-lg hover:bg-cubo-orange/90 transition-colors text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Nuevo Rol
          </button>
        )}
      </div>

      {/* Form */}
      {isFormOpen && (
        <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">
              {editingRole ? 'Editar Rol' : 'Nuevo Rol'}
            </h2>
            <button onClick={cancelForm} className="text-neutral-400 hover:text-neutral-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nombre *</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cubo-orange"
                placeholder="Ej: bartender, mozo, cocinero..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Descripción</label>
              <input
                type="text"
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cubo-orange"
                placeholder="Opcional"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Permisos</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {DEFAULT_PERMISSIONS.map(p => (
                  <button
                    key={p.key}
                    onClick={() => togglePermission(p.key)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors ${
                      formPermissions[p.key]
                        ? 'bg-cubo-orange/10 border-cubo-orange text-cubo-orange'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <div className={`w-3 h-3 rounded border-2 flex items-center justify-center ${
                      formPermissions[p.key] ? 'border-cubo-orange bg-cubo-orange' : 'border-neutral-300 dark:border-neutral-600'
                    }`}>
                      {formPermissions[p.key] && (
                        <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleSave}
                disabled={saving || !formName.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-cubo-orange text-white rounded-lg hover:bg-cubo-orange/90 disabled:opacity-50 transition-colors text-sm font-medium"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
              <button
                onClick={cancelForm}
                className="px-4 py-2 text-sm text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Roles list */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neutral-900 dark:border-neutral-100"></div>
        </div>
      ) : roles.length === 0 ? (
        <div className="text-center py-12 text-neutral-500 dark:text-neutral-400">
          No hay roles creados. Crea uno para comenzar.
        </div>
      ) : (
        <div className="space-y-3">
          {roles.map(role => (
            <div
              key={role.id}
              className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 flex items-center justify-between"
            >
              <div>
                <h3 className="font-semibold">{role.name}</h3>
                {role.description && (
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">{role.description}</p>
                )}
                {role.permissions && Object.keys(role.permissions).length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {Object.entries(role.permissions)
                      .filter(([, v]) => v)
                      .map(([k]) => (
                        <span
                          key={k}
                          className="px-2 py-0.5 text-xs bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 rounded-full"
                        >
                          {DEFAULT_PERMISSIONS.find(p => p.key === k)?.label || k}
                        </span>
                      ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => startEdit(role)}
                  className="p-2 text-neutral-400 hover:text-cubo-orange hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(role)}
                  className="p-2 text-neutral-400 hover:text-red-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
