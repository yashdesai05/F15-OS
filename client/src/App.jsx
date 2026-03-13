import React, { useState, useEffect } from 'react';
import { useWindowStore, useConfigStore, useAuthStore } from './store'; // Added useAuthStore
import Taskbar from './components/Taskbar';
import StartMenu from './components/StartMenu';
import Desktop from './components/Desktop';
import WindowFrame from './components/WindowFrame';
import DialogModal from './components/DialogModal';
import Auth from './components/Auth';

// Apps
import Notepad from './apps/Notepad';
import Terminal from './apps/Terminal';
import FileExplorer from './apps/FileExplorer';
import Browser from './apps/Browser';
import VSCode from './apps/VSCode';
import Settings from './apps/Settings';
import Paint from './apps/Paint';
import Word from './apps/Word';
import Excel from './apps/Excel';
import PowerPoint from './apps/PowerPoint';

const APP_COMPONENTS = {
  notepad: Notepad,
  terminal: Terminal,
  explorer: FileExplorer,
  browser: Browser,
  vscode: VSCode,
  settings: Settings,
  paint: Paint,
  word: Word,
  excel: Excel,
  powerpoint: PowerPoint,
  github: () => (
    <div className="w-full h-full bg-[#0d1117]">
        <iframe src="https://github.com" className="w-full h-full border-none" title="GitHub" />
    </div>
  )
};

const App = () => { // Changed to arrow function
  const { windows, openWindow, focusWindow, activeWindowId } = useWindowStore(); // Adjusted destructuring
  const { wallpaper, wallpaperType, fontFamily } = useConfigStore(); // Adjusted destructuring
  const { isAuthenticated } = useAuthStore(); // Added isAuthenticated
  const [isStartOpen, setIsStartOpen] = useState(false);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Emergency Reset Shortcut: Ctrl + Alt + Shift + R
      if (e.ctrlKey && e.altKey && e.shiftKey && e.key === 'R') {
        localStorage.clear();
        window.location.reload();
        return;
      }

      if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        if (windows.length > 1) {
          const currentIndex = windows.findIndex(w => w.id === activeWindowId);
          const nextIndex = (currentIndex + 1) % windows.length;
          focusWindow(windows[nextIndex].id);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [windows, activeWindowId, focusWindow]);

  // Added useEffect for context menu
  useEffect(() => {
      const handleContextMenu = (e) => e.preventDefault();
      document.addEventListener('contextmenu', handleContextMenu);
      return () => document.removeEventListener('contextmenu', handleContextMenu);
    }, []);

  const handleSearchClick = () => {
    setIsStartOpen(true);
    // The autoFocus on the StartMenu input will handle the rest
  };

  const handleHomeClick = () => {
    if (isStartOpen) {
        setIsStartOpen(false);
    } else {
        setIsStartOpen(true);
    }
  };

  useEffect(() => {
     const timer = setTimeout(() => {
         setBooting(false);
     }, 3000);
     return () => clearTimeout(timer);
  }, []);

  // If not authenticated, only show Auth Screen
  if (!isAuthenticated) return <Auth />;

  return (
    <div 
      className="relative w-full h-screen overflow-hidden bg-cover bg-center transition-all duration-1000 bg-black"
      style={{ 
        backgroundImage: wallpaperType === 'image' ? `url(${wallpaper})` : 'none', 
        fontFamily: fontFamily 
      }}
    >
      {wallpaperType === 'video' && (
        <video
          autoPlay
          muted
          loop
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          src={wallpaper}
        />
      )}
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-black/20" />

      {/* Main Desktop Area */}
      <main className="relative w-full h-[calc(100vh-48px)]">
        <Desktop />
        
        {/* Render Windows */}
        {(windows || []).map((win) => {
          if (!win?.id) return null;
          
          let AppComponent = APP_COMPONENTS[win.appId] || APP_COMPONENTS[win.id];
          
          // Handle cases where component might be wrapped in an object (CommonJS interop)
          if (AppComponent && AppComponent.default) {
            AppComponent = AppComponent.default;
          }

          // Fallback if component is missing or invalid
          if (typeof AppComponent !== 'function' && typeof AppComponent !== 'string') {
             AppComponent = () => (
                <div className="flex items-center justify-center h-full text-white/40 italic">
                  Component for {win.title || 'App'} not available.
                </div>
              );
          }

          return (
            <WindowFrame key={win.id} window={win}>
              <AppComponent window={win} />
            </WindowFrame>
          );
        })}
      </main>

      {/* UI Layers */}
      <Taskbar 
        onStartMenuClick={handleHomeClick} 
        onSearchClick={handleSearchClick}
      />
      <StartMenu 
        isOpen={isStartOpen} 
        onClose={() => setIsStartOpen(false)} 
        onAppOpen={(app) => openWindow(app)}
      />

      {/* Global Dialog Modal */}
      <DialogModal />

      {/* Boot Animation Overlay */}
      {booting && (
          <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-[10000] animate-fade-out bg-[#0a0a0a] transition-opacity duration-1000">
              <div className="text-white font-bold text-4xl tracking-widest flex items-center space-x-4 scale-up animate-scale-up">
                  <span className="bg-blue-500 p-3 rounded-2xl shadow-lg shadow-blue-500/30">AG</span>
                  <span className="text-white/90">OS</span>
              </div>
          </div>
      )}
    </div>
  );
}

export default App;
