import { create } from 'zustand';

interface SyncState {
  isOnline: boolean;
  isSyncing: boolean;
  isSandboxMode: boolean;
  lastSyncedAt: Date | null;
  pendingSyncCount: number;
  setOnlineStatus: (status: boolean) => void;
  setSyncingStatus: (status: boolean) => void;
  setSandboxMode: (status: boolean) => void;
  setLastSyncedAt: (date: Date) => void;
  setPendingSyncCount: (count: number) => void;
  decrementPendingSyncCount: () => void;
}

export const useSyncStore = create<SyncState>((set) => ({
  isOnline: typeof window !== 'undefined' ? navigator.onLine : true,
  isSyncing: false,
  isSandboxMode: false,
  lastSyncedAt: null,
  pendingSyncCount: 0,
  setOnlineStatus: (isOnline) => set({ isOnline }),
  setSyncingStatus: (isSyncing) => set({ isSyncing }),
  setSandboxMode: (isSandboxMode) => set({ isSandboxMode }),
  setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),
  setPendingSyncCount: (pendingSyncCount) => set({ pendingSyncCount }),
  decrementPendingSyncCount: () => set((state) => ({ pendingSyncCount: Math.max(0, state.pendingSyncCount - 1) })),
}));
