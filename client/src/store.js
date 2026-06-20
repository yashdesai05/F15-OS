import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';

const INITIAL_WINDOWS = [];

export const useWindowStore = create((set, get) => ({
  windows: INITIAL_WINDOWS,
  activeWindowId: null,
  nextZIndex: 10,

  openWindow: (app) => {
    const { windows } = get();
    const uniqueId = `${app.id}-${Math.random().toString(36).substr(2, 9)}`;
    const newWindow = {
      ...app,
      appId: app.id,
      id: uniqueId,
      zIndex: get().nextZIndex,
      minimized: false,
      maximized: false,
      position: { x: 100 + (windows.length % 10) * 30, y: 100 + (windows.length % 10) * 30 },
      size: { width: 800, height: 600 },
    };
    set((state) => ({
      windows: [...state.windows, newWindow],
      activeWindowId: newWindow.id,
      nextZIndex: state.nextZIndex + 1,
    }));
  },

  closeWindow: (id) => set((state) => ({
    windows: state.windows.filter((w) => w.id !== id),
    activeWindowId: state.activeWindowId === id ? null : state.activeWindowId,
  })),

  focusWindow: (id) => {
    const { activeWindowId } = get();
    if (activeWindowId === id) return;
    set((state) => ({
      activeWindowId: id,
      nextZIndex: state.nextZIndex + 1,
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, zIndex: state.nextZIndex + 1, minimized: false } : w
      ),
    }));
  },

  toggleMinimize: (id) => set((state) => ({
    windows: state.windows.map((w) => w.id === id ? { ...w, minimized: !w.minimized } : w),
    activeWindowId: state.activeWindowId === id ? null : state.activeWindowId,
  })),

  toggleMaximize: (id) => set((state) => ({
    windows: state.windows.map((w) => w.id === id ? { ...w, maximized: !w.maximized } : w),
  })),

  updateWindowPosition: (id, position) => set((state) => ({
    windows: state.windows.map((w) => w.id === id ? { ...w, position } : w),
  })),

  updateWindowSize: (id, size) => set((state) => ({
    windows: state.windows.map((w) => w.id === id ? { ...w, size } : w),
  })),

  updateWindowProps: (id, props) => set((state) => ({
    windows: state.windows.map((w) => w.id === id ? { ...w, ...props } : w),
  })),
}));

export const useConfigStore = create((set, get) => ({
  wallpaper: '/wallpapers/real-nature-mountain.png',
  wallpaperType: 'image',
  iconAlignment: 'left',
  hideIcons: false,
  fontFamily: 'Inter',
  iconTheme: 'default',
  pinnedApps: ['browser', 'vscode', 'explorer', 'terminal'],
  installedPackages: [],
  theme: 'dark',
  brightness: 100,
  volume: 80,
  wifi: true,
  bluetooth: false,

  fetchSettings: async (token) => {
    try {
      const res = await axios.get('/api/settings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data && Object.keys(res.data).length > 0) set(res.data);
    } catch (err) { console.error('Failed to fetch settings from DB', err); }
  },

  saveSettings: async (token) => {
    try {
      const state = get();
      await axios.post('/api/settings', {
        wallpaper: state.wallpaper,
        wallpaperType: state.wallpaperType,
        iconAlignment: state.iconAlignment,
        hideIcons: state.hideIcons,
        fontFamily: state.fontFamily,
        iconTheme: state.iconTheme,
        pinnedApps: state.pinnedApps,
        installedPackages: state.installedPackages,
        theme: state.theme,
        brightness: state.brightness,
        volume: state.volume,
        wifi: state.wifi,
        bluetooth: state.bluetooth
      }, { headers: { Authorization: `Bearer ${token}` } });
    } catch (err) { console.error('Failed to save settings to DB', err); }
  },

  setTheme: (theme) => set({ theme }),
  setBrightness: (brightness) => set({ brightness }),
  setVolume: (volume) => set({ volume }),
  setWifi: (wifi) => set({ wifi }),
  setBluetooth: (bluetooth) => set({ bluetooth }),
  setWallpaper: (wallpaper, type = 'image') => set({ wallpaper, wallpaperType: type }),
  setIconAlignment: (alignment) => set({ iconAlignment: alignment }),
  setHideIcons: (hide) => set({ hideIcons: hide }),
  setFontFamily: (font) => set({ fontFamily: font }),
  setIconTheme: (iconTheme) => set({ iconTheme }),
  togglePinnedApp: (appId) => set((state) => ({
    pinnedApps: state.pinnedApps.includes(appId)
      ? state.pinnedApps.filter(id => id !== appId)
      : [...state.pinnedApps, appId]
  })),
  installPackage: (pkg) => set((state) => ({
    installedPackages: state.installedPackages.includes(pkg) 
      ? state.installedPackages 
      : [...state.installedPackages, pkg]
  })),
}));

export const useFileSystemStore = create((set) => ({
  files: [],
  setFiles: (files) => set({ files }),
}));

export const useAuthStore = create(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null,
      token: null,
      setAuth: (user, token) => set({ isAuthenticated: true, user, token }),
      logout: () => set({ isAuthenticated: false, user: null, token: null }),
    }),
    { name: 'f15-os-auth-v1' }
  )
);

export const useDialogStore = create((set) => ({
  isOpen: false,
  title: '',
  message: '',
  type: 'alert',
  defaultValue: '',
  onConfirm: null,
  onCancel: null,
  
  openAlert: (title, message) => set({
      isOpen: true,
      title,
      message,
      type: 'alert',
      onConfirm: () => set({ isOpen: false })
  }),
  
  openConfirm: (title, message, onConfirm) => set({
      isOpen: true,
      title,
      message,
      type: 'confirm',
      onConfirm: () => {
          set({ isOpen: false });
          if (onConfirm) onConfirm();
      },
      onCancel: () => set({ isOpen: false })
  }),
  
  openPrompt: (title, message, defaultValue, onConfirm) => set({
      isOpen: true,
      title,
      message,
      type: 'prompt',
      defaultValue,
      onConfirm: (val) => {
          set({ isOpen: false });
          if (onConfirm) onConfirm(val);
      },
      onCancel: () => set({ isOpen: false })
  }),

  openThreeChoice: (title, message, onSave, onDontSave, onCancel) => set({
      isOpen: true,
      title,
      message,
      type: 'three-choice',
      onConfirm: () => {
          set({ isOpen: false });
          if (onSave) onSave();
      },
      onAlternative: () => {
          set({ isOpen: false });
          if (onDontSave) onDontSave();
      },
      onCancel: () => {
          set({ isOpen: false });
          if (onCancel) onCancel();
      }
  }),
  
  closeDialog: () => set({ isOpen: false })
}));

export const useNotificationStore = create((set) => ({
    notifications: [],
    
    fetchNotifications: async (token) => {
        try {
            const res = await axios.get('/api/notifications', {
                headers: { Authorization: `Bearer ${token}` }
            });
            set({ notifications: res.data });
        } catch (err) { console.error('Failed to fetch notifications', err); }
    },
    
    addNotification: async (token, message, type = 'info') => {
        try {
            const res = await axios.post('/api/notifications', { message, type }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            set(state => ({ notifications: [res.data, ...state.notifications] }));
        } catch (err) { console.error('Failed to add notification', err); }
    },
    
    markAsRead: async (token, id) => {
        try {
            await axios.put(`/api/notifications/${id}/read`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            set(state => ({
                notifications: state.notifications.map(n => n.id === id ? { ...n, is_read: true } : n)
            }));
        } catch (err) { console.error('Failed to mark as read', err); }
    },
    
    clearAll: async (token) => {
        try {
            await axios.delete('/api/notifications', {
                headers: { Authorization: `Bearer ${token}` }
            });
            set({ notifications: [] });
        } catch (err) { console.error('Failed to clear notifications', err); }
    }
}));
