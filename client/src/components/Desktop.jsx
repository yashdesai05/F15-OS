import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useWindowStore, useConfigStore, useDialogStore } from '../store';
import { 
    FileText, Terminal as TerminalIcon, Folder, Settings, 
    Globe, Code, Activity, Calculator, 
    Palette, Table, Presentation
} from 'lucide-react';
import ContextMenu from './ContextMenu';

const SHORTCUTS = [
    { id: 'explorer', title: 'Files', icon: Folder, color: 'from-yellow-400 to-orange-500', glow: 'rgba(234, 179, 8, 0.4)' },
    { id: 'browser', title: 'Browser', icon: Globe, color: 'from-blue-500 to-cyan-400', glow: 'rgba(59, 130, 246, 0.4)' },
    { id: 'vscode', title: 'VS Code', icon: Code, color: 'from-blue-600 to-indigo-700', glow: 'rgba(79, 70, 229, 0.4)' },
    { id: 'word', title: 'Word', icon: FileText, color: 'from-blue-500 to-blue-700', glow: 'rgba(37, 99, 235, 0.4)' },
    { id: 'excel', title: 'Excel', icon: Table, color: 'from-emerald-500 to-green-700', glow: 'rgba(16, 185, 129, 0.4)' },
    { id: 'powerpoint', title: 'PowerPoint', icon: Presentation, color: 'from-orange-500 to-red-600', glow: 'rgba(239, 68, 68, 0.4)' },
    { id: 'notepad', title: 'Notepad', icon: FileText, color: 'from-gray-400 to-gray-600', glow: 'rgba(156, 163, 175, 0.3)' },
    { id: 'calculator', title: 'Calculator', icon: Calculator, color: 'from-teal-400 to-cyan-600', glow: 'rgba(20, 184, 166, 0.4)' },
    { id: 'taskmanager', title: 'Task Manager', icon: Activity, color: 'from-slate-600 to-slate-800', glow: 'rgba(71, 85, 105, 0.3)' },
    { id: 'paint', title: 'Paint', icon: Palette, color: 'from-pink-400 to-rose-600', glow: 'rgba(236, 72, 153, 0.4)' },
    { id: 'terminal', title: 'Terminal', icon: TerminalIcon, color: 'from-gray-700 to-gray-900', glow: 'rgba(31, 41, 55, 0.4)' },
    { id: 'settings', title: 'Settings', icon: Settings, color: 'from-gray-500 to-gray-700', glow: 'rgba(107, 114, 128, 0.3)' },
];

const Desktop = () => {
  const { openWindow } = useWindowStore();
  const { iconAlignment, hideIcons, iconTheme } = useConfigStore();
  const { openConfirm, openPrompt, openAlert } = useDialogStore();
  
  const [desktopFiles, setDesktopFiles] = useState([]);
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, type: 'bg', target: null });
  const [hoveredIcon, setHoveredIcon] = useState(null);

  const fetchDesktopFiles = async () => {
    try {
      const res = await axios.get('/api/files');
      // filter files directly inside Desktop/
      const filtered = (res.data || []).filter(f => {
        const parts = f.name.split('/');
        return parts[0] === 'Desktop' && parts.length === 2;
      });
      setDesktopFiles(filtered);
    } catch (err) {
      console.error('Failed to fetch desktop files', err);
    }
  };

  useEffect(() => {
    fetchDesktopFiles();
    const handleRefresh = () => fetchDesktopFiles();
    window.addEventListener('refresh_desktop', handleRefresh);
    return () => window.removeEventListener('refresh_desktop', handleRefresh);
  }, []);

  const handleContextMenu = (e, type = 'bg', target = null) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      type,
      target
    });
  };

  const handleOpenFile = async (file) => {
    if (file.isDir) {
      openWindow({ id: 'explorer', title: `Files - ${file.name.split('/').pop()}`, initialPath: file.name });
      return;
    }
    const ext = file.name.split('.').pop().toLowerCase();
    
    localStorage.setItem('vscode_filename', file.name);
    try {
        const res = await axios.get(`/api/files/${file.name}`);
        if (res.data.content !== undefined) {
            localStorage.setItem('vscode_code', res.data.content);
            window.dispatchEvent(new CustomEvent('vscode_open_file', { 
                detail: { name: file.name, content: res.data.content } 
            }));
        }
    } catch (e) {
        console.error(e);
    }

    if (['txt', 'log', 'ini', 'conf', 'json'].includes(ext) || !file.name.includes('.')) {
        openWindow({ id: 'notepad', title: `Notepad - ${file.name}` });
    } else if (['doc', 'docx', 'rtf'].includes(ext)) {
        openWindow({ id: 'word', title: `Word - ${file.name}` });
    } else if (['xls', 'xlsx', 'csv'].includes(ext)) {
        openWindow({ id: 'excel', title: `Excel - ${file.name}` });
    } else if (['ppt', 'pptx'].includes(ext)) {
        openWindow({ id: 'powerpoint', title: `PowerPoint - ${file.name}` });
    } else if (['png', 'jpg', 'jpeg', 'gif', 'svg'].includes(ext)) {
        openWindow({ id: 'paint', title: `Paint - ${file.name}` });
    } else {
        openWindow({ id: 'vscode', title: 'VS Code' });
    }
  };

  const handleDeleteFile = (file) => {
    const filename = file.name.split('/').pop();
    openConfirm('Confirm Deletion', `Are you sure you want to delete ${filename}?`, async () => {
      try {
        await axios.delete(`/api/files/${file.name}`);
        fetchDesktopFiles();
      } catch (err) {
        openAlert('Error', 'Failed to delete file.');
      }
    });
  };

  const handleRenameFile = (file) => {
    const oldFilename = file.name.split('/').pop();
    openPrompt('Rename Item', 'Enter new name:', oldFilename, async (newName) => {
      if (!newName || newName === oldFilename) return;
      const sanitizedName = newName.replace(/[/\\]/g, '');
      const newPath = `Desktop/${sanitizedName}`;
      try {
        await axios.put('/api/files/rename', { oldName: file.name, newName: newPath });
        fetchDesktopFiles();
      } catch (err) {
        openAlert('Error', 'Failed to rename item.');
      }
    });
  };

  const getDynamicFileMeta = (file) => {
    if (file.isDir) {
      return { icon: Folder, color: 'from-yellow-400 to-orange-500', glow: 'rgba(234, 179, 8, 0.4)' };
    }
    const ext = file.name.split('.').pop().toLowerCase();
    if (['doc', 'docx', 'rtf'].includes(ext)) {
      return { icon: FileText, color: 'from-blue-500 to-blue-700', glow: 'rgba(37, 99, 235, 0.4)' };
    }
    if (['xls', 'xlsx', 'csv'].includes(ext)) {
      return { icon: Table, color: 'from-emerald-500 to-green-700', glow: 'rgba(16, 185, 129, 0.4)' };
    }
    if (['ppt', 'pptx'].includes(ext)) {
      return { icon: Presentation, color: 'from-orange-500 to-red-600', glow: 'rgba(239, 68, 68, 0.4)' };
    }
    if (['png', 'jpg', 'jpeg', 'gif', 'svg'].includes(ext)) {
      return { icon: Palette, color: 'from-pink-400 to-rose-600', glow: 'rgba(236, 72, 153, 0.4)' };
    }
    return { icon: FileText, color: 'from-gray-400 to-gray-600', glow: 'rgba(156, 163, 175, 0.3)' };
  };

  const alignmentClasses = {
    left: 'justify-start',
    center: 'justify-center',
    right: 'justify-end',
  };

  const themeStyles = {
    default: (color, glow, isHovered) => {
      const baseStyle = `bg-gradient-to-br ${color} shadow-lg ring-1 ring-white/10`;
      return {
        className: baseStyle,
        style: isHovered ? { boxShadow: `0 0 20px ${glow}` } : {}
      };
    },
    vivid: (color, glow, isHovered) => {
      const baseColor = color.replace('from-', 'from-pink-').replace('to-', 'to-orange-');
      const baseStyle = `bg-gradient-to-tr ${baseColor} shadow-md`;
      return {
        className: baseStyle,
        style: isHovered ? { boxShadow: `0 0 25px ${glow}` } : {}
      };
    },
    minimal: (color, glow, isHovered) => {
      const baseStyle = `bg-white/5 backdrop-blur-md border border-white/20 shadow-sm`;
      return {
        className: baseStyle,
        style: isHovered ? { backgroundColor: 'rgba(255, 255, 255, 0.12)', boxShadow: `0 0 15px ${glow}` } : {}
      };
    },
  };

  return (
    <div 
        className="absolute inset-0 p-8 select-none"
        onContextMenu={(e) => handleContextMenu(e, 'bg')}
        onClick={() => setContextMenu({ ...contextMenu, visible: false })}
    >
      <div className={`flex flex-wrap gap-8 ${alignmentClasses[iconAlignment]} ${hideIcons ? 'hidden' : ''}`}>
        
        {/* System Shortcuts */}
        {SHORTCUTS.map((app) => {
          const isHovered = hoveredIcon === app.id;
          const { className, style } = themeStyles[iconTheme](app.color, app.glow, isHovered);

          return (
            <button
              key={app.id}
              onDoubleClick={() => openWindow(app)}
              onContextMenu={(e) => handleContextMenu(e, 'shortcut', app)}
              onMouseEnter={() => setHoveredIcon(app.id)}
              onMouseLeave={() => setHoveredIcon(null)}
              className="w-24 h-28 flex flex-col items-center justify-start space-y-3 rounded-2xl hover:bg-white/10 transition-all duration-300 group p-2"
            >
              <div 
                className={`p-4 rounded-3xl transition-all duration-300 group-hover:scale-110 ${className}`}
                style={style}
              >
                  <app.icon size={32} className={iconTheme === 'minimal' ? 'text-white/80' : 'text-white'} />
              </div>
              <span className={`text-[11px] font-bold drop-shadow-lg text-center leading-tight ${iconTheme === 'minimal' ? 'text-white/60 group-hover:text-white' : 'text-white'}`}>
                  {app.title}
              </span>
            </button>
          );
        })}

        {/* Dynamic Desktop Files & Folders */}
        {desktopFiles.map((file) => {
          const meta = getDynamicFileMeta(file);
          const title = file.name.split('/').pop();
          const isHovered = hoveredIcon === file.name;
          const { className, style } = themeStyles[iconTheme](meta.color, meta.glow, isHovered);
          const Icon = meta.icon;

          return (
            <button
              key={file.name}
              onDoubleClick={() => handleOpenFile(file)}
              onContextMenu={(e) => handleContextMenu(e, 'file', { ...file, onOpen: () => handleOpenFile(file) })}
              onMouseEnter={() => setHoveredIcon(file.name)}
              onMouseLeave={() => setHoveredIcon(null)}
              className="w-24 h-28 flex flex-col items-center justify-start space-y-3 rounded-2xl hover:bg-white/10 transition-all duration-300 group p-2"
            >
              <div 
                className={`p-4 rounded-3xl transition-all duration-300 group-hover:scale-110 ${className}`}
                style={style}
              >
                  <Icon size={32} className={iconTheme === 'minimal' ? 'text-white/80' : 'text-white'} />
              </div>
              <span className={`text-[11px] font-bold drop-shadow-lg text-center leading-tight truncate w-full ${iconTheme === 'minimal' ? 'text-white/60 group-hover:text-white' : 'text-white'}`}>
                  {title}
              </span>
            </button>
          );
        })}

      </div>

      <ContextMenu 
        x={contextMenu.x} 
        y={contextMenu.y} 
        visible={contextMenu.visible} 
        type={contextMenu.type}
        target={contextMenu.target}
        onDelete={handleDeleteFile}
        onRename={handleRenameFile}
        onClose={() => setContextMenu({ ...contextMenu, visible: false })} 
      />
    </div>
  );
};

export default Desktop;
