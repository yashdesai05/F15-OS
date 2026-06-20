import React from 'react';
import axios from 'axios';
import { AnimatePresence, motion } from 'framer-motion';
import { 
    LayoutGrid, EyeOff, Layout, AlignLeft, AlignCenter, AlignRight, 
    Wallpaper, RefreshCw, FolderPlus, FilePlus, Play, Trash2, Edit 
} from 'lucide-react';
import { useConfigStore, useWindowStore, useDialogStore } from '../store';

const ContextMenu = ({ x, y, visible, onClose, type = 'bg', target = null, onDelete = null, onRename = null }) => {
  const { setIconAlignment, hideIcons, setHideIcons } = useConfigStore();
  const { openWindow } = useWindowStore();
  const { openPrompt, openAlert } = useDialogStore();

  if (!visible) return null;

  let menuItems = [];

  if (type === 'bg') {
    menuItems = [
      { 
          label: 'Refresh', 
          icon: RefreshCw, 
          action: () => {
              window.dispatchEvent(new CustomEvent('refresh_desktop'));
          } 
      },
      {
          label: 'New Folder',
          icon: FolderPlus,
          action: () => {
              openPrompt('Create Folder', 'Enter new folder name:', 'New Folder', async (name) => {
                  if (!name) return;
                  const sanitizedName = name.replace(/[/\\]/g, '');
                  try {
                      await axios.post('/api/files', { name: `Desktop/${sanitizedName}`, isDir: true });
                      window.dispatchEvent(new CustomEvent('refresh_desktop'));
                  } catch {
                      openAlert('Error', 'Failed to create folder.');
                  }
              });
          }
      },
      {
          label: 'New File',
          icon: FilePlus,
          action: () => {
              openPrompt('Create File', 'Enter new file name:', 'New File.txt', async (name) => {
                  if (!name) return;
                  const sanitizedName = name.replace(/[/\\]/g, '');
                  try {
                      await axios.post('/api/files', { name: `Desktop/${sanitizedName}`, content: '', isDir: false });
                      window.dispatchEvent(new CustomEvent('refresh_desktop'));
                  } catch {
                      openAlert('Error', 'Failed to create file.');
                  }
              });
          }
      },
      { 
          label: 'Sort Icons', 
          icon: LayoutGrid,
          submenu: [
              { label: 'Left', icon: AlignLeft, action: () => setIconAlignment('left') },
              { label: 'Center', icon: AlignCenter, action: () => setIconAlignment('center') },
              { label: 'Right', icon: AlignRight, action: () => setIconAlignment('right') },
          ]
      },
      { 
          label: hideIcons ? 'Show Icons' : 'Hide Icons', 
          icon: EyeOff, 
          action: () => setHideIcons(!hideIcons) 
      },
      { 
          label: 'Change Wallpaper', 
          icon: Wallpaper, 
          action: () => openWindow({ id: 'settings', title: 'Settings', icon: Layout }) 
      },
    ];
  } else if (type === 'file') {
    menuItems = [
      {
          label: 'Open',
          icon: Play,
          action: () => {
              if (target.onOpen) target.onOpen();
          }
      },
      {
          label: 'Rename',
          icon: Edit,
          action: () => {
              if (onRename) onRename(target);
          }
      },
      {
          label: 'Delete',
          icon: Trash2,
          className: 'text-red-400 hover:text-red-300 hover:bg-red-500/10',
          action: () => {
              if (onDelete) onDelete(target);
          }
      }
    ];
  } else if (type === 'shortcut') {
    menuItems = [
      {
          label: 'Open Application',
          icon: Play,
          action: () => {
              openWindow(target);
          }
      }
    ];
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed z-[10000] w-56 glass-dark rounded-xl border border-white/10 py-1.5 shadow-2xl backdrop-blur-2xl"
        style={{ left: x, top: y }}
        onClick={(e) => e.stopPropagation()}
      >
        {menuItems.map((item, idx) => (
          <div key={idx} className="relative group px-1">
            <button
              onClick={() => {
                if (item.action) {
                  item.action();
                  onClose();
                }
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white rounded-lg transition-colors group ${item.className || ''}`}
            >
              <div className="flex items-center space-x-3">
                <item.icon size={16} />
                <span>{item.label}</span>
              </div>
              {item.submenu && <ChevronRight size={14} className="opacity-40" />}
            </button>

            {/* Submenu */}
            {item.submenu && (
              <div className="absolute left-full top-0 ml-1 hidden group-hover:block w-40 glass-dark rounded-xl border border-white/10 py-1.5 shadow-2xl">
                {item.submenu.map((sub, sIdx) => (
                  <button
                    key={sIdx}
                    onClick={() => {
                        sub.action();
                        onClose();
                    }}
                    className="w-full flex items-center space-x-3 px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white rounded-lg transition-colors"
                  >
                    <sub.icon size={14} />
                    <span>{sub.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </motion.div>
    </AnimatePresence>
  );
};

const ChevronRight = ({ size, className }) => (
    <svg 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className={className}
    >
        <path d="m9 18 6-6-6-6"/>
    </svg>
);

export default ContextMenu;
