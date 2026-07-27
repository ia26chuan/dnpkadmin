import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Settings, ToggleLeft, ToggleRight, Shield, Check } from 'lucide-react';
import { modulesApi, usersApi } from '../lib/api';

interface Module {
  id: string;
  code: string;
  name: string;
  group: string;
  isActive: boolean;
}

interface Role {
  id: string;
  name: string;
  description?: string;
}

const GROUP_LABELS: Record<string, string> = {
  OPERATIONS: 'Operaciones',
  SALON: 'Salón',
  PEOPLE: 'Personas',
  MANAGEMENT: 'Gestión',
  SYSTEM: 'Sistema',
};

export default function Modules() {
  const navigate = useNavigate();
  const [modules, setModules] = useState<Module[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [roleModuleIds, setRoleModuleIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (selectedRoleId) loadRoleModules();
  }, [selectedRoleId]);

  const loadData = async () => {
    try {
      const [modData, roleData] = await Promise.all([
        modulesApi.getAll(),
        usersApi.getRoles(),
      ]);
      setModules(modData);
      setRoles(roleData);
      if (roleData.length > 0) setSelectedRoleId(roleData[0].id);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadRoleModules = async () => {
    try {
      const roleMods = await modulesApi.getRoleModules(selectedRoleId);
      setRoleModuleIds(new Set(roleMods.map((m: Module) => m.id)));
    } catch (error) {
      console.error('Error loading role modules:', error);
    }
  };

  const handleToggleGlobal = async (code: string) => {
    try {
      const updated = await modulesApi.toggle(code);
      setModules(prev => prev.map(m => m.id === updated.id ? { ...m, isActive: updated.isActive } : m));
    } catch (error) {
      console.error('Error toggling module:', error);
    }
  };

  const handleToggleRoleModule = (moduleId: string) => {
    setRoleModuleIds(prev => {
      const next = new Set(prev);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  };

  const handleSaveRoleModules = async () => {
    if (!selectedRoleId) return;
    setSaving(true);
    try {
      await modulesApi.assignRoleModules(selectedRoleId, Array.from(roleModuleIds));
    } catch (error) {
      console.error('Error saving role modules:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleSelectAll = () => {
    setRoleModuleIds(new Set(modules.filter(m => m.isActive).map(m => m.id)));
  };

  const handleDeselectAll = () => {
    setRoleModuleIds(new Set());
  };

  const groupedModules = modules.reduce((acc, mod) => {
    if (!acc[mod.group]) acc[mod.group] = [];
    acc[mod.group].push(mod);
    return acc;
  }, {} as Record<string, Module[]>);

  const activeCount = modules.filter(m => m.isActive).length;
  const selectedRole = roles.find(r => r.id === selectedRoleId);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neutral-900 dark:border-neutral-100"></div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <button
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200 mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al Dashboard
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="w-6 h-6" />
          Módulos del Sistema
        </h1>
        <p className="text-neutral-500 dark:text-neutral-400 mt-1">
          Activa o desactiva módulos y asigna acceso por rol
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg w-fit">
        <TabButton active={!selectedRoleId} onClick={() => setSelectedRoleId('')}>
          <Settings className="w-4 h-4" />
          Configurar Módulos
        </TabButton>
        <TabButton active={!!selectedRoleId} onClick={() => setSelectedRoleId(roles[0]?.id || '')}>
          <Shield className="w-4 h-4" />
          Asignar por Rol
        </TabButton>
      </div>

      {/* Global Config Tab */}
      {!selectedRoleId && (
        <div className="space-y-6">
          <div className="text-sm text-neutral-500 dark:text-neutral-400">
            {activeCount} de {modules.length} módulos activos globalmente
          </div>
          {Object.entries(GROUP_LABELS).map(([groupKey, groupLabel]) => {
            const groupModules = groupedModules[groupKey] || [];
            if (groupModules.length === 0) return null;
            return (
              <div key={groupKey} className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                <div className="px-4 py-3 bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800">
                  <h2 className="font-semibold text-sm">{groupLabel}</h2>
                </div>
                <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {groupModules.map(mod => (
                    <div key={mod.id} className="flex items-center justify-between px-4 py-3 hover:bg-neutral-50 dark:hover:bg-neutral-800/30 transition-colors">
                      <span className="font-medium">{mod.name}</span>
                      <button onClick={() => handleToggleGlobal(mod.code)} className="flex items-center gap-2">
                        <span className={`text-xs font-medium ${mod.isActive ? 'text-green-600 dark:text-green-400' : 'text-neutral-400'}`}>
                          {mod.isActive ? 'Activo' : 'Inactivo'}
                        </span>
                        {mod.isActive
                          ? <ToggleRight className="w-8 h-8 text-green-600 dark:text-green-400" />
                          : <ToggleLeft className="w-8 h-8 text-neutral-400" />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Role Assignment Tab */}
      {selectedRoleId && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
            <label className="block text-sm font-medium mb-2">Seleccionar rol</label>
            <select
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value)}
              className="w-full sm:w-80 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cubo-orange"
            >
              {roles.map(r => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            {selectedRole?.description && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">{selectedRole.description}</p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button onClick={handleSelectAll} className="px-3 py-1.5 text-sm bg-neutral-100 dark:bg-neutral-800 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors">
              Seleccionar todo
            </button>
            <button onClick={handleDeselectAll} className="px-3 py-1.5 text-sm bg-neutral-100 dark:bg-neutral-800 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors">
              Quitar todo
            </button>
            <button
              onClick={handleSaveRoleModules}
              disabled={saving}
              className="px-4 py-1.5 text-sm bg-cubo-orange text-white rounded-lg hover:bg-cubo-orange/90 disabled:opacity-50 transition-colors flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>

          {Object.entries(GROUP_LABELS).map(([groupKey, groupLabel]) => {
            const groupModules = groupedModules[groupKey]?.filter(m => m.isActive) || [];
            if (groupModules.length === 0) return null;
            return (
              <div key={groupKey} className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                <div className="px-4 py-3 bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                  <h2 className="font-semibold text-sm">{groupLabel}</h2>
                  <span className="text-xs text-neutral-500">
                    {groupModules.filter(m => roleModuleIds.has(m.id)).length}/{groupModules.length}
                  </span>
                </div>
                <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {groupModules.map(mod => (
                    <div key={mod.id} className="flex items-center justify-between px-4 py-3 hover:bg-neutral-50 dark:hover:bg-neutral-800/30 transition-colors">
                      <span className="font-medium">{mod.name}</span>
                      <button onClick={() => handleToggleRoleModule(mod.id)} className="flex items-center gap-2">
                        <span className={`text-xs font-medium ${roleModuleIds.has(mod.id) ? 'text-green-600 dark:text-green-400' : 'text-neutral-400'}`}>
                          {roleModuleIds.has(mod.id) ? 'Activo' : 'Inactivo'}
                        </span>
                        {roleModuleIds.has(mod.id)
                          ? <ToggleRight className="w-8 h-8 text-green-600 dark:text-green-400" />
                          : <ToggleLeft className="w-8 h-8 text-neutral-400" />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
        active
          ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
          : 'text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200'
      }`}
    >
      {children}
    </button>
  );
}
