import React, { useState, useEffect } from 'react';
import axios from 'axios';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import { 
    Save, FileText, ChevronDown, Monitor, 
    Settings, Search, Code, List, User
} from 'lucide-react';

const Notepad = ({ window }) => {
  const [content, setContent] = useState('');
  const initialFilename = window?.title?.startsWith('Notepad - ') 
    ? window.title.replace('Notepad - ', '') 
    : 'untitled.txt';
    
  const [filename, setFilename] = useState(initialFilename);
  const [status, setStatus] = useState('');
  const [stats] = useState({ ln: 1, col: 1 });

  useEffect(() => {
    if (filename !== 'untitled.txt') {
        const fetchFile = async () => {
            try {
                const res = await axios.get(`http://localhost:5000/api/files/${filename}`);
                if (res.data.content !== undefined) {
                    setContent(res.data.content);
                }
            } catch (err) {
                console.error('Failed to load file content', err);
            }
        };
        fetchFile();
    }
  }, [filename]);

  const handleSave = async () => {
    try {
      setStatus('Saving...');
      await axios.post('http://localhost:5000/api/files', {
        name: filename,
        content: content,
        appFolder: 'Notepad'
      });
      setStatus('Saved successfully!');
      setTimeout(() => setStatus(''), 2000);
    } catch {
      setStatus('Error saving file');
    }
  };

  const menus = ['File', 'Edit', 'Selection', 'View', 'Go', 'Help'];

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-white/90 font-sans overflow-hidden">
      {/* Top Header / Menu Bar */}
      <div className="flex flex-col bg-[#252526] border-b border-white/5 shadow-md z-20">
        <div className="flex items-center h-9 px-3 space-x-4">
            <div className="flex items-center space-x-2 text-blue-400">
                <Code size={16} />
                <input 
                    type="text" 
                    value={filename} 
                    onChange={(e) => setFilename(e.target.value)}
                    className="bg-transparent border-none outline-none text-[11px] font-mono w-40 opacity-70 focus:opacity-100 transition-opacity"
                />
            </div>
            
            <div className="h-4 w-[1px] bg-white/10" />

            {/* Simulated Desktop Menus */}
            <div className="flex items-center space-x-1">
                {menus.map(menu => (
                    <button key={menu} className="px-3 py-1 text-[11px] hover:bg-white/5 rounded transition-colors text-white/60 hover:text-white">
                        {menu}
                    </button>
                ))}
            </div>

            <div className="flex-1" />

            <div className="flex items-center space-x-3 pr-2">
                <Search size={14} className="opacity-40 hover:opacity-100 cursor-pointer" />
                <Settings size={14} className="opacity-40 hover:opacity-100 cursor-pointer" />
                <button 
                    onClick={handleSave}
                    className="flex items-center space-x-2 px-3 py-1 rounded bg-blue-600 hover:bg-blue-500 text-xs font-bold transition-all active:scale-95 shadow-lg shadow-blue-500/20"
                >
                    <Save size={14} />
                    <span>Save</span>
                </button>
            </div>
        </div>
      </div>

      {/* Breadcrumbs Placeholder */}
      <div className="flex items-center px-4 h-6 bg-[#1e1e1e] text-[10px] text-white/40 space-x-1 border-b border-white/5">
            <span>Antigravity OS</span>
            <ChevronDown size={10} />
            <span>Notepad</span>
            <ChevronDown size={10} />
            <span className="text-blue-400/60 font-mono">{filename}</span>
      </div>

      {/* Editor Content */}
      <div className="flex-1 overflow-hidden relative custom-scrollbar">
          <CodeMirror
            value={content}
            height="100%"
            theme={oneDark}
            extensions={[javascript({ jsx: true })]}
            onStatistics={() => {
                // Mocking line/col update if stats were available directly
            }}
            onChange={(val) => setContent(val)}
            className="h-full w-full text-sm font-mono absolute inset-0 [&>.cm-editor]:h-full [&>.cm-editor]:bg-[#1e1e1e]"
          />
      </div>

      {/* VS Code Inspired Status Bar */}
      <div className="bg-[#007acc] text-white h-6 flex items-center justify-between px-3 text-[10px] font-medium flex-shrink-0 z-20">
          <div className="flex items-center h-full space-x-4">
              <div className="flex items-center space-x-1 hover:bg-white/10 px-2 h-full cursor-pointer transition-colors">
                  <Monitor size={12} />
                  <span>Main</span>
              </div>
              <div className="flex items-center space-x-1 hover:bg-white/10 px-2 h-full cursor-pointer transition-colors opacity-80">
                  <Check size={12} />
                  <span>0 Errors</span>
              </div>
              <span className="opacity-60 text-[9px] uppercase tracking-widest">{status}</span>
          </div>

          <div className="flex items-center h-full space-x-4">
              <span className="hover:bg-white/10 px-2 h-full flex items-center cursor-pointer">Ln {stats.ln}, Col {stats.col}</span>
              <span className="hover:bg-white/10 px-2 h-full flex items-center cursor-pointer">Spaces: 4</span>
              <div className="flex items-center space-x-1 hover:bg-white/10 px-2 h-full cursor-pointer uppercase tracking-tighter">
                <span>UTF-8</span>
                <ChevronDown size={10} />
              </div>
              <div className="flex items-center space-x-1 hover:bg-white/10 px-2 h-full cursor-pointer">
                <span>JavaScript JSX</span>
              </div>
              <div className="hover:bg-white/10 px-2 h-full flex items-center cursor-pointer">
                  <User size={12} />
              </div>
          </div>
      </div>
    </div>
  );
};

export default Notepad;
