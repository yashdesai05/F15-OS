import React, { useState } from 'react';
import { useWindowStore, useConfigStore } from '../store';
import { FileText, Terminal as TerminalIcon, Folder, Settings, Globe, Code, Github as GithubIcon } from 'lucide-react';
import ContextMenu from './ContextMenu';

const SHORTCUTS = [
    { id: 'notepad', title: 'Notepad', icon: FileText, color: 'from-blue-400 to-blue-600' },
    { id: 'terminal', title: 'Terminal', icon: TerminalIcon, color: 'from-green-400 to-green-600' },
    { id: 'explorer', title: 'Files', icon: Folder, color: 'from-yellow-400 to-orange-500' },
    { id: 'browser', title: 'Browser', icon: Globe, color: 'from-blue-500 to-cyan-400' },
    { id: 'vscode', title: 'VS Code', icon: Code, color: 'from-blue-600 to-indigo-700' },
    { id: 'settings', title: 'Settings', icon: Settings, color: 'from-gray-400 to-gray-600' },
    { id: 'github', title: 'GitHub', icon: GithubIcon, color: 'from-black to-gray-800' },
];

const Desktop = () => {
  const { openWindow } = useWindowStore();
  const { iconAlignment, hideIcons, iconTheme } = useConfigStore();
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0 });

  const themeStyles = {
    default: (color) => `bg-gradient-to-br ${color} shadow-lg ring-1 ring-white/10`,
    vivid: (color) => `bg-gradient-to-tr ${color.replace('from-', 'from-pink-').replace('to-', 'to-orange-')} shadow-[0_0_15px_rgba(255,255,255,0.2)]`,
    minimal: () => `bg-white/5 backdrop-blur-md border border-white/20 hover:bg-white/10 shadow-sm`,
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
    });
  };

  const alignmentClasses = {
    left: 'justify-start',
    center: 'justify-center',
    right: 'justify-end',
  };

  return (
    <div 
        className="absolute inset-0 p-8 select-none"
        onContextMenu={handleContextMenu}
        onClick={() => setContextMenu({ ...contextMenu, visible: false })}
    >
      <div className={`flex flex-wrap gap-8 ${alignmentClasses[iconAlignment]} ${hideIcons ? 'hidden' : ''}`}>
        {SHORTCUTS.map((app) => (
            <button
            key={app.id}
            onDoubleClick={() => openWindow(app)}
            className="w-24 h-28 flex flex-col items-center justify-start space-y-3 rounded-2xl hover:bg-white/10 transition-all group p-2"
            >
            <div className={`p-4 rounded-3xl transition-all duration-300 group-hover:scale-110 ${themeStyles[iconTheme](app.color)}`}>
                <app.icon size={32} className={iconTheme === 'minimal' ? 'text-white/80' : 'text-white'} />
            </div>
            <span className={`text-xs font-medium drop-shadow-lg text-center leading-tight ${iconTheme === 'minimal' ? 'text-white/60 group-hover:text-white' : 'text-white'}`}>
                {app.title}
            </span>
            </button>
        ))}
      </div>

      <ContextMenu 
        x={contextMenu.x} 
        y={contextMenu.y} 
        visible={contextMenu.visible} 
        onClose={() => setContextMenu({ ...contextMenu, visible: false })} 
      />
    </div>
  );
};

export default Desktop;
