import React, { useState } from 'react';
import axios from 'axios';
import { 
    Globe, ArrowLeft, ArrowRight, RotateCw, ExternalLink, 
    Download, Check, AlertCircle, Wallpaper, Scissors, Clipboard
} from 'lucide-react';
import { useConfigStore } from '../store';

const Browser = () => {
  const [url, setUrl] = useState('https://www.google.com/search?igu=1');
  const [inputUrl, setInputUrl] = useState('https://www.google.com');
  const [status, setStatus] = useState('');
  const [showSaveOverlay, setShowSaveOverlay] = useState(false);
  const { setWallpaper } = useConfigStore();

  const handleSetWallpaper = () => {
    const isVideo = url.endsWith('.mp4') || url.endsWith('.webm');
    setWallpaper(url, isVideo ? 'video' : 'image');
    setStatus('saved');
    setTimeout(() => setStatus(''), 2000);
  };

  const handleSearch = (e) => {
    if (e.key === 'Enter') {
      let target = inputUrl;
      if (!target.startsWith('http')) {
        target = `https://${target}`;
      }
      setUrl(target);
    }
  };

  const handleDownload = async (customContent = null, customName = null) => {
    try {
      setStatus('saving');
      const domain = new URL(url).hostname.replace('www.', '');
      const fileName = customName || `download-${domain}-${Date.now().toString().slice(-4)}.txt`;
      const content = customContent || `Source: ${url}\nDomain: ${domain}\nDownloaded at: ${new Date().toLocaleString()}\n\nThis is a simulation of a downloaded link from the Antigravity Browser.`;
      
      await axios.post('http://localhost:5000/api/files', {
        name: fileName,
        content: content
      });
      
      setStatus('saved');
      setTimeout(() => setStatus(''), 2000);
      setShowSaveOverlay(false);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus(''), 3000);
    }
  };

  const handleSaveClipboard = async () => {
    try {
        const text = await navigator.clipboard.readText();
        if (text) {
            handleDownload(text, `clipboard-${Date.now().toString().slice(-4)}.txt`);
        } else {
            alert('Clipboard is empty!');
        }
    } catch (err) {
        alert('Could not access clipboard. Please allow permissions.');
    }
  };

  return (
    <div className="flex flex-col h-full bg-white text-gray-800 overflow-hidden font-sans group">
      {/* Browser Nav Bar */}
      <div className="flex items-center space-x-2 px-3 py-2 bg-gray-100 border-b border-gray-300 z-10">
        <div className="flex items-center space-x-1 pr-2 border-r border-gray-300 mr-2">
          <button className="p-1.5 hover:bg-gray-200 rounded text-gray-500 transition-colors">
            <ArrowLeft size={16} />
          </button>
          <button className="p-1.5 hover:bg-gray-200 rounded text-gray-500 transition-colors">
            <ArrowRight size={16} />
          </button>
          <button 
            onClick={() => setUrl(url)}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-500 transition-colors"
          >
            <RotateCw size={16} />
          </button>
        </div>
        
        <div className="flex-1 relative">
          <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
          <input
            type="text"
            className="w-full bg-white border border-gray-300 rounded-full py-1.5 pl-9 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-shadow shadow-sm"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            onKeyDown={handleSearch}
          />
        </div>

        <div className="flex items-center space-x-1 pl-2">
            {status === 'saving' && <span className="text-[10px] text-gray-400">Saving...</span>}
            {status === 'saved' && <Check size={16} className="text-green-500" />}
            {status === 'error' && <AlertCircle size={16} className="text-red-500" />}
            
            <button 
                onClick={handleSetWallpaper}
                className="p-1.5 hover:bg-gray-200 rounded text-blue-500 transition-colors"
                title="Set as System Wallpaper"
            >
                <Wallpaper size={18} />
            </button>
            <button 
                onClick={() => setShowSaveOverlay(!showSaveOverlay)}
                className={`p-1.5 hover:bg-gray-200 rounded transition-colors ${showSaveOverlay ? 'bg-blue-100 text-blue-600' : 'text-gray-500'}`}
                title="Save Options"
            >
                <Scissors size={18} />
            </button>
            <button className="p-1.5 hover:bg-gray-200 rounded text-gray-500 transition-colors">
                <ExternalLink size={18} />
            </button>
        </div>
      </div>

      <div className="flex-1 bg-white relative">
        {/* Iframe Content */}
        <iframe
          src={url}
          className="w-full h-full border-none"
          title="Browser View"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        ></iframe>
        
        {/* Right Click Simulation Menu / Quick Save Overlay */}
        {showSaveOverlay && (
            <div className="absolute top-4 right-4 w-48 bg-white border border-gray-200 rounded-xl shadow-2xl p-2 animate-scale-up z-[100]">
                <div className="text-[10px] font-bold uppercase text-gray-400 px-3 py-1 mb-1">Quick Save to VFS</div>
                <button 
                    onClick={() => handleDownload()}
                    className="w-full flex items-center space-x-3 px-3 py-2 text-xs hover:bg-gray-100 rounded-lg transition-colors text-gray-700"
                >
                    <Download size={14} />
                    <span>Save Page Link</span>
                </button>
                <button 
                    onClick={handleSaveClipboard}
                    className="w-full flex items-center space-x-3 px-3 py-2 text-xs hover:bg-gray-100 rounded-lg transition-colors text-gray-700"
                >
                    <Clipboard size={14} />
                    <span>Save Clipboard</span>
                </button>
                <div className="mt-2 pt-2 border-t border-gray-100">
                    <p className="text-[9px] text-gray-400 px-3 italic">
                        Tip: Right-click inside iframe is restricted by browser security.
                    </p>
                </div>
            </div>
        )}

        {/* Helper overlay */}
        <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur px-3 py-1.5 rounded-lg text-[10px] text-white/80 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
            Some sites block iframes (X-Frame-Options)
        </div>
      </div>
    </div>
  );
};

export default Browser;
