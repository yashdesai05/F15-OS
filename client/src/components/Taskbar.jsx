import React, { useState, useEffect } from 'react';
import { useWindowStore, useConfigStore } from '../store';
import TaskbarContextMenu from './TaskbarContextMenu';
import { 
    Home, Search, Cpu, Globe, Code, Folder, Terminal as TerminalIcon, 
    FileText, Palette, Table, Presentation as SlideIcon, Settings 
} from 'lucide-react';

const APP_MAP = {
  browser: { icon: Globe, color: 'text-blue-400', title: 'Browser' },
  vscode: { icon: Code, color: 'text-indigo-400', title: 'VS Code' },
  explorer: { icon: Folder, color: 'text-yellow-400', title: 'Files' },
  terminal: { icon: TerminalIcon, color: 'text-green-400', title: 'Terminal' },
  notepad: { icon: FileText, color: 'text-blue-400', title: 'Notepad' },
  paint: { icon: Palette, color: 'text-pink-400', title: 'Paint' },
  word: { icon: FileText, color: 'text-blue-600', title: 'Word' },
  excel: { icon: Table, color: 'text-green-600', title: 'Excel' },
  powerpoint: { icon: SlideIcon, color: 'text-orange-600', title: 'PowerPoint' },
  settings: { icon: Settings, color: 'text-gray-400', title: 'Settings' },
};

const Taskbar = ({ onStartMenuClick, onSearchClick }) => {
  const { windows, activeWindowId, focusWindow, toggleMinimize, openWindow } = useWindowStore();
  const { pinnedApps } = useConfigStore();
  const [time, setTime] = useState(new Date());
  const [contextMenu, setContextMenu] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleContextMenu = (e, appId) => {
    e.preventDefault();
    setContextMenu({
        appId,
        x: e.clientX,
        y: e.clientY
    });
  };

  // Determine unique entries: Pinned apps that aren't running + all running window instances
  const runningAppIds = (windows || []).map(w => w.id);
  const pinnedOnly = (pinnedApps || []).filter(pId => !windows.some(w => w.appId === pId));
  const allApps = [...pinnedOnly, ...runningAppIds];

  return (
    <div className="fixed bottom-0 left-0 right-0 h-12 glass-dark border-t border-white/10 flex items-center px-2 z-[9999] backdrop-blur-xl">
      <div className="flex items-center space-x-1 h-full">
        {/* Start Button */}
        <button 
          onClick={onStartMenuClick}
          className="p-2 hover:bg-white/10 rounded-lg transition-all group"
          title="Start"
        >
          <Home size={20} className="text-blue-400 group-hover:scale-110 transition-transform drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
        </button>

        {/* Search */}
        <button 
          onClick={onSearchClick}
          className="p-2 hover:bg-white/10 rounded-lg transition-all group"
          title="Search"
        >
          <Search size={20} className="text-white/70 group-hover:text-white" />
        </button>

        <div className="w-[1px] h-6 bg-white/10 mx-1" />

        {/* Mixed Taskbar Items (Pinned + Active) */}
        <div className="flex items-center space-x-1">
          {allApps.map((appId) => {
            const runningWin = windows.find(w => w.id === appId);
            const baseAppId = runningWin ? runningWin.appId : appId;
            const app = APP_MAP[baseAppId];
            const isActive = activeWindowId === appId;
            const isRunning = !!runningWin;

            if (!app) return null;
            const Icon = app.icon;

            return (
              <button
                key={appId}
                onClick={() => {
                  if (isRunning) {
                    if (isActive) {
                      toggleMinimize(appId);
                    } else {
                      focusWindow(appId);
                    }
                  } else {
                    openWindow({ id: appId, title: app.title, icon: app.icon });
                  }
                }}
                onContextMenu={(e) => handleContextMenu(e, appId)}
                className={`flex items-center px-3 py-1.5 rounded-lg transition-all relative group h-9 ${
                  isActive ? 'bg-white/10 ring-1 ring-white/20' : 'hover:bg-white/5'
                }`}
                title={app.title}
              >
                <Icon size={20} className={`${app.color} ${isRunning ? 'opacity-100' : 'opacity-60 grayscale-[0.5]'} group-hover:scale-110 transition-transform`} />
                {isRunning && (
                    <span className="ml-2 text-[10px] font-medium text-white/90 max-w-[80px] truncate hidden md:block">
                        {runningWin.title || app.title}
                    </span>
                )}
                
                {/* Active Indicator */}
                <div className={`absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-white transition-all duration-300 ${
                  isRunning ? (isActive ? 'w-4 h-1' : 'w-1 h-1 opacity-50') : 'w-0 h-0 opacity-0'
                }`} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1" />

      {/* System Tray */}
      <div className="flex items-center space-x-4 px-4 h-full">
        <button className="flex items-center space-x-1 hover:bg-white/10 p-1.5 rounded-lg transition-colors group">
            <Cpu size={14} className="text-green-400" />
            <span className="text-[10px] text-white/50 group-hover:text-white/80 font-mono">60%</span>
        </button>
        <div className="flex flex-col items-end text-white/80 select-none mr-2">
          <span className="text-[11px] font-bold tracking-tight">
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          <span className="text-[9px] opacity-40 font-medium">
            {time.toLocaleDateString([], { day: '2-digit', month: '2-digit' })}
          </span>
        </div>
      </div>

      {/* Context Menu Component */}
      {contextMenu && (
          <TaskbarContextMenu 
            {...contextMenu}
            appTitle={APP_MAP[contextMenu.appId]?.title}
            isPinned={pinnedApps.includes(contextMenu.appId)}
            onClose={() => setContextMenu(null)}
          />
      )}
    </div>
  );
};

export default Taskbar;
