import React, { useEffect } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Bell, BellOff, X, CheckCircle2, 
    Info, AlertCircle, Trash2, 
    MoreVertical, ChevronRight, 
    CheckCheck
} from 'lucide-react';
import { useNotificationStore, useAuthStore } from '../store';

const NotificationCenter = ({ isOpen, onClose }) => {
    const { notifications, fetchNotifications, markAsRead, clearAll } = useNotificationStore();
    const { token } = useAuthStore();

    useEffect(() => {
        if (isOpen && token) {
            fetchNotifications(token);
        }
    }, [isOpen, token, fetchNotifications]);

    const getTimeString = (timestamp) => {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        if (isNaN(date.getTime())) return '';
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getIcon = (type) => {
        switch (type) {
            case 'success': return <CheckCircle2 className="text-green-400" size={16} />;
            case 'warning': return <AlertCircle className="text-yellow-400" size={16} />;
            case 'error': return <AlertCircle className="text-red-400" size={16} />;
            default: return <Info className="text-blue-400" size={16} />;
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <div className="fixed inset-0 z-[9998]" onClick={onClose} />
                    <motion.div
                        initial={{ x: 400, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: 400, opacity: 0 }}
                        transition={{ type: "spring", damping: 30, stiffness: 300 }}
                        className="fixed top-0 right-0 w-[380px] h-screen glass-dark z-[9999] shadow-2xl border-l border-white/10 flex flex-col backdrop-blur-3xl"
                    >
                        {/* Header */}
                        <div className="p-8 pb-6 flex items-center justify-between border-b border-white/10">
                            <div>
                                <h2 className="text-2xl font-black text-white tracking-tight italic uppercase">Alerts</h2>
                                <p className="text-[10px] font-black uppercase text-white/20 tracking-[0.3em] mt-1">Notification Center</p>
                            </div>
                            <button 
                                onClick={onClose}
                                className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl text-white/40 hover:text-white transition-all shadow-xl border border-white/5"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Quick Actions */}
                        <div className="flex items-center justify-between px-8 py-4 bg-white/[0.02]">
                            <span className="text-[10px] font-black uppercase text-white/25 tracking-[0.2em]">Showing Last {notifications.length}</span>
                            <div className="flex space-x-2">
                                <button 
                                    onClick={() => clearAll(token)}
                                    className="p-2 bg-white/5 hover:bg-red-500/10 hover:text-red-400 rounded-xl transition-all border border-white/5 flex items-center space-x-2 text-[9px] font-black uppercase tracking-widest text-white/30"
                                >
                                    <Trash2 size={12} />
                                    <span>Clear All</span>
                                </button>
                            </div>
                        </div>

                        {/* Notifications List */}
                        <div className="flex-1 overflow-y-auto no-scrollbar space-y-3 p-6">
                            {notifications.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center space-y-4 opacity-20">
                                    <div className="w-20 h-20 rounded-full border-2 border-dashed border-white flex items-center justify-center">
                                        <BellOff size={32} strokeWidth={1} />
                                    </div>
                                    <p className="text-sm font-bold uppercase tracking-[0.3em] text-center">Empty Feed</p>
                                </div>
                            ) : (
                                notifications.map((n) => (
                                    <motion.div 
                                        layout
                                        key={n.id}
                                        initial={{ x: 20, opacity: 0 }}
                                        animate={{ x: 0, opacity: 1 }}
                                        className={`group relative p-5 rounded-[2rem] border transition-all duration-300 flex space-x-4 cursor-pointer ${
                                            n.is_read ? 'bg-white/[0.02] border-white/5 opacity-60 hover:opacity-100 hover:bg-white/[0.04]' : 'bg-white/[0.05] border-white/10 shadow-lg shadow-black/20 hover:bg-white/[0.08]'
                                        }`}
                                        onClick={() => !n.is_read && markAsRead(token, n.id)}
                                    >
                                        {!n.is_read && (
                                            <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                                        )}
                                        
                                        <div className="flex-shrink-0 pt-1">
                                            <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center shadow-xl border border-white/5 group-hover:scale-110 transition-transform duration-300">
                                                {getIcon(n.type)}
                                            </div>
                                        </div>

                                        <div className="flex-1 space-y-1">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-black uppercase tracking-widest text-white/30">{n.type || 'system'}</span>
                                                <span className="text-[10px] font-mono text-white/20">{getTimeString(n.timestamp)}</span>
                                            </div>
                                            <p className={`text-sm tracking-tight leading-relaxed ${n.is_read ? 'text-white/40' : 'text-white/90 font-medium'}`}>
                                                {n.message}
                                            </p>
                                        </div>

                                        <div className="flex flex-col items-center justify-between py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button className="text-white/20 hover:text-white transition-all"><X size={14} /></button>
                                            <ChevronRight size={14} className="text-white/20" />
                                        </div>
                                    </motion.div>
                                ))
                            )}
                        </div>

                        {/* Footer (Mark all as read) */}
                        {notifications.some(n => !n.is_read) && (
                            <div className="p-6">
                                <button className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-2xl flex items-center justify-center space-x-3 transition-all shadow-xl group">
                                    <CheckCheck size={18} />
                                    <span className="text-xs font-black uppercase tracking-widest">Mark All Read</span>
                                </button>
                            </div>
                        )}
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default NotificationCenter;
