import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { Building, Save, Monitor } from 'lucide-react';
import toast from 'react-hot-toast';

const SETTINGS_KEY = 'cubo-settings';

interface SettingsData {
  // Business
  businessName: string;
  email: string;
  phone: string;
  address: string;
  cuit: string;
  // POS
  qrMenu: boolean;
  autoPrint: boolean;
  kitchenSounds: boolean;
  // Notifications
  emailNewOrders: boolean;
  lowStockAlert: boolean;
  closeReminder: boolean;
}

const defaultSettings: SettingsData = {
  businessName: '',
  email: '',
  phone: '',
  address: '',
  cuit: '',
  qrMenu: false,
  autoPrint: true,
  kitchenSounds: true,
  emailNewOrders: false,
  lowStockAlert: true,
  closeReminder: true,
};

function loadSettings(): SettingsData {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...defaultSettings, ...JSON.parse(raw) };
    }
  } catch {}
  return defaultSettings;
}

function saveSettings(settings: SettingsData) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export default function Settings() {
  const { business, user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'business';
  const setActiveTab = (tab: string) => setSearchParams({ tab });
  const [settings, setSettings] = useState<SettingsData>(defaultSettings);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    const loaded = loadSettings();
    setSettings({
      ...loaded,
      businessName: loaded.businessName || business?.name || '',
      email: loaded.email || user?.email || '',
    });
  }, [business, user]);

  const updateSetting = <K extends keyof SettingsData>(key: K, value: SettingsData[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    saveSettings(settings);
    setHasChanges(false);
    toast.success('Configuración guardada');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Configuración</h1>
        {hasChanges && (
          <button onClick={handleSave} className="btn btn-primary">
            <Save className="mr-2 h-4 w-4" />
            Guardar Cambios
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-stone-200 dark:border-neutral-800">
        <button
          onClick={() => setActiveTab('business')}
          className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'business'
              ? 'border-cubo-orange text-cubo-orange'
              : 'border-transparent text-stone-500 dark:text-neutral-400 hover:text-stone-700 dark:hover:text-stone-300'
          }`}
        >
          <Building className="mr-2 inline h-4 w-4" />
          Negocio
        </button>
        <button
          onClick={() => setActiveTab('pos')}
          className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'pos'
              ? 'border-cubo-orange text-cubo-orange'
              : 'border-transparent text-stone-500 dark:text-neutral-400 hover:text-stone-700 dark:hover:text-stone-300'
          }`}
        >
          <Monitor className="mr-2 inline h-4 w-4" />
          Punto de Venta
        </button>
        <button
          onClick={() => setActiveTab('notifications')}
          className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'notifications'
              ? 'border-cubo-orange text-cubo-orange'
              : 'border-transparent text-stone-500 dark:text-neutral-400 hover:text-stone-700 dark:hover:text-stone-300'
          }`}
        >
          Notificaciones
        </button>
      </div>

      {/* Business Settings */}
      {activeTab === 'business' && (
        <div className="card max-w-2xl">
          <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-neutral-50">Información del Negocio</h2>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
            <div>
              <label className="label">Nombre del Negocio</label>
              <input
                type="text"
                value={settings.businessName}
                onChange={(e) => updateSetting('businessName', e.target.value)}
                className="input"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Email</label>
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) => updateSetting('email', e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Teléfono</label>
                <input
                  type="tel"
                  value={settings.phone}
                  onChange={(e) => updateSetting('phone', e.target.value)}
                  className="input"
                />
              </div>
            </div>
            <div>
              <label className="label">Dirección</label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) => updateSetting('address', e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="label">CUIT</label>
              <input
                type="text"
                value={settings.cuit}
                onChange={(e) => updateSetting('cuit', e.target.value)}
                className="input"
              />
            </div>
            <button type="submit" className="btn btn-primary">
              <Save className="mr-2 h-4 w-4" />
              Guardar Cambios
            </button>
          </form>
        </div>
      )}

      {/* POS Settings */}
      {activeTab === 'pos' && (
        <div className="card max-w-2xl">
          <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-neutral-50">Configuración del POS</h2>
          <div className="space-y-4">
            <ToggleRow
              title="Carta QR"
              description="Generar códigos QR para que los clientes accedan al menú"
              checked={settings.qrMenu}
              onChange={(v) => updateSetting('qrMenu', v)}
            />
            <ToggleRow
              title="Impresión automática"
              description="Imprimir comandas automáticamente al crear pedido"
              checked={settings.autoPrint}
              onChange={(v) => updateSetting('autoPrint', v)}
            />
            <ToggleRow
              title="Sound alerts en cocina"
              description="Reproducir sonido cuando llegue un nuevo pedido"
              checked={settings.kitchenSounds}
              onChange={(v) => updateSetting('kitchenSounds', v)}
            />
          </div>
        </div>
      )}

      {/* Notifications Settings */}
      {activeTab === 'notifications' && (
        <div className="card max-w-2xl">
          <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-neutral-50">Notificaciones</h2>
          <div className="space-y-4">
            <ToggleRow
              title="Email de nuevos pedidos"
              description="Recibir email cuando se cree un nuevo pedido"
              checked={settings.emailNewOrders}
              onChange={(v) => updateSetting('emailNewOrders', v)}
            />
            <ToggleRow
              title="Alerta de stock bajo"
              description="Notificar cuando un producto tenga stock bajo"
              checked={settings.lowStockAlert}
              onChange={(v) => updateSetting('lowStockAlert', v)}
            />
            <ToggleRow
              title="Recordatorio de cierre"
              description="Recordar cerrar la caja al final del turno"
              checked={settings.closeReminder}
              onChange={(v) => updateSetting('closeReminder', v)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-stone-50 dark:bg-neutral-800 p-4">
      <div>
        <p className="font-medium text-stone-900 dark:text-neutral-100">{title}</p>
        <p className="text-sm text-stone-500 dark:text-neutral-400">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          checked ? 'bg-cubo-orange' : 'bg-stone-200 dark:bg-neutral-700'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}