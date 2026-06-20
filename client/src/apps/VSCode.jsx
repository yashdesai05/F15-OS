import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import { 
  Save, Search, Play, Settings as SettingsIcon, Files, GitBranch, 
  Layout, Check, AlertCircle, Terminal as TerminalIcon, X, RefreshCw, Plus,
  Github as GithubIcon, ChevronRight, MoreHorizontal, ChevronDown, 
  Maximize2, Minimize2, Trash2, FolderOpen, FileCode, FilePlus, FolderPlus
} from 'lucide-react';
import { useWindowStore, useConfigStore, useDialogStore } from '../store';

const VSCode = () => {
  const { closeWindow, openWindow, updateWindowProps } = useWindowStore();
  const { installedPackages } = useConfigStore();
  const { openPrompt, openAlert, openThreeChoice } = useDialogStore();
  
  const savedCode = localStorage.getItem('vscode_code') || `// Welcome to F15 VS Code\n\nfunction helloWorld() {\n  console.log("Hello from F15 OS!");\n}\n\n// Try saving this file or creating a new one!`;
  const savedFileName = localStorage.getItem('vscode_filename') || 'script.js';

  const [code, setCode] = useState(savedCode);
  const [fileName, setFileName] = useState(savedFileName);
  const [status, setStatus] = useState('');
  const [showTerminal, setShowTerminal] = useState(true);
  const [terminalMaximized, setTerminalMaximized] = useState(false);
  
  // Multiple Terminals
  const [terminals, setTerminals] = useState([
    { id: 1, history: [{ type: 'output', content: 'F15 Bash v5.0.1\nWelcome to VS Code Integrated Terminal.' }], cwd: '~', isBusy: false }
  ]);
  const [activeTerminalId, setActiveTerminalId] = useState(1);
  
  const [vfsFiles, setVfsFiles] = useState([]);
  const [openPaths, setOpenPaths] = useState(new Set());
  const [selectedFolder, setSelectedFolder] = useState('');
  const [showGithub, setShowGithub] = useState(false);
  const [activeMenu, setActiveMenu] = useState(null);
  const [autoSave, setAutoSave] = useState(false);
  
  const menuRef = useRef(null);
  const terminalBottomRef = useRef(null);

  const [savedContent, setSavedContent] = useState(savedCode);
  const [savedFileNameState, setSavedFileNameState] = useState(savedFileName);

  // Persistence Hook
  useEffect(() => {
    localStorage.setItem('vscode_code', code);
    localStorage.setItem('vscode_filename', fileName);
  }, [code, fileName]);

  useEffect(() => {
    // Setup file open listener
    const onOpenFile = (e) => {
        setFileName(e.detail.name);
        setCode(e.detail.content);
        setSavedFileNameState(e.detail.name);
        setSavedContent(e.detail.content);
        setTerminalMaximized(false);
        setShowGithub(false); // Open sidebar
    };
    window.addEventListener('vscode_open_file', onOpenFile);
    
    return () => window.removeEventListener('vscode_open_file', onOpenFile);
  }, []);

  useEffect(() => {
    if (autoSave) {
        const timeout = setTimeout(() => {
            const nameToSave = fileName;
            if (nameToSave) {
                setStatus('saving');
                axios.post('/api/files', { name: nameToSave, content: code })
                    .then(() => {
                        setStatus('saved');
                        setSavedContent(code);
                        setSavedFileNameState(nameToSave);
                        fetchVfsFiles();
                        setTimeout(() => setStatus(''), 2000);
                    })
                    .catch(() => {
                        setStatus('error');
                        setTimeout(() => setStatus(''), 3000);
                    });
            }
        }, 1000);
        return () => clearTimeout(timeout);
    }
  }, [code, fileName, autoSave]);

  const fetchVfsFiles = async () => {
    try {
      const res = await axios.get('/api/files');
      setVfsFiles(res.data);
    } catch (err) {
      console.error('Failed to fetch VFS files', err);
    }
  };

  useEffect(() => {
    fetchVfsFiles();
    const handleClickOutside = (event) => {
        if (menuRef.current && !menuRef.current.contains(event.target)) {
            setActiveMenu(null);
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    terminalBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [terminals, activeTerminalId, showTerminal]);

  const handleSave = async (customName = null) => {
    const nameToSave = customName || fileName;
    if (!nameToSave) return false;
    
    try {
      setStatus('saving');
      await axios.post('/api/files', {
        name: nameToSave,
        content: code
      });
      setSavedContent(code);
      setSavedFileNameState(nameToSave);
      setStatus('saved');
      fetchVfsFiles();
      setTimeout(() => setStatus(''), 2000);
      window.dispatchEvent(new CustomEvent('refresh_desktop'));
      return true;
    } catch {
      setStatus('error');
      setTimeout(() => setStatus(''), 3000);
      return false;
    }
  };

  useEffect(() => {
    const isDirty = code !== savedContent || fileName !== savedFileNameState;
    
    const onCloseAttempt = () => {
      if (isDirty) {
        openThreeChoice(
          'Unsaved Changes',
          `Do you want to save changes to ${fileName}?`,
          async () => {
            const success = await handleSave();
            if (success) {
              closeWindow('vscode');
            }
          },
          () => {
            closeWindow('vscode');
          },
          () => {}
        );
      } else {
        closeWindow('vscode');
      }
    };

    updateWindowProps('vscode', { onCloseAttempt });
  }, [code, savedContent, fileName, savedFileNameState, openThreeChoice, closeWindow, updateWindowProps]);

  const toggleFolder = (path, e) => {
      e?.stopPropagation();
      setOpenPaths(prev => {
          const newPaths = new Set(prev);
          if (newPaths.has(path)) newPaths.delete(path);
          else newPaths.add(path);
          return newPaths;
      });
  };

  const createItem = (isFolder) => {
      const defaultName = isFolder ? 'New Folder' : 'New File.txt';
      const promptTitle = selectedFolder ? `Create inside /${selectedFolder}` : `Create ${isFolder ? 'Folder' : 'File'}`;
      
      openPrompt(promptTitle, 'Enter name:', defaultName, async (name) => {
          if (!name) return;
          const fullPath = selectedFolder ? `${selectedFolder}/${name}` : name;
          try {
              await axios.post('/api/files', {
                  name: fullPath,
                  content: isFolder ? undefined : '',
                  isDir: isFolder
              });
              fetchVfsFiles();
              if (selectedFolder) setOpenPaths(prev => new Set(prev).add(selectedFolder));
              if (!isFolder) {
                  setFileName(fullPath);
                  setCode('');
              }
          } catch (err) {
              console.error('Failed to create item:', err);
              openAlert('Error', 'Failed to create item. It might already exist.');
          }
      });
  };

  const buildTree = (files) => {
      const root = { name: 'root', path: '', isDir: true, children: [] };
      const sortedFiles = [...files].sort((a, b) => {
          const aParts = a.name.split('/').length;
          const bParts = b.name.split('/').length;
          if (aParts !== bParts) return aParts - bParts;
          if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
          return a.name.localeCompare(b.name);
      });

      sortedFiles.forEach(file => {
          const parts = file.name.split('/');
          let currentLevel = root.children;
          let currentPath = '';

          for (let i = 0; i < parts.length; i++) {
              const part = parts[i];
              currentPath = currentPath ? `${currentPath}/${part}` : part;
              let existingPath = currentLevel.find(item => item.name === part);

              if (existingPath) {
                  if (!existingPath.children) existingPath.children = [];
                  currentLevel = existingPath.children;
              } else {
                  const isLast = i === parts.length - 1;
                  const newItem = {
                      name: part,
                      path: currentPath,
                      isDir: isLast ? file.isDir : true,
                      size: isLast ? file.size : 0,
                      children: []
                  };
                  currentLevel.push(newItem);
                  currentLevel = newItem.children;
              }
          }
      });
      
      const sortTree = (nodes) => {
          nodes.sort((a, b) => {
              if (a.isDir && !b.isDir) return -1;
              if (!a.isDir && b.isDir) return 1;
              return a.name.localeCompare(b.name);
          });
          nodes.forEach(node => sortTree(node.children));
      };
      sortTree(root.children);
      return root.children;
  };

  const renderTree = (nodes, level = 0) => {
      return nodes.map(node => {
          const isExpanded = openPaths.has(node.path);
          const isSelected = selectedFolder === node.path;
          const isFileActive = fileName === node.path;

          return (
              <div key={node.path}>
                  <div 
                      onClick={(e) => {
                          e.stopPropagation();
                          if (node.isDir) {
                              toggleFolder(node.path, e);
                              setSelectedFolder(node.path);
                          } else {
                              loadFile(node.path);
                              const parentFolder = node.path.split('/').slice(0, -1).join('/');
                              setSelectedFolder(parentFolder);
                          }
                      }}
                      className={`group flex items-center py-1.5 cursor-pointer transition-all hover:bg-white/5 ${isFileActive ? 'bg-blue-600/20 text-blue-400 border-l-2 border-blue-500' : (isSelected ? 'bg-white/5 border-l-2 border-transparent text-white' : 'text-white/40 border-l-2 border-transparent hover:text-white')}`}
                      style={{ paddingLeft: `${(level * 16) + 16}px`, paddingRight: '16px' }}
                  >
                      <span className="opacity-60 flex items-center justify-center w-5 h-5 mr-1 text-white">
                          {node.isDir ? (
                              <ChevronDown size={14} className={`transition-transform duration-200 ${!isExpanded ? '-rotate-90' : ''}`} />
                          ) : <FileCode size={12} className="text-blue-400" />}
                      </span>
                      {node.isDir && <FolderOpen size={12} className="text-yellow-500 mr-2 opacity-80" />}
                      <span className={`text-[11px] truncate font-medium select-none ${isFileActive ? 'text-white font-bold' : ''}`}>{node.name}</span>
                  </div>
                  {node.isDir && isExpanded && node.children.length > 0 && (
                      <div className="flex flex-col">
                          {renderTree(node.children, level + 1)}
                      </div>
                  )}
              </div>
          );
      });
  };

  const loadFile = async (name) => {
    try {
        setFileName(name);
        const res = await axios.get(`/api/files/${name}`);
        if (res.data.content !== undefined) {
            setCode(res.data.content);
        }
    } catch (err) {
        console.error('Failed to load file', err);
    }
  };

  // Terminal Logic
  const createTerminal = () => {
    const newId = Math.max(0, ...terminals.map(t => t.id)) + 1;
    setTerminals([...terminals, { id: newId, history: [{ type: 'output', content: `New Terminal Session (${newId})` }], cwd: '~', isBusy: false }]);
    setActiveTerminalId(newId);
    setShowTerminal(true);
  };

  const deleteTerminal = (id) => {
    if (terminals.length === 1) return;
    const newTerminals = terminals.filter(t => t.id !== id);
    setTerminals(newTerminals);
    if (activeTerminalId === id) {
        setActiveTerminalId(newTerminals[0].id);
    }
  };

  const currentTerminal = terminals.find(t => t.id === activeTerminalId) || terminals[0];

  const updateTerminal = (id, updates) => {
    setTerminals(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };

  const executeCommand = async (cmd) => {
    if (!cmd.trim()) return;
    
    const id = activeTerminalId;
    const terminal = terminals.find(t => t.id === id);
    const args = cmd.trim().split(/\s+/);
    const command = args[0].toLowerCase();
    
    const newHistory = [...terminal.history, { type: 'input', content: `guest@f15:${terminal.cwd}$ ${cmd}` }];
    updateTerminal(id, { history: newHistory });

    const simulateProgress = async (label, duration = 1500) => {
        updateTerminal(id, { isBusy: true });
        setTerminals(prev => {
            return prev.map(x => x.id === id ? { ...x, history: [...x.history, { type: 'output', content: `${label}...` }] } : x);
        });
        
        const chunks = 8;
        for (let i = 1; i <= chunks; i++) {
            await new Promise(r => setTimeout(r, duration / chunks));
            const bar = '█'.repeat(i) + '░'.repeat(chunks - i);
            setTerminals(prev => {
                const t = prev.find(x => x.id === id);
                const last = t.history[t.history.length - 1];
                if (last.type === 'progress') {
                    return prev.map(x => x.id === id ? { ...x, history: [...x.history.slice(0, -1), { type: 'progress', content: `[${bar}] ${Math.round(i/chunks*100)}%` }] } : x);
                }
                return prev.map(x => x.id === id ? { ...x, history: [...x.history, { type: 'progress', content: `[${bar}] ${Math.round(i/chunks*100)}%` }] } : x);
            });
        }
        updateTerminal(id, { isBusy: false });
    };

    let output = null;

    switch (command) {
      case 'sl':
        if (!installedPackages.includes('sl')) {
            output = 'bash: sl: command not found';
        } else {
            updateTerminal(id, { isBusy: true });
            const engine = [
                "      ====        ___________",
                "  _][  __  |      |            |",
                " |_______|      |   SL  STEAM  |",
                "  _|____|_      |______________|",
                " (________)      (____________)",
                "  O-O-O-O          O-O-O-O"
            ];
            for (let i = 0; i < 30; i++) {
                const padding = " ".repeat(30 - i);
                setTerminals(prev => {
                    const t = prev.find(x => x.id === id);
                    const isFirst = t.history[t.history.length - 1]?.type !== 'sl';
                    if (isFirst) return prev.map(x => x.id === id ? { ...x, history: [...x.history, ...engine.map(l => ({ type: 'sl', content: padding + l }))] } : x);
                    return prev.map(x => x.id === id ? { ...x, history: [...x.history.slice(0, -6), ...engine.map(l => ({ type: 'sl', content: padding + l }))] } : x);
                });
                await new Promise(r => setTimeout(r, 60));
            }
            updateTerminal(id, { isBusy: false });
            return;
        }
        break;
      case 'ls':
        try {
          const res = await axios.get('/api/files');
          output = res.data.map(f => f.name).join('  ');
        } catch { output = 'Error: Connection lost.'; }
        break;
      case 'cd': {
        const newCwd = args[1] === '..' ? '~' : (args[1] || '~');
        updateTerminal(id, { cwd: newCwd });
        break;
      }
      case 'clear':
        updateTerminal(id, { history: [] });
        return;
      case 'exit':
        deleteTerminal(id);
        return;
      case 'pwd':
        output = `/home/guest/${terminal.cwd.replace('~', '')}`;
        break;
      case 'sudo':
        if (args[1] === 'apt' && args[2] === 'install') {
            await simulateProgress(`Fetching ${args[3] || 'packages'}`);
            await simulateProgress(`Installing ${args[3] || 'software'}`, 2000);
            output = `Successfully installed ${args[3] || 'software'}.`;
        } else {
            output = `[sudo] password for guest: \n(Simulated root privileges for command: ${args.slice(1).join(' ')})`;
        }
        break;
      case 'help':
        output = 'Available: ls, cd, pwd, clear, exit, sudo apt install, help, whoami';
        break;
      case 'whoami':
        output = 'guest_user';
        break;
      default:
        output = `bash: ${command}: command not found`;
    }

    if (output !== null) {
        setTerminals(prev => prev.map(t => t.id === id ? { ...t, history: [...t.history, { type: 'output', content: output }] } : t));
    }
  };

  const menuData = {
    File: [
        { label: 'New Text File', shortcut: 'Ctrl+N', action: () => { setFileName('untitled.txt'); setCode(''); } },
        { label: 'Open File...', shortcut: 'Ctrl+O', action: () => openWindow({ id: 'explorer', title: 'File Explorer' }) },
        { label: 'Open Folder...', shortcut: 'Ctrl+K Ctrl+O', action: () => openWindow({ id: 'explorer', title: 'File Explorer' }) },
        { type: 'separator' },
        { label: 'Save', shortcut: 'Ctrl+S', action: () => handleSave() },
        { label: 'Save As...', shortcut: 'Ctrl+Shift+S', action: () => openPrompt('Save As', 'Enter new file name:', fileName, async (newName) => {
            if (newName) {
                setFileName(newName);
                handleSave(newName);
            }
        }) },
        { label: 'Auto Save', shortcut: '', checked: autoSave, action: () => setAutoSave(!autoSave) },
        { type: 'separator' },
        { label: 'Exit', action: () => closeWindow('vscode') }
    ],
    Edit: [
        { label: 'Undo', shortcut: 'Ctrl+Z' },
        { label: 'Copy', shortcut: 'Ctrl+C' },
        { label: 'Paste', shortcut: 'Ctrl+V' }
    ],
    View: [
        { label: 'Explorer', shortcut: 'Ctrl+Shift+E', action: () => setShowGithub(false) },
        { label: 'Source Control', shortcut: 'Ctrl+Shift+G', action: () => setShowGithub(true) },
        { label: 'Terminal', shortcut: 'Ctrl+`', action: () => setShowTerminal(!showTerminal) },
        { label: 'Full Screen Terminal', action: () => setTerminalMaximized(!terminalMaximized) }
    ],
    Terminal: [
        { label: 'New Terminal', action: createTerminal },
        { label: 'Clear History', action: () => updateTerminal(activeTerminalId, { history: [] }) }
    ],
    Help: [
        { label: 'About F15 VS Code' }
    ]
  };

  return (
    <div 
        className="flex flex-col w-full h-full bg-[#1e1e1e] text-[#cccccc] font-sans overflow-hidden"
        onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                if (e.shiftKey) {
                    openPrompt('Save As', 'Enter new file name:', fileName, async (newName) => {
                        if (newName) {
                            setFileName(newName);
                            handleSave(newName);
                        }
                    });
                } else {
                    handleSave();
                }
            }
        }}
    >
      {/* Top Menu Bar */}
      <div className="h-8 bg-[#323233] flex items-center px-3 border-b border-black/20 text-xs z-[1001]" ref={menuRef}>
          <div className="flex items-center space-x-1.5 mr-4">
              <img src="https://upload.wikimedia.org/wikipedia/commons/9/9a/Visual_Studio_Code_1.35_icon.svg" className="w-4 h-4" alt="logo" />
          </div>
          {Object.keys(menuData).map(menu => (
            <div key={menu} className="relative h-full flex items-center">
                <button 
                    onClick={() => setActiveMenu(activeMenu === menu ? null : menu)}
                    className={`px-3 h-full hover:bg-white/10 transition-colors ${activeMenu === menu ? 'bg-white/10' : ''}`}
                >
                    {menu}
                </button>
                {activeMenu === menu && (
                    <div className="absolute top-full left-0 w-64 bg-[#252526] border border-white/10 shadow-2xl py-1 z-[1002] rounded-b-lg">
                        {menuData[menu].map((item, idx) => (
                            item.type === 'separator' ? (
                                <div key={idx} className="h-[1px] bg-white/5 my-1 mx-2" />
                            ) : (
                                <button 
                                    key={idx}
                                    onClick={() => {
                                        if (item.action) item.action();
                                        setActiveMenu(null);
                                    }}
                                    className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex justify-between items-center group transition-colors"
                                >
                                    <div className="flex items-center space-x-2">
                                        {item.checked !== undefined && (
                                            <span className="w-3 text-blue-400 group-hover:text-white">{item.checked ? '✓' : ''}</span>
                                        )}
                                        <span>{item.label}</span>
                                    </div>
                                    <span className="opacity-40 group-hover:opacity-100 text-[10px] font-mono">{item.shortcut}</span>
                                </button>
                            )
                        ))}
                    </div>
                )}
            </div>
          ))}
          <div className="flex-1 h-full flex items-center justify-center pointer-events-none">
             <span className="text-[10px] opacity-30 font-bold uppercase tracking-[0.3em]">{fileName} - VS Code</span>
          </div>
      </div>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Activity Bar */}
        <div className="w-12 bg-[#333333] flex flex-col items-center py-4 space-y-6 flex-shrink-0 z-10 shadow-xl">
          <Files 
            size={22} 
            className={`${!showGithub ? 'text-white' : 'opacity-40'} hover:opacity-100 cursor-pointer transition-all`} 
            onClick={() => setShowGithub(false)}
          />
          <GitBranch 
            size={22} 
            className={`${showGithub ? 'text-white' : 'opacity-40'} hover:opacity-100 cursor-pointer transition-all`} 
            onClick={() => setShowGithub(true)}
          />
          <TerminalIcon 
            size={22} 
            className={`${showTerminal ? 'text-white' : 'opacity-40'} hover:opacity-100 cursor-pointer transition-all`}
            onClick={() => setShowTerminal(!showTerminal)}
          />
          <div className="flex-1" />
          <SettingsIcon size={22} className="opacity-40 hover:opacity-100 cursor-pointer transition-all" />
        </div>

        {/* Sidebar */}
        {!terminalMaximized && (
            <div className="w-64 bg-[#252526] border-r border-white/5 flex flex-col hidden md:flex shadow-2xl">
            {showGithub ? (
                <div className="flex flex-col h-full bg-[#1e1e1e] animate-in fade-in slide-in-from-left duration-300">
                    <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-widest text-white/30">Source Control</span>
                        <MoreHorizontal size={14} className="opacity-30" />
                    </div>
                    <div className="p-4 space-y-4">
                        <div className="bg-blue-600/5 border border-blue-500/20 p-4 rounded-xl">
                            <div className="flex items-center space-x-2 text-blue-400 mb-2">
                                <GithubIcon size={16} />
                                <span className="text-xs font-bold font-mono">repo: ant-os</span>
                            </div>
                            <div className="text-[9px] text-white/30 italic">Synced with GitHub Main</div>
                        </div>
                        <button className="w-full bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase py-3 rounded-xl transition-all shadow-lg active:scale-95">
                            Commit & Push
                        </button>
                    </div>
                </div>
            ) : (
                <div className="animate-in fade-in slide-in-from-left duration-300 h-full flex flex-col">
                    <div className="px-5 py-3 text-[10px] font-black uppercase tracking-widest opacity-30 flex justify-between items-center bg-[#2d2d2d]/50">
                        <span>Explorer</span>
                        <RefreshCw size={12} className="cursor-pointer hover:rotate-180 transition-all duration-500 opacity-50" onClick={fetchVfsFiles} />
                    </div>
                    <div className="flex-1 overflow-y-auto pt-3">
                        <div 
                            className="px-5 py-2 text-[9px] font-black uppercase opacity-20 flex items-center justify-between tracking-[0.2em] cursor-pointer hover:bg-white/5"
                            onClick={() => setSelectedFolder('')}
                        >
                            <div className="flex items-center">
                                <ChevronDown size={12} className="mr-1" />
                                <span>Workspace</span>
                            </div>
                            <div className="flex items-center space-x-2">
                                <FilePlus size={12} className="cursor-pointer hover:text-white transition-colors" onClick={(e) => { e.stopPropagation(); createItem(false); }} title="New File" />
                                <FolderPlus size={12} className="cursor-pointer hover:text-white transition-colors" onClick={(e) => { e.stopPropagation(); createItem(true); }} title="New Folder" />
                            </div>
                        </div>
                        {renderTree(buildTree(vfsFiles))}
                    </div>
                </div>
            )}
            </div>
        )}

        {/* Main Editor */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#1e1e1e]">
          {!terminalMaximized && (
              <>
                 {/* Tabs */}
                <div className="h-10 bg-[#252526] flex items-center px-0.5 border-b border-white/5 justify-between relative z-10">
                    <div className="flex items-center h-full overflow-x-auto no-scrollbar">
                        <div className={`h-full min-w-[160px] px-6 flex items-center bg-[#1e1e1e] border-t-2 border-blue-500 text-xs text-white shadow-2xl relative`}>
                            <span className="mr-3 text-blue-400 font-mono font-bold">{fileName ? (fileName.includes('.') ? fileName.split('.').pop().toUpperCase() : 'TXT') : 'TXT'}</span>
                            <span className="font-medium">{fileName}</span>
                            <X size={12} className="ml-auto opacity-20 hover:opacity-100 cursor-pointer transition-all" />
                        </div>
                    </div>

                </div>

                <div className="flex-1 w-full overflow-hidden relative">
                    <CodeMirror 
                        value={code}
                        height="100%"
                        theme={oneDark}
                        extensions={[javascript({ jsx: true })]}
                        onChange={(val) => setCode(val)}
                        className="h-full w-full text-sm font-mono absolute inset-0 [&>.cm-editor]:h-full [&>.cm-editor]:bg-[#1e1e1e]"
                    />
                </div>
              </>
          )}

          {/* Integrated Terminal Sub-Section */}
          {showTerminal && (
            <div className={`${terminalMaximized ? 'h-full' : 'h-64'} bg-[#1e1e1e] border-t border-white/10 flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300`}>
                <div className="flex items-center justify-between px-6 py-2 bg-[#252526] border-b border-white/5">
                    <div className="flex items-center space-x-6">
                        {terminals.map(t => (
                            <button 
                                key={t.id}
                                onClick={() => setActiveTerminalId(t.id)}
                                className={`text-[10px] font-black uppercase tracking-widest py-1 transition-all ${activeTerminalId === t.id ? 'text-white border-b-2 border-blue-500' : 'text-white/20 hover:text-white'}`}
                            >
                                bash {t.id}
                            </button>
                        ))}
                        <button onClick={createTerminal} className="p-1 hover:bg-white/10 rounded transition-colors text-white/40 hover:text-white"><Plus size={14} /></button>
                    </div>
                    <div className="flex items-center space-x-4 text-white/40">
                         <button onClick={() => setTerminalMaximized(!terminalMaximized)} className="hover:text-white transition-colors">{terminalMaximized ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</button>
                         <button onClick={() => deleteTerminal(activeTerminalId)} className="hover:text-red-400 transition-colors"><Trash2 size={14} /></button>
                         <button onClick={() => setShowTerminal(false)} className="hover:text-white transition-colors"><X size={14} /></button>
                    </div>
                </div>
                <div className="flex-1 p-5 font-mono text-[11px] overflow-y-auto bg-black/40 custom-scrollbar scroll-smooth">
                    {currentTerminal.history.map((line, i) => (
                        <div key={i} className={`mb-1 ${
                            line.type === 'input' ? 'text-blue-400 font-bold' : 
                            (line.type === 'progress' ? 'text-green-500' : 'text-gray-300 opacity-80')
                        }`}>
                            {line.content}
                        </div>
                    ))}
                    <div ref={terminalBottomRef} />
                    
                    {!currentTerminal.isBusy && (
                        <div className="flex items-center mt-2 group">
                            <span className="mr-3 font-bold text-green-500 opacity-70">guest@f15:<span className="text-blue-400">{currentTerminal.cwd}</span>$</span>
                            <input 
                                className="flex-1 bg-transparent border-none outline-none text-white italic tracking-wide placeholder-white/5" 
                                autoFocus
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        executeCommand(e.target.value);
                                        e.target.value = '';
                                    }
                                }}
                            />
                        </div>
                    )}
                </div>
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div className="h-6 bg-[#007acc] flex items-center px-4 justify-between text-[10px] text-white/90 select-none font-medium z-20">
        <div className="flex items-center space-x-5">
          <div className="flex items-center space-x-1.5 hover:bg-white/10 px-2 h-full cursor-pointer transition-colors leading-6">
              <GitBranch size={12} />
              <span>main*</span>
          </div>
        </div>
        <div className="flex-1 text-center font-black tracking-[0.2em] uppercase opacity-40">
           {status === 'saved' ? 'VFS Synchronized' : (status === 'saving' ? 'Processing Transaction...' : 'VFS Live')}
        </div>
        <div className="flex items-center space-x-5">
          <span className="hover:bg-white/10 px-2 h-full cursor-pointer leading-6">{code.split('\n').length} Lines</span>
          <span className="bg-white/20 px-3 h-full cursor-pointer font-black tracking-widest uppercase leading-6">UTF-8</span>
        </div>
      </div>
    </div>
  );
};

export default VSCode;
