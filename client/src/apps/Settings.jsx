import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useConfigStore } from '../store';
import { Wallpaper, Type, Palette, LayoutGrid, Video, Folder, RefreshCw, HardDrive } from 'lucide-react';

const WALLPAPERS = [
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=2070',
  'https://images.unsplash.com/photo-1477346611705-65d1883cee1e?auto=format&fit=crop&q=80&w=2070',
  'https://images.unsplash.com/photo-1534067783941-51c9c23ecefd?auto=format&fit=crop&q=80&w=2000',
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=2070',
  'https://images.unsplash.com/photo-1536431311719-398b6704d4cc?auto=format&fit=crop&q=80&w=2000',
];

const LIVE_WALLPAPERS = [
    { title: 'Abstract Waves', url: 'https://motionarray.imgix.net/preview-1229007-pdtP6O1e6f-low_res.mp4' },
    { title: 'Cyberpunk Grid', url: 'https://cdn.pixabay.com/vimeo/459441112/grid-50854.mp4?width=1280&hash=0c05a2e5d5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5' },
    { title: 'Deep Space', url: 'https://assets.mixkit.co/videos/preview/mixkit-beautiful-outer-space-nebula-41031-large.mp4' },
    { title: 'Relaxing Rain', url: 'https://assets.mixkit.co/videos/preview/mixkit-raindrops-hitting-the-surface-of-a-window-inside-4054-large.mp4' },
];

const LOCAL_COLLECTION = [
    { title: 'Cherry Blossom', url: '/src/wallpaper/large-cherry-blossom-tree.3840x2160.mp4', type: 'video' },
    { title: 'Nissan GTR', url: '/src/wallpaper/nissan-gtr-r34-skyline.3840x2160.mp4', type: 'video' },
    { title: 'Rick & Morty', url: '/src/wallpaper/rick-and-morty-riding-car-moewalls-com.mp4', type: 'video' },
    { title: 'Premium PNG', url: '/src/wallpaper/enhance_94p2urdgntva24yshq29 (1).png', type: 'image' },
    { title: 'Abstract Studio', url: '/src/wallpaper/36653.jpg', type: 'image' },
    { title: 'Desert Peak', url: '/src/wallpaper/5qqlu-dvcfk.jpg', type: 'image' },
];

const FONTS = ['Inter', 'Roboto', 'Outfit', 'Montserrat', 'JetBrains Mono'];

const Settings = () => {
  const { 
    wallpaper, wallpaperType, setWallpaper, 
    fontFamily, setFontFamily,
    iconAlignment, setIconAlignment,
    hideIcons, setHideIcons
  } = useConfigStore();

  const [vfsFiles, setVfsFiles] = useState([]);

  const fetchVfsFiles = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/files');
      setVfsFiles(res.data.filter(f => !f.isDir));
    } catch (error) {
      console.error('Failed to fetch VFS files', error);
    }
  };

  useEffect(() => {
    const init = async () => {
        await fetchVfsFiles();
    };
    init();
  }, []);

  const handleVfsWallpaper = async (fileName) => {
      try {
          const res = await axios.get(`http://localhost:5000/api/files/${fileName}`);
          const content = res.data.content;
          if (content.startsWith('http')) {
              const url = content.trim();
              const isVideo = url.endsWith('.mp4') || url.endsWith('.webm');
              setWallpaper(url, isVideo ? 'video' : 'image');
          } else {
              alert('File content must be a valid URL to use as wallpaper.');
          }
      } catch {
          console.error('Failed to load VFS wallpaper');
      }
  };

  return (
    <div className="flex flex-col h-full bg-[#1a1c1e] text-white/90 overflow-hidden font-sans">
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <div className="w-48 bg-black/20 p-4 border-r border-white/5 space-y-2 flex-shrink-0">
            <button className="w-full flex items-center space-x-3 px-3 py-2 bg-blue-500/20 text-blue-400 rounded-xl text-sm font-medium">
                <Palette size={18} />
                <span>Personalization</span>
            </button>
            <button className="w-full flex items-center space-x-3 px-3 py-2 hover:bg-white/5 text-white/60 rounded-xl text-sm font-medium transition-colors">
                <LayoutGrid size={18} />
                <span>System</span>
            </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-12 pb-20 scrollbar-hide">
            {/* Local Collection */}
            <section>
                <div className="flex items-center space-x-3 mb-6">
                    <HardDrive className="text-green-400" size={24} />
                    <h2 className="text-xl font-bold">Local Premium Collection</h2>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    {LOCAL_COLLECTION.map((item, i) => (
                        <button 
                            key={i}
                            onClick={() => setWallpaper(item.url, item.type)}
                            className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all bg-black group ${wallpaper === item.url ? 'border-blue-500 ring-4 ring-blue-500/20 scale-105' : 'border-transparent hover:border-white/10'}`}
                        >
                            {item.type === 'video' ? (
                                <video src={item.url} muted className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                            ) : (
                                <img src={item.url} alt={item.title} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                            )}
                            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                                <span className="text-xs font-bold uppercase tracking-widest">{item.title}</span>
                            </div>
                        </button>
                    ))}
                </div>
            </section>

            {/* Static Wallpapers */}
            <section>
                <div className="flex items-center space-x-3 mb-6">
                    <Wallpaper className="text-blue-400" size={24} />
                    <h2 className="text-xl font-bold">Online Landscapes</h2>
                </div>
                <div className="grid grid-cols-3 gap-4">
                    {WALLPAPERS.map((wp, i) => (
                        <button 
                            key={i}
                            onClick={() => setWallpaper(wp, 'image')}
                            className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all ${wallpaper === wp && wallpaperType === 'image' ? 'border-blue-500 ring-4 ring-blue-500/20 scale-105' : 'border-transparent hover:border-white/20'}`}
                        >
                            <img src={wp} alt="Wallpaper" className="w-full h-full object-cover" />
                        </button>
                    ))}
                </div>
            </section>

            {/* Live Wallpapers */}
            <section>
                <div className="flex items-center space-x-3 mb-6">
                    <Video className="text-purple-400" size={24} />
                    <h2 className="text-xl font-bold">Live Stream Presets</h2>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    {LIVE_WALLPAPERS.map((lw, i) => (
                        <button 
                            key={i}
                            onClick={() => setWallpaper(lw.url, 'video')}
                            className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all bg-black group ${wallpaper === lw.url && wallpaperType === 'video' ? 'border-blue-500 ring-4 ring-blue-500/20 scale-105' : 'border-transparent hover:border-white/10'}`}
                        >
                            <video src={lw.url} muted className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                                <span className="text-xs font-bold uppercase tracking-widest">{lw.title}</span>
                            </div>
                        </button>
                    ))}
                </div>
            </section>

            {/* Typography Section */}
            <section>
                <div className="flex items-center space-x-3 mb-6">
                    <Type className="text-orange-400" size={24} />
                    <h2 className="text-xl font-bold">Typography</h2>
                </div>
                <div className="flex flex-wrap gap-3">
                    {FONTS.map(font => (
                        <button
                            key={font}
                            onClick={() => setFontFamily(font)}
                            className={`px-6 py-3 rounded-2xl border transition-all text-sm font-medium ${fontFamily === font ? 'bg-white text-black border-white' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
                            style={{ fontFamily: font }}
                        >
                            {font}
                        </button>
                    ))}
                </div>
            </section>

            {/* Wallpapers from Files */}
            <section>
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-3">
                        <Folder className="text-yellow-400" size={24} />
                        <h2 className="text-xl font-bold">Wallpapers from Files</h2>
                    </div>
                    <RefreshCw size={16} className="cursor-pointer opacity-40 hover:opacity-100" onClick={fetchVfsFiles} />
                </div>
                <div className="bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
                    {vfsFiles.length === 0 ? (
                        <div className="p-8 text-center text-sm text-white/40 italic">
                            No files found in VFS. Save a URL in Notepad to use it as wallpaper.
                        </div>
                    ) : (
                        <div className="divide-y divide-white/5">
                            {vfsFiles.map(file => (
                                <div key={file.name} className="flex items-center justify-between p-4 hover:bg-white/5 transition-colors group">
                                    <div className="flex items-center space-x-4">
                                        <div className="p-2 bg-blue-500/10 rounded-lg">
                                            <Folder size={18} className="text-blue-400" />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-sm font-medium">{file.name}</span>
                                            <span className="text-[10px] opacity-40 uppercase tracking-widest">VFS File</span>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => handleVfsWallpaper(file.name)}
                                        className="px-4 py-1.5 bg-blue-500 rounded-lg text-xs font-bold opacity-0 group-hover:opacity-100 transition-all hover:bg-blue-600"
                                    >
                                        Set as Wallpaper
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>
            {/* Desktop Layout Section */}
            <section>
                <div className="flex items-center space-x-3 mb-6">
                    <LayoutGrid className="text-pink-400" size={24} />
                    <h2 className="text-xl font-bold">Desktop Layout</h2>
                </div>
                <div className="flex space-x-4 mb-8">
                    {['left', 'center', 'right'].map(align => (
                        <button
                            key={align}
                            onClick={() => setIconAlignment(align)}
                            className={`flex-1 py-4 rounded-2xl border transition-all text-sm font-bold capitalize ${iconAlignment === align ? 'bg-blue-500 border-blue-400' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
                        >
                            {align}
                        </button>
                    ))}
                </div>

                <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10">
                    <div>
                        <div className="font-bold">Hide Desktop Icons</div>
                        <div className="text-xs text-white/40">Keep your desktop clean by hiding all shortcuts</div>
                    </div>
                    <button 
                        onClick={() => setHideIcons(!hideIcons)}
                        className={`w-12 h-6 rounded-full relative transition-colors ${hideIcons ? 'bg-blue-500' : 'bg-white/10'}`}
                    >
                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${hideIcons ? 'left-7' : 'left-1'}`} />
                    </button>
                </div>
            </section>
        </div>
      </div>
    </div>
  );
};

export default Settings;
