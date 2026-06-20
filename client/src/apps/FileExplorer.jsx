import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Folder, FileText, ChevronRight, RefreshCw, Trash2, ExternalLink,
    HardDrive, Monitor, Search, Grid, List,
    ChevronLeft, MoreHorizontal, FolderPlus, FilePlus, Pencil,
    ArrowUp, LayoutTemplate, Settings2, Plus, Check, SortAsc
} from 'lucide-react';
import { useWindowStore, useDialogStore } from '../store';

const FileExplorer = ({ window }) => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [search, setSearch] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [currentPath, setCurrentPath] = useState(window?.initialPath || 'This PC');
  const [history, setHistory] = useState([window?.initialPath || 'This PC']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [sortBy, setSortBy] = useState('name'); // name, size, type
  const [sortOrder, setSortOrder] = useState('asc'); // asc, desc
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, type: 'bg', file: null });
  
  const { openWindow, activeWindow } = useWindowStore();
  const { openPrompt, openAlert, openConfirm } = useDialogStore();

  const fetchFiles = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/files');
      setFiles(data);
    } catch (err) {
      console.error('Failed to fetch files:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleContextMenu = (e, file = null) => {
      e.preventDefault();
      e.stopPropagation();
      setContextMenu({
          visible: true,
          x: e.clientX,
          y: e.clientY,
          type: file ? 'file' : 'bg',
          file
      });
  };

  const closeMenu = () => setContextMenu(prev => ({ ...prev, visible: false }));

  useEffect(() => {
      document.addEventListener('click', closeMenu);
      return () => document.removeEventListener('click', closeMenu);
  }, []);

  useEffect(() => {
      if (activeWindow === 'explorer') {
          fetchFiles();
      }
  }, [activeWindow, fetchFiles]);

  const navigateTo = (path) => {
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(path);
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
      setCurrentPath(path);
  };

  const goBack = () => {
      if (historyIndex > 0) {
          setHistoryIndex(historyIndex - 1);
          setCurrentPath(history[historyIndex - 1]);
      }
  };

  const handleOpenFolder = (file) => {
      navigateTo(file.name);
  };

  const handleOpenFile = async (file) => {
      if (file.isDir) return;

      const ext = file.name.split('.').pop().toLowerCase();
      
      // Cache values for editors to load
      localStorage.setItem('vscode_filename', file.name);
      try {
          const res = await axios.get(`/api/files/${file.name}`);
          if (res.data.content !== undefined) {
              localStorage.setItem('vscode_code', res.data.content);
              window.dispatchEvent(new CustomEvent('vscode_open_file', { 
                  detail: { name: file.name, content: res.data.content } 
              }));
          }
      } catch (e) {
          console.error(e);
      }

      // Route files to appropriate apps
      if (['txt', 'log', 'ini', 'conf', 'json'].includes(ext) || !file.name.includes('.')) {
          openWindow({ id: 'notepad', title: `Notepad - ${file.name}` });
      } else if (['doc', 'docx', 'rtf'].includes(ext)) {
          openWindow({ id: 'word', title: `Word - ${file.name}` });
      } else if (['xls', 'xlsx', 'csv'].includes(ext)) {
          openWindow({ id: 'excel', title: `Excel - ${file.name}` });
      } else if (['ppt', 'pptx'].includes(ext)) {
          openWindow({ id: 'powerpoint', title: `PowerPoint - ${file.name}` });
      } else if (['png', 'jpg', 'jpeg', 'gif', 'svg'].includes(ext)) {
          openWindow({ id: 'paint', title: `Paint - ${file.name}` });
      } else {
          openWindow({ id: 'vscode', title: 'VS Code' });
      }
  };

  const deleteFile = (name) => {
    openConfirm('Confirm Deletion', `Are you sure you want to delete ${name}?`, async () => {
      try {
        await axios.delete(`/api/files/${name}`);
        fetchFiles();
      } catch (err) {
        console.error('Failed to delete file:', err);
      }
    });
  };

  const createItem = (isFolder) => {
      const defaultName = isFolder ? 'New Folder' : 'New File.txt';
      openPrompt(`Create ${isFolder ? 'Folder' : 'File'}`, `Enter name for ${isFolder ? 'folder' : 'file'}:`, defaultName, async (name) => {
          if (!name) return;
          // Ensure name doesn't contain path slashes to avoid "New Folder/New Folder" confusion
          const sanitizedName = name.replace(/[/\\]/g, '');
          const finalName = currentPath === 'This PC' ? sanitizedName : `${currentPath}/${sanitizedName}`;
          
          try {
              await axios.post('/api/files', {
                  name: finalName,
                  content: isFolder ? undefined : '',
                  isDir: isFolder
              });
              fetchFiles();
          } catch (err) {
              console.error('Failed to create item:', err);
              openAlert('Error', 'Failed to create item. It might already exist.');
          }
      });
  };

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  const filteredFiles = files.filter(f => {
      const matchesSearch = f.name.toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;

      if (currentPath === 'This PC') {
          // In root view, only show top-level files and folders
          return !f.name.includes('/');
      } else if (currentPath === 'Desktop') {
          // In Desktop view, only show items DIRECTLY inside Desktop/
          const parts = f.name.split('/');
          return parts[0] === 'Desktop' && parts.length === 2;
      } else {
          // Inside a subfolder
          const folderPrefix = currentPath + '/';
          if (!f.name.startsWith(folderPrefix)) return false;
          const relativeName = f.name.slice(folderPrefix.length);
          return !relativeName.includes('/');
      }
  }).sort((a, b) => {
      // Always keep directories on top unless specified otherwise (optional)
      if (a.isDir && !b.isDir) return -1;
      if (!a.isDir && b.isDir) return 1;

      let comparison = 0;
      if (sortBy === 'name') {
          comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'size') {
          comparison = (a.size || 0) - (b.size || 0);
      } else if (sortBy === 'modified') {
          comparison = new Date(a.modified || 0) - new Date(b.modified || 0);
      }

      return sortOrder === 'asc' ? comparison : -comparison;
  });

  const sidebarItems = [
    { icon: HardDrive, label: 'This PC', color: 'text-slate-400', bg: 'bg-slate-400/10', active: true },
    { icon: Monitor, label: 'Desktop', color: 'text-indigo-400', bg: 'bg-indigo-400/10' },
  ];

  return (
    <div className="flex flex-col h-full bg-[#0f1113] text-slate-200 font-sans overflow-hidden select-none">
      {/* Premium Glass Header */}
      <div className="flex flex-col border-b border-white/5 bg-slate-900/40 backdrop-blur-xl z-50">
          <div className="flex items-center justify-between px-6 py-4">
                <div className="flex items-center space-x-6">
                    <div className="flex items-center space-x-3 bg-white/5 p-1 rounded-xl border border-white/5">
                        <button 
                            onClick={goBack} 
                            disabled={historyIndex === 0}
                            className={`p-2 rounded-lg transition-all ${historyIndex === 0 ? 'opacity-30 cursor-not-allowed' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <button className="p-2 opacity-30 cursor-not-allowed">
                            <ChevronRight size={18} />
                        </button>
                        <button className="p-2 hover:bg-white/10 rounded-lg transition-all text-slate-400 hover:text-white">
                            <ArrowUp size={18} />
                        </button>
                    </div>

                    <div className="flex items-center space-x-2 bg-white/5 border border-white/5 rounded-xl px-4 py-2 w-[400px] group focus-within:ring-2 focus-within:ring-blue-500/30 transition-all duration-300">
                        <div className="flex items-center space-x-2 text-[11px] font-medium text-slate-400">
                             <Monitor size={14} className="opacity-50" />
                             <span className="hover:text-slate-200 cursor-pointer transition-colors" onClick={() => setCurrentPath('This PC')}>This PC</span>
                             <ChevronRight size={12} className="opacity-30" />
                             {currentPath !== 'This PC' && (
                                 <>
                                    <span className="text-slate-200 font-bold">{currentPath}</span>
                                    <ChevronRight size={12} className="opacity-30" />
                                 </>
                             )}
                             <span className="text-blue-500 font-black">ROOT_VFS</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-3 bg-white/5 border border-white/5 rounded-xl px-4 py-2 w-72 group focus-within:ring-2 focus-within:ring-blue-500/30 transition-all duration-300">
                        <Search size={16} className="text-slate-500 group-focus-within:text-blue-400 transition-colors" />
                        <input 
                            type="text" 
                            placeholder="Search folder..."
                            className="bg-transparent border-none outline-none text-xs w-full placeholder:text-slate-600 font-medium"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <button className="p-2.5 bg-blue-600 hover:bg-blue-500 rounded-xl shadow-lg shadow-blue-500/20 transition-all active:scale-95">
                        <Settings2 size={18} />
                    </button>
                </div>
          </div>

          {/* Action Toolbar */}
          <div className="h-12 px-6 flex items-center justify-between border-t border-white/5 bg-black/20">
              <div className="flex items-center space-x-1">
                  <ToolbarButton icon={Plus} label="New" onClick={() => createItem(false)} />
                  <div className="w-[1px] h-4 bg-white/10 mx-2" />
                  <ToolbarButton icon={FolderPlus} label="Folder" onClick={() => createItem(true)} />
                  <ToolbarButton icon={RefreshCw} label="Refresh" onClick={fetchFiles} loading={loading} />
                  <div className="w-[1px] h-4 bg-white/10 mx-2" />
                  <ToolbarButton icon={Trash2} label="Delete" onClick={() => selectedFile && deleteFile(selectedFile.name)} disabled={!selectedFile} danger />
              </div>

              <div className="flex items-center space-x-3">
                  <div className="flex items-center bg-white/5 p-1 rounded-xl border border-white/5">
                    <button 
                        onClick={() => setViewMode('grid')}
                        className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white/10 text-white shadow-inner' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        <Grid size={16} />
                    </button>
                    <button 
                        onClick={() => setViewMode('list')}
                        className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white/10 text-white shadow-inner' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        <List size={16} />
                    </button>
                  </div>
                    <button 
                        onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                        className={`p-2 rounded-lg transition-all text-slate-500 hover:text-slate-300 hover:bg-white/5 active:scale-90 ${sortOrder === 'desc' ? 'rotate-180' : ''}`}
                        title={`Sort ${sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
                    >
                        <SortAsc size={16} />
                    </button>
                    <div className="w-[1px] h-4 bg-white/10 mx-2" />
                    <ToolbarButton 
                        icon={LayoutTemplate} 
                        active={false}
                        onClick={() => {
                            const options = ['name', 'size', 'modified'];
                            const next = options[(options.indexOf(sortBy) + 1) % options.length];
                            setSortBy(next);
                        }}
                        label={sortBy}
                    />
                </div>
            </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Modern Sidebar */}
        <div className="w-64 bg-[#0a0c0e] border-r border-white/5 py-8 px-4 flex-shrink-0 flex flex-col">
            <div className="space-y-6 flex-1">
                <div>
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 mb-6 px-4">Navigation</h3>
                    <div className="space-y-1.5">
                        {sidebarItems.map(item => (
                            <button 
                                key={item.label} 
                                onClick={() => navigateTo(item.label)}
                                className={`w-full flex items-center space-x-4 px-4 py-3 rounded-2xl transition-all duration-300 group ${currentPath === item.label || (currentPath.startsWith(item.label + '/') && item.label !== 'This PC') ? 'bg-white/5 text-white shadow-lg' : 'hover:bg-white/[0.03] text-slate-400 hover:text-slate-200'}`}
                            >
                                <div className={`p-2 rounded-xl scale-90 transition-transform group-hover:scale-100 ${item.bg}`}>
                                    <item.icon size={18} className={`${item.color}`} />
                                </div>
                                <span className="text-[13px] font-semibold tracking-wide">{item.label}</span>
                                {currentPath === item.label && <div className="absolute left-0 w-1 h-6 bg-blue-500 rounded-r-full shadow-[0_0_15px_rgba(59,130,246,0.5)]" />}
                            </button>
                        ))}
                    </div>
                </div>

            </div>
        </div>

        {/* Dynamic File Display area */}
        <div 
            className="flex-1 overflow-y-auto p-10 custom-scrollbar bg-[#0d0f11] relative"
            onContextMenu={(e) => handleContextMenu(e, null)}
            onClick={() => setSelectedFile(null)}
        >
            <AnimatePresence mode="popLayout">
                {loading && files.length === 0 ? (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex flex-col items-center justify-center h-full space-y-6"
                    >
                        <div className="relative">
                            <div className="w-20 h-20 bg-blue-500/10 rounded-3xl animate-pulse" />
                            <RefreshCw size={40} className="absolute inset-0 m-auto animate-spin text-blue-500/50" />
                        </div>
                        <span className="text-[12px] font-bold uppercase tracking-[0.3em] text-slate-700 animate-pulse">Initializing VFS...</span>
                    </motion.div>
                ) : (
                    <motion.div 
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={viewMode === 'grid' 
                            ? "grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-10" 
                            : "flex flex-col space-y-3"
                        }
                    >
                        {filteredFiles.map((file) => (
                            <motion.div 
                                layout
                                key={file.name}
                                onDoubleClick={() => file.isDir ? handleOpenFolder(file) : handleOpenFile(file)}
                                onContextMenu={(e) => handleContextMenu(e, file)}
                                onClick={(e) => { e.stopPropagation(); setSelectedFile(file); }}
                                whileHover={{ y: -5 }}
                                className={viewMode === 'grid'
                                    ? `group relative flex flex-col items-center p-6 rounded-[2.5rem] transition-all duration-300 cursor-default ring-1 ${selectedFile?.name === file.name ? 'bg-blue-500/10 ring-blue-500/40 shadow-2xl shadow-blue-500/10' : 'bg-white/[0.01] ring-white/5 hover:bg-white/[0.04] hover:ring-white/10 hover:shadow-2xl hover:shadow-black/50'}`
                                    : `group flex items-center justify-between p-4 rounded-2xl transition-all cursor-default border ${selectedFile?.name === file.name ? 'bg-blue-500/10 border-blue-500/30' : 'bg-white/[0.01] border-white/5 hover:bg-white/[0.04] hover:border-white/10'}`
                                }
                            >
                                <div className={viewMode === 'grid' 
                                    ? `w-24 h-24 rounded-3xl mb-5 flex items-center justify-center relative transition-transform duration-500 group-hover:scale-110 ${file.isDir ? 'bg-amber-500/10 text-amber-500 shadow-lg shadow-amber-500/5' : 'bg-blue-500/10 text-blue-400 shadow-lg shadow-blue-500/5'}`
                                    : `w-12 h-12 rounded-xl mr-5 flex items-center justify-center ${file.isDir ? 'bg-amber-500/10 text-amber-500' : 'bg-blue-500/10 text-blue-400'}`
                                }>
                                    {file.isDir ? <Folder size={viewMode === 'grid' ? 48 : 24} strokeWidth={1.5} /> : <FileText size={viewMode === 'grid' ? 48 : 24} strokeWidth={1.5} />}
                                    <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-20 rounded-3xl transition-opacity" />
                                </div>

                                <div className={viewMode === 'grid' ? "text-center w-full px-2" : "flex-1 flex items-center justify-between"}>
                                    <div className="flex flex-col">
                                        <span className={`text-[12px] font-bold truncate transition-colors ${selectedFile?.name === file.name ? 'text-blue-400' : 'text-slate-200 group-hover:text-blue-200'}`}>
                                            {file.name}
                                        </span>
                                        <span className="text-[10px] text-slate-600 font-mono mt-0.5 font-medium tracking-tight">
                                            {file.isDir ? 'DRCT_DATA' : `${(file.size / 1024).toFixed(1)} KB`}
                                        </span>
                                    </div>
                                    
                                    {viewMode === 'list' && (
                                        <div className="flex items-center space-x-12">
                                            <span className="text-[10px] text-slate-700 font-bold uppercase tracking-widest hidden lg:block">Modified Today</span>
                                            <div className="flex space-x-2">
                                                <ToolbarButton icon={Trash2} danger onClick={() => deleteFile(file.name)} />
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {viewMode === 'grid' && (
                                    <div className={`absolute top-4 right-4 transition-all duration-300 scale-75 group-hover:scale-100 ${selectedFile?.name === file.name ? 'opacity-100 scale-100' : 'opacity-0 group-hover:opacity-100'}`}>
                                        <button 
                                            onClick={(e) => { 
                                                e.stopPropagation(); 
                                                setSelectedFile(prev => prev?.name === file.name ? null : file); 
                                            }}
                                            className={`p-1.5 rounded-lg border transition-all duration-300 ${
                                                selectedFile?.name === file.name 
                                                ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/40' 
                                                : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-white hover:bg-slate-800 backdrop-blur-md'
                                            }`}
                                        >
                                            <Check size={14} strokeWidth={selectedFile?.name === file.name ? 3 : 2} />
                                        </button>
                                    </div>
                                )}
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            {filteredFiles.length === 0 && !loading && (
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex flex-col items-center justify-center h-full text-slate-800 space-y-8"
                >
                    <div className="p-12 bg-white/[0.02] rounded-[4rem] border border-white/5">
                        <HardDrive size={120} strokeWidth={1} className="opacity-10" />
                    </div>
                    <div className="text-center">
                        <h4 className="text-3xl font-black uppercase tracking-[0.5em] opacity-40">Section Empty</h4>
                        <p className="text-xs mt-3 font-medium opacity-20 tracking-wider">RECORDS NOT FOUND IN CURRENT VFS CACHE</p>
                    </div>
                </motion.div>
            )}
        </div>
      </div>

      {/* Modern High-End Status Bar */}
      <div className="h-10 bg-black border-t border-white/5 flex items-center justify-between px-8 text-[11px] font-bold text-slate-500 uppercase tracking-widest relative z-50">
          <div className="flex items-center space-x-10">
              <span className="flex items-center space-x-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" /> 
                  <span className="text-slate-300 tracking-[0.2em]">{files.length} ITEMS DETECTED</span>
              </span>
              <div className="w-[1px] h-3 bg-white/5" />
              <span>{selectedFile ? `SELECTED: ${selectedFile.name}` : 'IDLE STATE'}</span>
          </div>
          <div className="flex items-center space-x-10">
              <span className="text-blue-500 font-black tracking-[0.3em]">ANTIGRAVITY VFS CORE 2.0</span>
          </div>
      </div>

      {/* Premium Desktop Context Menu */}
      <AnimatePresence>
          {contextMenu.visible && (
              <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="fixed z-[100000] w-56 bg-[#1a1c1e] rounded-2xl border border-white/10 p-2 shadow-[0_30px_60px_rgba(0,0,0,0.6)] backdrop-blur-3xl"
                  style={{ left: Math.min(contextMenu.x, window.innerWidth - 240), top: Math.min(contextMenu.y, window.innerHeight - 350) }}
                  onClick={(e) => e.stopPropagation()}
              >
                  {contextMenu.type === 'bg' ? (
                      <>
                         <ContextMenuItem icon={RefreshCw} label="Refresh Display" onClick={() => { fetchFiles(); closeMenu(); }} />
                         <div className="h-[1px] bg-white/5 my-2 mx-3" />
                         <ContextMenuItem icon={FolderPlus} label="New Folder" onClick={() => { createItem(true); closeMenu(); }} />
                         <ContextMenuItem icon={FilePlus} label="New File Asset" onClick={() => { createItem(false); closeMenu(); }} />
                         <div className="h-[1px] bg-white/5 my-2 mx-3" />
                         <ContextMenuItem icon={Grid} label="Grid View" active={viewMode === 'grid'} onClick={() => { setViewMode('grid'); closeMenu(); }} />
                         <ContextMenuItem icon={List} label="List View" active={viewMode === 'list'} onClick={() => { setViewMode('list'); closeMenu(); }} />
                         <div className="h-[1px] bg-white/5 my-2 mx-3" />
                         <ContextMenuItem icon={SortAsc} label={`Sort: ${sortBy}`} onClick={() => {
                             const options = ['name', 'size', 'modified'];
                             setSortBy(options[(options.indexOf(sortBy) + 1) % options.length]);
                             closeMenu();
                         }} />
                      </>
                  ) : (
                      <>
                         <ContextMenuItem icon={ExternalLink} label="Open / Access" onClick={() => {
                             if (contextMenu.file.isDir) handleOpenFolder(contextMenu.file);
                             else handleOpenFile(contextMenu.file);
                             closeMenu();
                         }} />
                         {!contextMenu.file.isDir && (
                             <ContextMenuItem icon={Monitor} label="Edit with VS Code" onClick={() => {
                                 handleOpenFile(contextMenu.file);
                                 closeMenu();
                             }} />
                         )}
                         <div className="h-[1px] bg-white/5 my-2 mx-3" />
                         <ContextMenuItem icon={Pencil} label="Rename Asset" onClick={() => {
                             openPrompt('Rename', 'Enter new name:', contextMenu.file.name, async (newName) => {
                                 if (!newName || newName === contextMenu.file.name) return;
                                 try {
                                     await axios.put('/api/files/rename', { oldName: contextMenu.file.name, newName });
                                     fetchFiles();
                                 } catch {
                                     openAlert('Error', 'Failed to rename asset.');
                                 }
                             });
                             closeMenu();
                         }} />
                         <ContextMenuItem icon={Trash2} color="text-red-400" label="Hard Delete" onClick={() => {
                             deleteFile(contextMenu.file.name);
                             closeMenu();
                         }} />
                      </>
                  )}
              </motion.div>
          )}
      </AnimatePresence>
    </div>
  );
};

const ToolbarButton = (props) => {
    const { icon: Icon, label, onClick, active, loading, disabled, danger } = props;
    return (
        <button 
            onClick={onClick}
            disabled={disabled}
            className={`flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl transition-all duration-300 select-none ${
                disabled ? 'opacity-20 cursor-not-allowed' : 
                danger ? 'text-red-400 hover:bg-red-400/10 hover:text-red-300' :
                active ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 
                'text-slate-400 hover:bg-white/5 hover:text-blue-400'
            }`}
        >
            <Icon size={18} className={loading ? 'animate-spin' : ''} />
            {label && <span className="text-[11px] font-black uppercase tracking-widest">{label}</span>}
        </button>
    );
};

const ContextMenuItem = (props) => {
    const { icon: Icon, label, onClick, color, active } = props;
    return (
        <button 
            onClick={onClick}
            className={`w-full flex items-center space-x-4 px-4 py-2.5 text-[12px] font-bold tracking-tight rounded-xl transition-all duration-300 ${
                active ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
            } ${color || ''}`}
        >
            <Icon size={16} strokeWidth={active ? 2.5 : 2} />
            <span>{label}</span>
        </button>
    );
};

export default FileExplorer;
