import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Wifi, WifiOff, Bluetooth, Moon, Sun, Volume2, 
    Settings, Zap, Shield, Plane, Battery, Monitor
} from 'lucide-react';
import { useConfigStore, useAuthStore } from '../store';

const ControlCenter = ({ isOpen, onClose }) => {
    const { 
        theme, setTheme, 
        brightness, setBrightness, 
        volume, setVolume,
        wifi, setWifi,
        bluetooth, setBluetooth,
        saveSettings
    } = useConfigStore();
    const { token } = useAuthStore();

    const handleToggle = (setter, value) => {
        setter(!value);
        // Persist to DB
        if (token) {
            setTimeout(() => saveSettings(token), 100);
        }
    };

    const handleSliderChange = (setter, e) => {
        setter(parseInt(e.target.value));
        if (token) {
            // Debounce save might be better, but for now simple timeout
            clearTimeout(window.saveSettingsTimeout);
            window.saveSettingsTimeout = setTimeout(() => saveSettings(token), 1000);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <div className="fixed inset-0 z-[9998]" onClick={onClose} />
                    <motion.div
                        initial={{ y: 20, opacity: 0, scale: 0.95 }}
                        animate={{ y: 0, opacity: 1, scale: 1 }}
                        exit={{ y: 20, opacity: 0, scale: 0.95 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        className="fixed bottom-14 right-2 w-[340px] glass-dark rounded-[2rem] z-[9999] p-6 shadow-2xl border border-white/10 flex flex-col backdrop-blur-3xl"
                    >
                        {/* Status Grid */}
                        <div className="grid grid-cols-2 gap-3 mb-6">
                            {/* Wi-Fi */}
                            <button 
                                onClick={() => handleToggle(setWifi, wifi)}
                                className={`flex items-center space-x-3 p-3 rounded-2xl transition-all ${wifi ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20' : 'bg-white/5 text-white/40 hover:bg-white/10'}`}
                            >
                                <div className={`p-2 rounded-xl ${wifi ? 'bg-white/20' : 'bg-white/5'}`}>
                                    {wifi ? <Wifi size={18} /> : <WifiOff size={18} />}
                                </div>
                                <div className="text-left">
                                    <div className="text-[10px] font-black uppercase tracking-widest opacity-50">Wi-Fi</div>
                                    <div className="text-xs font-bold">{wifi ? 'Connected' : 'Off'}</div>
                                </div>
                            </button>

                            {/* Bluetooth */}
                            <button 
                                onClick={() => handleToggle(setBluetooth, bluetooth)}
                                className={`flex items-center space-x-3 p-3 rounded-2xl transition-all ${bluetooth ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20' : 'bg-white/5 text-white/40 hover:bg-white/10'}`}
                            >
                                <div className={`p-2 rounded-xl ${bluetooth ? 'bg-white/20' : 'bg-white/5'}`}>
                                    <Bluetooth size={18} />
                                </div>
                                <div className="text-left">
                                    <div className="text-[10px] font-black uppercase tracking-widest opacity-50">Bluetooth</div>
                                    <div className="text-xs font-bold">{bluetooth ? 'On' : 'Off'}</div>
                                </div>
                            </button>

                            {/* Dark Mode */}
                            <button 
                                onClick={() => handleToggle(setTheme, theme === 'dark' ? 'light' : 'dark')}
                                className={`flex items-center space-x-3 p-3 rounded-2xl transition-all ${theme === 'dark' ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/20' : 'bg-amber-400 text-white shadow-lg shadow-amber-400/20'}`}
                            >
                                <div className={`p-2 rounded-xl ${theme === 'dark' ? 'bg-white/20' : 'bg-white/20'}`}>
                                    {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
                                </div>
                                <div className="text-left">
                                    <div className="text-[10px] font-black uppercase tracking-widest opacity-50">Theme</div>
                                    <div className="text-xs font-bold capitalize">{theme}</div>
                                </div>
                            </button>

                            {/* Airplane Mode (Static for now) */}
                            <button className="flex items-center space-x-3 p-3 rounded-2xl bg-white/5 text-white/40 hover:bg-white/10 transition-all">
                                <div className="p-2 rounded-xl bg-white/5">
                                    <Plane size={18} />
                                </div>
                                <div className="text-left">
                                    <div className="text-[10px] font-black uppercase tracking-widest opacity-50">Airplane</div>
                                    <div className="text-xs font-bold">Off</div>
                                </div>
                            </button>
                        </div>

                        {/* Sliders Area */}
                        <div className="space-y-6 p-4 rounded-3xl bg-white/5 border border-white/5 mb-6">
                            {/* Brightness */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2 text-white/40">
                                        <Monitor size={14} />
                                        <span className="text-[10px] font-black uppercase tracking-wider">Brightness</span>
                                    </div>
                                    <span className="text-[10px] font-mono text-white/30">{brightness}%</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="0" max="100" 
                                    value={brightness}
                                    onChange={(e) => handleSliderChange(setBrightness, e)}
                                    className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 transition-all"
                                />
                            </div>

                            {/* Volume */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2 text-white/40">
                                        <Volume2 size={14} />
                                        <span className="text-[10px] font-black uppercase tracking-wider">Sound</span>
                                    </div>
                                    <span className="text-[10px] font-mono text-white/30">{volume}%</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="0" max="100" 
                                    value={volume}
                                    onChange={(e) => handleSliderChange(setVolume, e)}
                                    className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-purple-500 hover:accent-purple-400 transition-all"
                                />
                            </div>
                        </div>

                        {/* Bottom Quick Actions */}
                        <div className="flex items-center justify-between px-2">
                            <div className="flex items-center space-x-4">
                                <button className="p-2.5 rounded-xl bg-white/5 text-white/40 hover:text-blue-400 transition-all"><Battery size={18} /></button>
                                <button className="p-2.5 rounded-xl bg-white/5 text-white/40 hover:text-green-400 transition-all"><Zap size={18} /></button>
                                <button className="p-2.5 rounded-xl bg-white/5 text-white/40 hover:text-red-400 transition-all"><Shield size={18} /></button>
                            </div>
                            <button className="p-2.5 rounded-xl bg-white/10 text-white/80 hover:bg-white/20 transition-all">
                                <Settings size={18} />
                            </button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default ControlCenter;
