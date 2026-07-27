import { create } from 'zustand';
import { modulesApi } from '../lib/api';

interface ModuleState {
  activeModules: string[];
  loading: boolean;
  fetchActiveModules: () => Promise<void>;
  isActive: (code: string) => boolean;
}

export const useModuleStore = create<ModuleState>((set, get) => ({
  activeModules: [],
  loading: false,

  fetchActiveModules: async () => {
    set({ loading: true });
    try {
      const codes = await modulesApi.getMyActive();
      set({ activeModules: codes, loading: false });
    } catch (error) {
      console.error('Error fetching active modules:', error);
      set({ loading: false });
    }
  },

  isActive: (code: string) => {
    const { activeModules } = get();
    return activeModules.length === 0 || activeModules.includes(code);
  },
}));
