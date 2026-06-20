import React, { useState, useEffect } from 'react';
import { useDialogStore } from '../store';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Info, Check, X } from 'lucide-react';

const DialogModal = () => {
    const { isOpen, title, message, type, defaultValue, onConfirm, onCancel, onAlternative, closeDialog } = useDialogStore();
    const [inputValue, setInputValue] = useState(defaultValue || '');

    useEffect(() => {
        if (isOpen) {
            setInputValue(defaultValue || '');
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (type === 'prompt' && !inputValue.trim()) return;
        if (onConfirm) onConfirm(type === 'prompt' ? inputValue : undefined);
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[99999] flex items-center justify-center pointer-events-auto">
                {/* Backdrop */}
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onCancel || closeDialog}
                    className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                />
                
                {/* Modal */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -20 }}
                    className="relative bg-[#1a1c1e] w-[400px] border border-white/10 rounded-2xl shadow-2xl overflow-hidden font-sans flex flex-col"
                >
                    {/* Header */}
                    <div className="bg-[#121416] px-5 py-4 flex items-center space-x-3 border-b border-white/5">
                        <div className={`p-2 rounded-xl ${type === 'alert' ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'}`}>
                            {type === 'alert' ? <AlertTriangle size={18} /> : <Info size={18} />}
                        </div>
                        <h3 className="font-bold text-white tracking-wide text-sm">{title}</h3>
                    </div>

                    {/* Body */}
                    <form onSubmit={handleSubmit} className="p-6 flex flex-col space-y-5">
                        <p className="text-white/70 text-sm leading-relaxed">{message}</p>
                        
                        {type === 'prompt' && (
                            <input
                                type="text"
                                autoFocus
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all placeholder-white/20"
                                placeholder="Enter value..."
                                spellCheck={false}
                            />
                        )}

                        {/* Footer */}
                        <div className="flex items-center justify-end space-x-3 pt-2">
                            {type === 'three-choice' ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={onCancel || closeDialog}
                                        className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest text-white/50 hover:text-white hover:bg-white/5 transition-all outline-none"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onAlternative}
                                        className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest text-red-400 hover:text-white hover:bg-red-500 transition-all active:scale-95 outline-none border border-red-500/30"
                                    >
                                        Don't Save
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onConfirm()}
                                        className="flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-all active:scale-95 outline-none"
                                    >
                                        <Check size={14} />
                                        <span>Save</span>
                                    </button>
                                </>
                            ) : (
                                <>
                                    {(type === 'prompt' || type === 'confirm') && (
                                        <button
                                            type="button"
                                            onClick={onCancel || closeDialog}
                                            className="px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-widest text-white/50 hover:text-white hover:bg-white/5 transition-all outline-none"
                                        >
                                            Cancel
                                        </button>
                                    )}
                                    <button
                                        type="submit"
                                        className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest text-white transition-all active:scale-95 outline-none ${
                                            type === 'alert' 
                                                ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/20' 
                                                : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20'
                                        }`}
                                    >
                                        {type === 'alert' ? <X size={14} /> : <Check size={14} />}
                                        <span>{type === 'alert' ? 'Close' : 'Confirm'}</span>
                                    </button>
                                </>
                            )}
                        </div>
                    </form>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default DialogModal;
