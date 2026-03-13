import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const INITIAL_WINDOWS = [];

export const useWindowStore = create(
  persist(
    (set, get) => ({
      windows: INITIAL_WINDOWS,
      activeWindowId: null,
      nextZIndex: 10,

      openWindow: (app) => {
        const { windows } = get();
        
        // Generate a truly unique ID for this instance
        const uniqueId = `${app.id}-${Math.random().toString(36).substr(2, 9)}`;
        
        const newWindow = {
          ...app,
          appId: app.id, // Store original app type (e.g., 'notepad')
          id: uniqueId,   // Unique instance ID
          zIndex: get().nextZIndex,
          minimized: false,
          maximized: false,
          position: { x: 100 + (windows.length % 10) * 30, y: 100 + (windows.length % 10) * 30 }, // Intelligent cascading
          size: { width: 800, height: 600 },
        };

        set((state) => ({
          windows: [...state.windows, newWindow],
          activeWindowId: newWindow.id,
          nextZIndex: state.nextZIndex + 1,
        }));
      },

      closeWindow: (id) => {
        set((state) => ({
          windows: state.windows.filter((w) => w.id !== id),
          activeWindowId: state.activeWindowId === id ? null : state.activeWindowId,
        }));
      },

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

      toggleMinimize: (id) => {
        set((state) => ({
          windows: state.windows.map((w) =>
            w.id === id ? { ...w, minimized: !w.minimized } : w
          ),
          activeWindowId: state.activeWindowId === id ? null : state.activeWindowId,
        }));
      },

      toggleMaximize: (id) => {
        set((state) => ({
          windows: state.windows.map((w) =>
            w.id === id ? { ...w, maximized: !w.maximized } : w
          ),
        }));
      },

      updateWindowPosition: (id, position) => {
        set((state) => ({
          windows: state.windows.map((w) =>
            w.id === id ? { ...w, position } : w
          ),
        }));
      },

      updateWindowSize: (id, size) => {
        set((state) => ({
          windows: state.windows.map((w) =>
            w.id === id ? { ...w, size } : w
          ),
        }));
      },
    }),
    {
      name: 'ag-os-windows-v3',
      version: 3,
    }
  )
);

export const useConfigStore = create(
  persist(
    (set) => ({
      wallpaper: '/src/wallpaper/large-cherry-blossom-tree.3840x2160.mp4',
      wallpaperType: 'video',
      iconAlignment: 'left',
      hideIcons: false,
      fontFamily: 'Inter',
      iconTheme: 'default',
      pinnedApps: ['browser', 'vscode', 'explorer', 'terminal'],
      installedPackages: [],
      setWallpaper: (wallpaper, type = 'image') => set({ wallpaper, wallpaperType: type }),
      setIconAlignment: (alignment) => set({ iconAlignment: alignment }),
      setHideIcons: (hide) => set({ hideIcons: hide }),
      setFontFamily: (font) => set({ fontFamily: font }),
      setIconTheme: (theme) => set({ iconTheme: theme }),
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
    }),
    {
      name: 'ag-os-config-v3',
      version: 3,
    }
  )
);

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
    {
      name: 'ag-os-auth-v1',
    }
  )
);

export const useDialogStore = create((set) => ({
  isOpen: false,
  title: '',
  message: '',
  type: 'alert', // 'alert', 'prompt', 'confirm'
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
  
  closeDialog: () => set({ isOpen: false })
}));
