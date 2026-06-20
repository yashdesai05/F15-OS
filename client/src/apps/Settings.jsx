import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useConfigStore, useAuthStore } from '../store';
import { 
    Wallpaper, Type, Palette, LayoutGrid, Folder, RefreshCw, HardDrive, 
    Cpu, Volume2, Sun, Wifi, Bluetooth, User, ShieldAlert, ShieldCheck, 
    Settings as SettingsIcon, LogOut, AppWindow, Key, Info, HelpCircle
} from 'lucide-react';

const WALLPAPERS = [
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=2070',
  'https://images.unsplash.com/photo-1477346611705-65d1883cee1e?auto=format&fit=crop&q=80&w=2070',
  'https://images.unsplash.com/photo-1534067783941-51c9c23ecefd?auto=format&fit=crop&q=80&w=2000',
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=2070',
  'https://images.unsplash.com/photo-1536431311719-398b6704d4cc?auto=format&fit=crop&q=80&w=2000',
];

const FONTS = ['Inter', 'Roboto', 'Outfit', 'Montserrat', 'JetBrains Mono'];

const Settings = () => {
  const { 
    wallpaper, wallpaperType, setWallpaper, 
    fontFamily, setFontFamily,
    iconAlignment, setIconAlignment,
    hideIcons, setHideIcons,
    brightness, setBrightness,
    volume, setVolume,
    wifi, setWifi,
    bluetooth, setBluetooth,
    theme, setTheme,
    pinnedApps, togglePinnedApp
  } = useConfigStore();

  const { user, logout } = useAuthStore();

  const [activeTab, setActiveTab] = useState('system');
  
  // Custom states
  const [deviceName, setDeviceName] = useState(localStorage.getItem('f15_device_name') || 'F15-DESKTOP-PRO');
  const [vfsFiles, setVfsFiles] = useState([]);
  const [localWallpapers, setLocalWallpapers] = useState([]);
  const [isRenaming, setIsRenaming] = useState(false);

  // Accounts password reset states
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });
  const [passwordStatus, setPasswordStatus] = useState({ type: '', msg: '' });

  const fetchVfsFiles = async () => {
    try {
      const res = await axios.get('/api/files');
      setVfsFiles((res.data || []).filter(f => !f.isDir));
    } catch (error) {
      console.error('Failed to fetch VFS files', error);
    }
  };

  const fetchLocalWallpapers = async () => {
    try {
        const res = await axios.get('/api/wallpapers');
        setLocalWallpapers(res.data || []);
    } catch (err) {
        console.error('Failed to fetch local wallpapers', err);
    }
  };

  useEffect(() => {
    fetchVfsFiles();
    fetchLocalWallpapers();
  }, []);

  const handleRenameDevice = () => {
    localStorage.setItem('f15_device_name', deviceName);
    setIsRenaming(true);
    setTimeout(() => setIsRenaming(false), 1500);
  };

  const handleVfsWallpaper = async (fileName) => {
      try {
          const res = await axios.get(`/api/files/${fileName}`);
          const content = res.data.content;
          if (content && content.startsWith('http')) {
              const url = content.trim();
              const isVideo = url.endsWith('.mp4') || url.endsWith('.webm');
              setWallpaper(url, isVideo ? 'video' : 'image');
          } else {
              alert('File content must be a valid URL starting with http/https.');
          }
      } catch {
          console.error('Failed to load VFS wallpaper');
      }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!passwordForm.newPassword) {
        setPasswordStatus({ type: 'error', msg: 'Password cannot be empty.' });
        return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        setPasswordStatus({ type: 'error', msg: 'Passwords do not match.' });
        return;
    }
    try {
        setPasswordStatus({ type: 'loading', msg: 'Updating password...' });
        await axios.post('/api/auth/forgot', {
            email: user?.email,
            newPassword: passwordForm.newPassword
        });
        setPasswordStatus({ type: 'success', msg: 'Password changed successfully!' });
        setPasswordForm({ newPassword: '', confirmPassword: '' });
    } catch (err) {
        setPasswordStatus({ type: 'error', msg: 'Failed to update password.' });
    }
  };

  const sidebarItems = [
    { id: 'system', label: 'System', icon: Cpu },
    { id: 'devices', label: 'Bluetooth & Devices', icon: Bluetooth },
    { id: 'network', label: 'Network & Internet', icon: Wifi },
    { id: 'personalization', label: 'Personalization', icon: Palette },
    { id: 'accounts', label: 'Accounts', icon: User },
    { id: 'apps', label: 'Apps & Taskbar', icon: AppWindow },
  ];

  return (
    <div className="flex h-full bg-[#0d0f11] text-slate-200 select-none font-sans overflow-hidden">
      
      {/* Settings Navigation Sidebar */}
      <div className="w-56 bg-black/30 border-r border-white/5 p-4 flex flex-col justify-between flex-shrink-0">
        <div className="space-y-1">
            <div className="flex items-center space-x-2.5 px-3 py-2 mb-6 text-white font-black uppercase tracking-widest text-xs">
                <SettingsIcon size={18} className="text-blue-500 animate-spin-slow" />
                <span>OS Settings</span>
            </div>

            {sidebarItems.map(item => (
                <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === item.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}`}
                >
                    <item.icon size={16} />
                    <span>{item.label}</span>
                </button>
            ))}
        </div>

        {/* User Info footer */}
        <div className="p-3 bg-white/5 rounded-2xl border border-white/5 flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-[10px] font-black text-white uppercase">
                {user?.username ? user.username.substring(0,2) : 'US'}
            </div>
            <div className="min-w-0 flex-1">
                <div className="text-[10px] font-bold text-slate-200 truncate capitalize">{user?.username || 'Guest'}</div>
                <div className="text-[8px] text-slate-500 font-mono truncate">{user?.email || 'admin@f15os.core'}</div>
            </div>
        </div>
      </div>

      {/* Main Settings Panel */}
      <div className="flex-1 flex flex-col overflow-hidden p-8">
        
        {/* Tab: System */}
        {activeTab === 'system' && (
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 max-w-3xl">
                {/* Header Banner */}
                <div className="flex items-center justify-between p-6 bg-gradient-to-r from-blue-600/10 to-purple-600/10 border border-white/5 rounded-3xl">
                    <div className="flex items-center space-x-4">
                        <div className="p-3 bg-blue-500/10 rounded-2xl text-blue-400">
                            <Info size={28} />
                        </div>
                        <div>
                            <h2 className="text-base font-black tracking-wide">F15 OS Professional</h2>
                            <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">Build 2.0.4 • Enterprise Runtime</p>
                        </div>
                    </div>
                    <div className="text-[10px] bg-emerald-500/10 text-emerald-400 font-black px-3 py-1.5 rounded-full border border-emerald-500/20 uppercase tracking-widest">
                        Activated
                    </div>
                </div>

                {/* Device Rename Card */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                    <div className="flex justify-between items-center">
                        <div>
                            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Device Name</h3>
                            <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Specify a custom hostname for this workstation session</p>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 bg-black/20 px-2 py-1 rounded-lg">{deviceName}</span>
                    </div>
                    <div className="flex space-x-3">
                        <input 
                            type="text" 
                            value={deviceName}
                            onChange={(e) => setDeviceName(e.target.value.replace(/[^a-zA-Z0-9-]/g, ''))}
                            className="flex-1 bg-black/20 border border-white/5 rounded-2xl px-4 py-2 text-xs font-bold font-mono focus:outline-none focus:ring-1 focus:ring-blue-500/30"
                        />
                        <button 
                            onClick={handleRenameDevice}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 active:scale-95 text-xs font-black uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-blue-500/20"
                        >
                            {isRenaming ? 'Saved' : 'Rename'}
                        </button>
                    </div>
                </div>

                {/* Display & Brightness Card */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                    <div className="flex items-center space-x-3 text-slate-300">
                        <Sun size={18} className="text-amber-500" />
                        <span className="text-xs font-black uppercase tracking-wider">Display Brightness</span>
                    </div>
                    <div className="flex items-center space-x-4">
                        <input 
                            type="range" 
                            min="20" 
                            max="100" 
                            value={brightness}
                            onChange={(e) => setBrightness(parseInt(e.target.value))}
                            className="flex-1 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                        <span className="w-12 text-right text-xs font-bold font-mono">{brightness}%</span>
                    </div>
                </div>

                {/* Sound & Audio Card */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                    <div className="flex items-center space-x-3 text-slate-300">
                        <Volume2 size={18} className="text-blue-500" />
                        <span className="text-xs font-black uppercase tracking-wider">System Volume</span>
                    </div>
                    <div className="flex items-center space-x-4">
                        <input 
                            type="range" 
                            min="0" 
                            max="100" 
                            value={volume}
                            onChange={(e) => setVolume(parseInt(e.target.value))}
                            className="flex-1 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                        <span className="w-12 text-right text-xs font-bold font-mono">{volume}%</span>
                    </div>
                </div>

                {/* Disk Analyzer Card */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3 text-slate-300">
                            <HardDrive size={18} className="text-emerald-500" />
                            <span className="text-xs font-black uppercase tracking-wider">Storage Pool</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500">14.2 GB Used / 64.0 GB Total</span>
                    </div>
                    <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full" style={{ width: '22%' }} />
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-center text-[10px] font-bold pt-2">
                        <div className="p-2 bg-black/20 rounded-xl">
                            <div className="text-slate-500 uppercase tracking-widest mb-1">System Files</div>
                            <div className="text-slate-300 font-mono">8.2 GB</div>
                        </div>
                        <div className="p-2 bg-black/20 rounded-xl">
                            <div className="text-slate-500 uppercase tracking-widest mb-1">User Files</div>
                            <div className="text-slate-300 font-mono">6.0 GB</div>
                        </div>
                        <div className="p-2 bg-black/20 rounded-xl">
                            <div className="text-slate-500 uppercase tracking-widest mb-1">Free Space</div>
                            <div className="text-slate-300 font-mono font-bold text-emerald-400">49.8 GB</div>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* Tab: Devices */}
        {activeTab === 'devices' && (
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 max-w-3xl">
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="p-3 bg-blue-500/10 rounded-2xl text-blue-400">
                                <Bluetooth size={24} />
                            </div>
                            <div>
                                <h3 className="text-xs font-black uppercase tracking-wider text-slate-300">Bluetooth Services</h3>
                                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Toggle Bluetooth transceiver module to connect wireless accessories</p>
                            </div>
                        </div>
                        <button 
                            onClick={() => setBluetooth(!bluetooth)}
                            className={`w-12 h-6 rounded-full relative transition-colors ${bluetooth ? 'bg-blue-500' : 'bg-white/10'}`}
                        >
                            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${bluetooth ? 'left-7' : 'left-1'}`} />
                        </button>
                    </div>

                    {bluetooth && (
                        <div className="pt-4 border-t border-white/5 space-y-3">
                            <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">Connected Devices</div>
                            <div className="p-4 bg-black/20 rounded-2xl flex items-center justify-between text-xs font-semibold">
                                <div>Wireless Precision Mouse</div>
                                <div className="text-emerald-500 font-bold">Connected (92% Battery)</div>
                            </div>
                            <div className="p-4 bg-black/20 rounded-2xl flex items-center justify-between text-xs font-semibold opacity-60">
                                <div>F15 Stereo Headphones</div>
                                <div className="text-slate-500">Paired</div>
                            </div>
                            <button className="w-full py-3 bg-white/5 hover:bg-white/10 active:scale-95 rounded-2xl text-xs font-bold text-center transition-all border border-white/5">
                                Add Device
                            </button>
                        </div>
                    )}
                </div>
            </div>
        )}

        {/* Tab: Network */}
        {activeTab === 'network' && (
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 max-w-3xl">
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="p-3 bg-blue-500/10 rounded-2xl text-blue-400">
                                <Wifi size={24} />
                            </div>
                            <div>
                                <h3 className="text-xs font-black uppercase tracking-wider text-slate-300">Wi-Fi Connection</h3>
                                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Connect to local virtual wireless access points</p>
                            </div>
                        </div>
                        <button 
                            onClick={() => setWifi(!wifi)}
                            className={`w-12 h-6 rounded-full relative transition-colors ${wifi ? 'bg-blue-500' : 'bg-white/10'}`}
                        >
                            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${wifi ? 'left-7' : 'left-1'}`} />
                        </button>
                    </div>

                    {wifi ? (
                        <div className="pt-4 border-t border-white/5 space-y-3">
                            <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 font-mono">Active Connection</div>
                            <div className="p-4 bg-black/20 rounded-2xl flex items-center justify-between text-xs font-semibold border border-blue-500/20">
                                <div>
                                    <div className="font-bold">F15-VNET-SECURE</div>
                                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">IP Address: 192.168.1.144</div>
                                </div>
                                <div className="text-blue-400 font-black">Connected</div>
                            </div>
                        </div>
                    ) : (
                        <div className="p-8 text-center text-xs text-slate-500 italic bg-black/10 rounded-2xl border border-white/5">
                            Wi-Fi disabled. Enable to discover networks.
                        </div>
                    )}
                </div>
            </div>
        )}

        {/* Tab: Personalization */}
        {activeTab === 'personalization' && (
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 max-w-3xl">
                
                {/* Theme Selector */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">System Theme</h3>
                    <div className="flex space-x-3">
                        <button 
                            onClick={() => setTheme('dark')}
                            className={`flex-1 py-3.5 rounded-2xl border transition-all text-xs font-bold ${theme === 'dark' ? 'bg-blue-600 border-blue-500 shadow-lg shadow-blue-500/20' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
                        >
                            Dark Mode
                        </button>
                        <button 
                            onClick={() => setTheme('light')}
                            className={`flex-1 py-3.5 rounded-2xl border transition-all text-xs font-bold ${theme === 'light' ? 'bg-blue-600 border-blue-500 shadow-lg shadow-blue-500/20' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
                        >
                            Light Mode
                        </button>
                    </div>
                </div>

                {/* Wallpapers Section */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">System Wallpapers</h3>
                    <div className="grid grid-cols-3 gap-3">
                        {WALLPAPERS.map((wpUrl, i) => (
                            <button 
                                key={i}
                                onClick={() => setWallpaper(wpUrl, 'image')}
                                className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all bg-black ${wallpaper === wpUrl ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-transparent hover:scale-105'}`}
                            >
                                <img src={wpUrl} alt="Wallpaper" className="w-full h-full object-cover" />
                            </button>
                        ))}
                    </div>
                </div>

                {/* Local Premium Wallpapers */}
                {localWallpapers.length > 0 && (
                    <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Live & Premium Collections</h3>
                        <div className="grid grid-cols-2 gap-4">
                            {localWallpapers.map((item, i) => (
                                <button 
                                    key={i}
                                    onClick={() => setWallpaper(item.url, item.type)}
                                    className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all bg-black group ${wallpaper === item.url ? 'border-blue-500 ring-4 ring-blue-500/20 scale-105' : 'border-transparent hover:border-white/10'}`}
                                >
                                    {item.type === 'video' ? (
                                        <video src={item.url} autoPlay muted loop className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                                    ) : (
                                        <img src={item.url} alt={item.title} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                                    )}
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/20 transition-all">
                                        <span className="text-[9px] font-black uppercase tracking-[0.2em] drop-shadow-lg text-center px-4 leading-tight">{item.title}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Typography Card */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Interface Typography</h3>
                    <div className="flex flex-wrap gap-2.5">
                        {FONTS.map(font => (
                            <button
                                key={font}
                                onClick={() => setFontFamily(font)}
                                className={`px-4 py-2.5 rounded-xl border transition-all text-xs font-bold ${fontFamily === font ? 'bg-white text-black border-white' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
                                style={{ fontFamily: font }}
                            >
                                {font}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Wallpapers from Files */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Wallpapers from Files</h3>
                        <button onClick={fetchVfsFiles} className="text-slate-500 hover:text-white transition-colors"><RefreshCw size={14} /></button>
                    </div>
                    <div className="bg-black/20 rounded-2xl border border-white/5 max-h-40 overflow-y-auto custom-scrollbar divide-y divide-white/5">
                        {vfsFiles.length === 0 ? (
                            <div className="p-6 text-center text-xs text-slate-600 italic">No files available. Save image URLs in Notepad.</div>
                        ) : (
                            vfsFiles.map(file => (
                                <div key={file.name} className="flex items-center justify-between p-3.5 hover:bg-white/5 transition-colors text-xs font-semibold">
                                    <div className="flex items-center space-x-3 truncate mr-4">
                                        <Folder size={14} className="text-blue-400" />
                                        <span className="truncate">{file.name}</span>
                                    </div>
                                    <button 
                                        onClick={() => handleVfsWallpaper(file.name)}
                                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all"
                                    >
                                        Set
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        )}

        {/* Tab: Accounts */}
        {activeTab === 'accounts' && (
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 max-w-3xl">
                
                {/* Account Details Banner */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl flex items-center justify-between">
                    <div className="flex items-center space-x-5">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xl font-black text-white shadow-lg uppercase">
                            {user?.username ? user.username.substring(0,2) : 'US'}
                        </div>
                        <div>
                            <h3 className="text-sm font-black capitalize tracking-wide text-slate-200">{user?.username || 'Guest Administrator'}</h3>
                            <p className="text-[10px] text-slate-500 font-semibold font-mono mt-0.5">{user?.email || 'admin@f15os.core'}</p>
                            <div className="flex items-center space-x-1 mt-2 text-[10px] text-emerald-400 font-bold">
                                <ShieldCheck size={14} />
                                <span>Root Privileged Account</span>
                            </div>
                        </div>
                    </div>
                    <button 
                        onClick={logout}
                        className="px-4 py-2 bg-red-600/10 hover:bg-red-600 hover:text-white text-red-400 active:scale-95 text-xs font-black uppercase tracking-widest rounded-2xl transition-all flex items-center space-x-2 border border-red-500/25"
                    >
                        <LogOut size={14} />
                        <span>Log Out</span>
                    </button>
                </div>

                {/* Change Password Form */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                    <div className="flex items-center space-x-3 text-slate-300">
                        <Key size={18} className="text-amber-500" />
                        <span className="text-xs font-black uppercase tracking-wider">Change Password</span>
                    </div>

                    <form onSubmit={handlePasswordChange} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">New Password</label>
                                <input 
                                    type="password" 
                                    value={passwordForm.newPassword}
                                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                                    className="w-full bg-black/20 border border-white/5 rounded-2xl px-4 py-2.5 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-blue-500/30"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Confirm Password</label>
                                <input 
                                    type="password" 
                                    value={passwordForm.confirmPassword}
                                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                                    className="w-full bg-black/20 border border-white/5 rounded-2xl px-4 py-2.5 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-blue-500/30"
                                />
                            </div>
                        </div>

                        {passwordStatus.msg && (
                            <div className={`p-3 rounded-2xl border text-xs font-semibold flex items-center space-x-2 ${passwordStatus.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                                {passwordStatus.type === 'success' ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
                                <span>{passwordStatus.msg}</span>
                            </div>
                        )}

                        <button 
                            type="submit"
                            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 active:scale-95 text-xs font-black uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-blue-500/20"
                        >
                            Update Credentials
                        </button>
                    </form>
                </div>
            </div>
        )}

        {/* Tab: Apps & Taskbar */}
        {activeTab === 'apps' && (
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 max-w-3xl">
                
                {/* Desktop layout choices */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Desktop Shortcuts Settings</h3>
                    
                    <div className="flex justify-between items-center p-3.5 bg-black/20 rounded-2xl border border-white/5">
                        <div>
                            <div className="text-xs font-bold text-slate-200">Hide Icons</div>
                            <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Toggle display visibility of all desktop files and shortcuts</div>
                        </div>
                        <button 
                            onClick={() => setHideIcons(!hideIcons)}
                            className={`w-12 h-6 rounded-full relative transition-colors ${hideIcons ? 'bg-blue-500' : 'bg-white/10'}`}
                        >
                            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${hideIcons ? 'left-7' : 'left-1'}`} />
                        </button>
                    </div>

                    <div className="flex justify-between items-center p-3.5 bg-black/20 rounded-2xl border border-white/5">
                        <div>
                            <div className="text-xs font-bold text-slate-200">Icon Alignment</div>
                            <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Change direction shortcuts align on grid</div>
                        </div>
                        <div className="flex space-x-1.5 bg-black/40 p-1 rounded-xl">
                            {['left', 'center', 'right'].map(align => (
                                <button
                                    key={align}
                                    onClick={() => setIconAlignment(align)}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${iconAlignment === align ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                                >
                                    {align}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Taskbar Pinned Apps */}
                <div className="p-6 bg-white/5 border border-white/5 rounded-3xl space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Taskbar pinned shortcuts</h3>
                    <div className="grid grid-cols-3 gap-3 text-xs font-bold">
                        {['browser', 'vscode', 'explorer', 'terminal', 'notepad', 'paint'].map(appId => {
                            const isPinned = pinnedApps.includes(appId);
                            return (
                                <button
                                    key={appId}
                                    onClick={() => togglePinnedApp(appId)}
                                    className={`p-3.5 rounded-2xl border text-center transition-all capitalize ${isPinned ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-400'}`}
                                >
                                    {appId === 'explorer' ? 'Files' : (appId === 'vscode' ? 'VS Code' : appId)}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        )}

      </div>
    </div>
  );
};

export default Settings;
