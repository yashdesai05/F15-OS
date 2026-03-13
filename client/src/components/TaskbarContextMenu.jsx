import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    ChevronRight, Plus, Square, Pin, PinOff, X 
} from 'lucide-react';
import { useConfigStore, useWindowStore } from '../store';

const TaskbarContextMenu = ({ appId, x, onClose, appTitle, isPinned }) => {
    const { togglePinnedApp } = useConfigStore();
    const { windows, closeWindow, openWindow } = useWindowStore();

    const appWindows = windows.filter(w => w.id === appId);

    const handleAction = (action) => {
        switch (action) {
            case 'pin':
                togglePinnedApp(appId);
                break;
            case 'quit':
                appWindows.forEach(w => closeWindow(w.id));
                break;
            case 'new':
                openWindow({ id: appId, title: appTitle }, true);
                break;
            default:
                break;
        }
        onClose();
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[10000]" onClick={onClose} onContextMenu={(e) => { e.preventDefault(); onClose(); }} />
            <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 10 }}
                style={{ left: x, bottom: '52px' }}
                className="fixed w-56 bg-[#141414] border border-white/10 rounded-xl shadow-2xl py-2 z-[10001] overflow-hidden"
            >
                {/* List of open windows if multiple */}
                {appWindows.length > 0 && (
                    <div className="px-1 border-b border-white/10 pb-1 mb-1">
                         <div className="flex items-center justify-between px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-white/20">
                            <span>Active Instances</span>
                            <ChevronRight size={12} />
                        </div>
                        {appWindows.map((win, idx) => (
                             <button 
                                key={win.id}
                                onClick={() => { windows.find(w => w.id === win.id) && useWindowStore.getState().focusWindow(win.id); onClose(); }}
                                className="w-full text-left px-3 py-1.5 text-[11px] text-white/60 hover:text-white hover:bg-white/5 transition-colors flex items-center space-x-2"
                             >
                                <div className="w-1 h-1 rounded-full bg-blue-500" />
                                <span className="truncate">{win.title || `${appTitle} ${idx + 1}`}</span>
                             </button>
                        ))}
                    </div>
                )}

                <ContextItem 
                    icon={Plus} 
                    label="New Window" 
                    onClick={() => handleAction('new')} 
                />
                <ContextItem 
                    icon={Square} 
                    label="New Empty Window" 
                    onClick={() => handleAction('new')} 
                />
                
                <div className="h-[1px] bg-white/10 my-1 mx-2" />

                <ContextItem 
                    icon={isPinned ? PinOff : Pin} 
                    label={isPinned ? "Unpin" : "Pin to Taskbar"} 
                    onClick={() => handleAction('pin')} 
                />

                <div className="h-[1px] bg-white/10 my-1 mx-2" />

                <ContextItem 
                    icon={X} 
                    label="Quit" 
                    danger
                    onClick={() => handleAction('quit')} 
                />
            </motion.div>
        </AnimatePresence>
    );
};

const ContextItem = ({ icon: Icon, label, onClick, danger, subText }) => {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center justify-between px-3 py-2.5 text-[13px] font-medium transition-colors ${danger ? 'text-red-400 hover:bg-red-500/10' : 'text-white/90 hover:bg-white/10 hover:text-white'}`}
        >
            <div className="flex items-center space-x-3">
                {Icon && <Icon size={16} className={danger ? 'text-red-400' : 'text-white/40'} />}
                <div className="flex flex-col items-start leading-tight">
                    <span>{label}</span>
                    {subText && <span className="text-[9px] opacity-40">{subText}</span>}
                </div>
            </div>
        </button>
    );
};

export default TaskbarContextMenu;
