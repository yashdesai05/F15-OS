import React, { useState } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { useConfigStore, useAuthStore } from '../store';
import { 
    Search, FileText, Terminal as TerminalIcon, Settings, Folder, 
    Github as GithubIcon, Globe, Code, Palette, FileText as WordIcon, 
    Table, Presentation as SlideIcon, Pin, PinOff, LogOut, Gamepad2,
    Zap, Grid2X2, Activity, Calculator
} from 'lucide-react';

const APPS = [
  { id: 'explorer', title: 'Files', icon: Folder, color: 'text-yellow-400' },
  { id: 'browser', title: 'Browser', icon: Globe, color: 'text-blue-400' },
  { id: 'vscode', title: 'VS Code', icon: Code, color: 'text-indigo-400' },
  { id: 'word', title: 'Word', icon: WordIcon, color: 'text-blue-600' },
  { id: 'excel', title: 'Excel', icon: Table, color: 'text-green-600' },
  { id: 'powerpoint', title: 'PowerPoint', icon: SlideIcon, color: 'text-orange-600' },
  { id: 'notepad', title: 'Notepad', icon: FileText, color: 'text-blue-400' },
  { id: 'calculator', title: 'Calculator', icon: Calculator, color: 'text-cyan-400' },
  { id: 'taskmanager', title: 'Task Manager', icon: Activity, color: 'text-slate-400' },
  { id: 'paint', title: 'Paint', icon: Palette, color: 'text-pink-400' },
  { id: 'terminal', title: 'Terminal', icon: TerminalIcon, color: 'text-green-400' },
  { id: 'settings', title: 'Settings', icon: Settings, color: 'text-gray-400' },
  { id: 'github', title: 'GitHub', icon: GithubIcon, color: 'text-white' },
  { id: 'dino', title: 'Dino Game', icon: Gamepad2, color: 'text-orange-500' },
  { id: 'snake', title: 'Snake', icon: Zap, color: 'text-green-400' },
  { id: 'tictactoe', title: 'Tic Tac Toe', icon: Grid2X2, color: 'text-blue-400' },
];

const StartMenu = ({ isOpen, onClose, onAppOpen }) => {
  const [search, setSearch] = useState('');
  const { pinnedApps, togglePinnedApp } = useConfigStore();
  const { user, logout } = useAuthStore();

  const filteredApps = APPS.filter(app => 
    app.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-[9998]" onClick={onClose} />
          
          <motion.div
            initial={{ y: 20, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.95 }}
            className="fixed bottom-14 left-2 w-[420px] h-[540px] glass-dark rounded-3xl z-[9999] p-7 shadow-2xl border border-white/10 flex flex-col backdrop-blur-3xl"
          >
            {/* Search Bar */}
            <div className="relative mb-8">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={18} />
              <input
                type="text"
                placeholder="Search apps, files, and settings"
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all placeholder:text-white/20"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
              />
            </div>

            {/* Apps Grid */}
            <div className="flex-1 overflow-y-auto no-scrollbar pr-1">
              <h3 className="text-[10px] font-black text-white/20 mb-5 px-1 uppercase tracking-[0.2em]">All Applications</h3>
              <div className="grid grid-cols-4 gap-y-6 gap-x-2">
                {filteredApps.map((app) => {
                  const isPinned = pinnedApps.includes(app.id);
                  return (
                    <div key={app.id} className="relative group">
                        <button
                            onClick={() => {
                                onAppOpen(app);
                                onClose();
                            }}
                            className="w-full flex flex-col items-center space-y-3 p-2 rounded-2xl hover:bg-white/5 transition-all duration-300"
                        >
                            <div className={`p-4 rounded-2xl bg-white/5 group-hover:bg-white/10 group-hover:scale-110 transition-all duration-300 ${app.color}`}>
                                <app.icon size={26} />
                            </div>
                            <span className="text-[10px] font-bold text-white/60 group-hover:text-white text-center truncate w-full px-1">
                                {app.title}
                            </span>
                        </button>
                        
                        {/* Pin Button */}
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                togglePinnedApp(app.id);
                            }}
                            className={`absolute top-1 right-1 p-1.5 rounded-full backdrop-blur-md transition-all duration-300 opacity-0 group-hover:opacity-100 ${isPinned ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/40' : 'bg-white/10 text-white/40 hover:text-white hover:bg-white/20'}`}
                            title={isPinned ? 'Unpin from Taskbar' : 'Pin to Taskbar'}
                        >
                            {isPinned ? <PinOff size={10} /> : <Pin size={10} />}
                        </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-black text-xs shadow-lg shadow-blue-500/20 uppercase tracking-widest">
                  {user?.username ? user.username.substring(0, 2) : 'F1'}
                </div>
                <div>
                  <div className="text-sm font-bold text-white capitalize">{user?.username || 'Guest User'}</div>
                  <div className="text-[9px] text-white/30 font-mono tracking-widest uppercase">{user?.email || 'System Admin'}</div>
                </div>
              </div>
              <div className="flex space-x-2">
                <button className="p-2.5 hover:bg-white/10 rounded-xl text-white/40 hover:text-white transition-all">
                    <GithubIcon size={18} />
                </button>
                <button className="p-2.5 hover:bg-white/10 rounded-xl text-white/40 hover:text-white transition-all">
                    <Settings size={18} />
                </button>
                <button 
                    onClick={() => {
                        logout();
                        onClose();
                    }} 
                    className="p-2.5 hover:bg-red-500/10 rounded-xl text-white/40 hover:text-red-400 transition-all font-bold"
                    title="Log Out"
                >
                    <LogOut size={16} />
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default StartMenu;
