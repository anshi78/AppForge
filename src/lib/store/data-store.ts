import { create } from "zustand";

interface DataState {
  // Entity records cache
  cache: Record<string, {
    data: Record<string, unknown>[];
    meta: { page: number; pageSize: number; total: number; totalPages: number } | null;
    loading: boolean;
    error: string | null;
    lastFetched: number;
  }>;

  // CRUD operation states
  creating: Record<string, boolean>;
  updating: Record<string, boolean>;
  deleting: Record<string, boolean>;

  // Toast notifications
  toasts: Array<{
    id: string;
    type: "success" | "error" | "warning" | "info";
    message: string;
    timestamp: number;
  }>;

  // Actions
  setCacheEntry: (key: string, data: Record<string, unknown>[], meta: DataState["cache"][string]["meta"]) => void;
  setCacheLoading: (key: string, loading: boolean) => void;
  setCacheError: (key: string, error: string | null) => void;
  invalidateCache: (key: string) => void;
  invalidateAll: () => void;

  setCreating: (entity: string, creating: boolean) => void;
  setUpdating: (key: string, updating: boolean) => void;
  setDeleting: (key: string, deleting: boolean) => void;

  addToast: (type: "success" | "error" | "warning" | "info", message: string) => void;
  removeToast: (id: string) => void;
}

export const useDataStore = create<DataState>((set) => ({
  cache: {},
  creating: {},
  updating: {},
  deleting: {},
  toasts: [],

  setCacheEntry: (key, data, meta) =>
    set((state) => ({
      cache: {
        ...state.cache,
        [key]: { data, meta, loading: false, error: null, lastFetched: Date.now() },
      },
    })),

  setCacheLoading: (key, loading) =>
    set((state) => ({
      cache: {
        ...state.cache,
        [key]: { ...(state.cache[key] || { data: [], meta: null, error: null, lastFetched: 0 }), loading },
      },
    })),

  setCacheError: (key, error) =>
    set((state) => ({
      cache: {
        ...state.cache,
        [key]: { ...(state.cache[key] || { data: [], meta: null, loading: false, lastFetched: 0 }), error },
      },
    })),

  invalidateCache: (key) =>
    set((state) => {
      const newCache = { ...state.cache };
      delete newCache[key];
      return { cache: newCache };
    }),

  invalidateAll: () => set({ cache: {} }),

  setCreating: (entity, creating) =>
    set((state) => ({ creating: { ...state.creating, [entity]: creating } })),

  setUpdating: (key, updating) =>
    set((state) => ({ updating: { ...state.updating, [key]: updating } })),

  setDeleting: (key, deleting) =>
    set((state) => ({ deleting: { ...state.deleting, [key]: deleting } })),

  addToast: (type, message) =>
    set((state) => ({
      toasts: [
        ...state.toasts,
        { id: `toast-${Date.now()}-${Math.random()}`, type, message, timestamp: Date.now() },
      ],
    })),

  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
