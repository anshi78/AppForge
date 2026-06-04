import { create } from "zustand";
import type { AppConfig, ValidationWarning, ValidationError } from "@/lib/types/config";

interface ConfigState {
  // Current project
  projectId: string | null;
  projectName: string;

  // Config
  config: AppConfig | null;
  rawConfig: string;
  valid: boolean;
  warnings: ValidationWarning[];
  errors: ValidationError[];

  // UI State
  isLoading: boolean;
  isSaving: boolean;
  isDirty: boolean;
  activePageRoute: string | null;

  // Actions
  setProject: (id: string, name: string) => void;
  setConfig: (config: AppConfig, valid: boolean, warnings: ValidationWarning[], errors: ValidationError[]) => void;
  setRawConfig: (raw: string) => void;
  setActivePageRoute: (route: string | null) => void;
  setLoading: (loading: boolean) => void;
  setSaving: (saving: boolean) => void;
  setDirty: (dirty: boolean) => void;
  reset: () => void;
}

export const useConfigStore = create<ConfigState>((set) => ({
  projectId: null,
  projectName: "",
  config: null,
  rawConfig: "{}",
  valid: true,
  warnings: [],
  errors: [],
  isLoading: false,
  isSaving: false,
  isDirty: false,
  activePageRoute: null,

  setProject: (id, name) => set({ projectId: id, projectName: name }),

  setConfig: (config, valid, warnings, errors) =>
    set({
      config,
      rawConfig: JSON.stringify(config, null, 2),
      valid,
      warnings,
      errors,
    }),

  setRawConfig: (raw) => set({ rawConfig: raw, isDirty: true }),
  setActivePageRoute: (route) => set({ activePageRoute: route }),
  setLoading: (isLoading) => set({ isLoading }),
  setSaving: (isSaving) => set({ isSaving }),
  setDirty: (isDirty) => set({ isDirty }),
  reset: () =>
    set({
      projectId: null,
      projectName: "",
      config: null,
      rawConfig: "{}",
      valid: true,
      warnings: [],
      errors: [],
      isLoading: false,
      isSaving: false,
      isDirty: false,
      activePageRoute: null,
    }),
}));
