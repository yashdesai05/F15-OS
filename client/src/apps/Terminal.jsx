import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useWindowStore, useConfigStore } from '../store';

const Terminal = ({ window: win }) => {
  const [history, setHistory] = useState([
    { type: 'output', content: 'F15 Bash v5.0.1(1)-release (x86_64)' },
    { type: 'output', content: 'Welcome to the system. Type "help" for a list of commands.' },
    { type: 'output', content: 'Privileged user: guest (Sudo enabled)' },
    { type: 'output', content: 'Try "neofetch", "matrix", or "theme hacker"!' },
    { type: 'output', content: '' },
  ]);
  const [input, setInput] = useState('');
  const [cwd, setCwd] = useState('~');
  const [isBusy, setIsBusy] = useState(false);
  const [commandHistory, setCommandHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [terminalTheme, setTerminalTheme] = useState('dark');

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const { closeWindow } = useWindowStore();
  const { installedPackages, installPackage } = useConfigStore();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const addLines = (lines) => {
    setHistory(prev => [...prev, ...lines]);
  };

  const simulateProgress = async (label, duration = 2000) => {
    setIsBusy(true);
    addLines([{ type: 'output', content: `${label}...` }]);
    
    const chunks = 10;
    for (let i = 1; i <= chunks; i++) {
        await new Promise(r => setTimeout(r, duration / chunks));
        const percent = Math.round((i / chunks) * 100);
        const bar = '█'.repeat(i) + '░'.repeat(chunks - i);
        setHistory(prev => {
            const last = prev[prev.length - 1];
            if (last.type === 'progress') {
                return [...prev.slice(0, -1), { type: 'progress', content: `[${bar}] ${percent}%` }];
            }
            return [...prev, { type: 'progress', content: `[${bar}] ${percent}%` }];
        });
    }
    setIsBusy(false);
  };

  const commands = {
    help: () => `F15 BASH Simulation (v2.0)
Available commands:
  ls        - List directory contents
  cd        - Change directory
  pwd       - Print working directory
  cat       - Display file content
  touch     - Create an empty file
  rm        - Remove a file
  clear     - Clear the screen
  sudo      - Execute command with root privileges (sudo apt install ...)
  apt       - Advanced Package Tool (apt install <package>)
  whoami    - Current user
  date      - Current system time
  uname     - System info
  neofetch  - Render system specifications & logo
  matrix    - Load the Digital Rain interface
  cowsay    - Make a cow say something
  theme     - Switch colors (dark, hacker, amber, light)
  exit      - Close terminal`,

    exit: () => {
        closeWindow(win.id);
        return null;
    },

    clear: () => {
      setHistory([]);
      return null;
    },

    sl: async () => {
        if (!installedPackages.includes('sl')) {
            return 'bash: sl: command not found';
        }
        setIsBusy(true);
        const engine = [
            "      ====        ___________",
            "  _][  __  |      |            |",
            " |_______|      |   SL  STEAM  |",
            "  _|____|_      |______________|",
            " (________)      (____________)",
            "  O-O-O-O          O-O-O-O"
        ];
        
        for (let i = 0; i < 40; i++) {
            const padding = " ".repeat(40 - i);
            setHistory(prev => {
                const isFirst = prev[prev.length - 1]?.type !== 'sl';
                if (isFirst) return [...prev, ...engine.map(l => ({ type: 'sl', content: padding + l }))];
                return [...prev.slice(0, -6), ...engine.map(l => ({ type: 'sl', content: padding + l }))];
            });
            await new Promise(r => setTimeout(r, 50));
        }
        setIsBusy(false);
        return null;
    },

    cd: (args) => {
        const path = args[0];
        if (!path || path === '~') {
            setCwd('~');
            return null;
        }
        if (path === '..') {
            if (cwd === '~') return 'bash: cd: already at root';
            const parts = cwd.split('/');
            parts.pop();
            setCwd(parts.length === 0 ? '~' : parts.join('/'));
            return null;
        }
        setCwd(`${cwd === '~' ? '~' : cwd}/${path}`);
        return null;
    },

    pwd: () => `/home/guest/${cwd.replace('~', '').replace(/^\//, '')}`,

    whoami: () => 'guest_user',

    date: () => new Date().toLocaleString(),

    uname: () => 'Linux f15-os 5.15.0-x86_64 #1 SMP Google DeepMind (2026-03-12)',

    echo: (args) => args.join(' '),

    ls: async () => {
      try {
        const { data } = await axios.get('/api/files');
        return data.map(f => {
            const size = (f.size / 1024).toFixed(1) + ' KB';
            return `${f.isDir ? 'drwxr-xr-x' : '-rw-r--r--'}  guest  guest  ${size.padStart(8)}  ${f.name}`;
        }).join('\n');
      } catch {
        return 'bash: ls: could not connect to VFS';
      }
    },

    cat: async (args) => {
        if (!args[0]) return 'cat: missing operand';
        try {
          const { data } = await axios.get(`/api/files/${args[0]}`);
          return data.content || '(empty)';
        } catch {
          return `cat: ${args[0]}: No such file or directory`;
        }
    },

    touch: async (args) => {
        if (!args[0]) return 'touch: missing file operand';
        try {
            await axios.post('/api/files', { name: args[0], content: '' });
            win.dispatchEvent(new CustomEvent('refresh_desktop'));
            return null;
        } catch {
            return `touch: cannot create '${args[0]}': Permission denied`;
        }
    },

    rm: async (args) => {
        if (!args[0]) return 'rm: missing operand';
        try {
            await axios.delete(`/api/files/${args[0]}`);
            win.dispatchEvent(new CustomEvent('refresh_desktop'));
            return null;
        } catch {
            return `rm: cannot remove '${args[0]}': No such file or directory`;
        }
    },

    apt: async (args) => {
        if (args[0] === 'install') {
            const pkg = args[1];
            if (!pkg) return 'E: You must give at least one package to install';
            await simulateProgress(`Reading package lists`);
            await simulateProgress(`Building dependency tree`);
            await simulateProgress(`Installing ${pkg}`, 3000);
            installPackage(pkg);
            return `Success: ${pkg} and its dependencies were installed successfully.`;
        }
        if (args[0] === 'update') {
            await simulateProgress('Updating repositories', 4000);
            return 'All packages up to date.';
        }
        return 'usage: apt [install|update]';
    },

    sudo: async (args) => {
        if (!args[0]) return 'usage: sudo <command>';
        const [subCmd, ...subArgs] = args;
        
        if (subCmd === 'apt') {
            return await commands.apt(subArgs);
        }
        
        return `[sudo] password for guest: \n(Root password authorized)\nExecuting: ${args.join(' ')}\n(Root access granted for this command)`;
    },

    neofetch: () => {
      return `             .,-:;//;:=,            guest@f15-os
         . :H@@@MM@M#H/.,+%;,       ------------
      ,/X+ +M@@M@M%||++|MMH@##;     OS: F15 Pro OS v1.2.0
     -X@@X- \`@M@@M#J+++||M@H@@@H:.  Kernel: 5.15.0-x86_64-f15
    :%H@@@H:. M@@M#H#++||M@@@@@@##X Kernel Architecture: x86_64
   .%%H@@@@H:. M@@M##M++||M@@@@@@@# Uptime: 45 mins
   .%%H@@@@@H:. M@@M##M++||M@#H@@@@ Shell: bash 5.0.1-release
   .%%H@@@@@@H:. M@@M###M++||M@###H Resolution: 1920x1080
   ..%%H@@@@@@H:. M@@M####M++||M@## DE: F15 Aero Desktop
    .%%H@@@@@@H:. M@@M#####H##||M@# Theme: Glassmorphism Dark
    .%%H@@@@@@H:. M@@M######H##||M# CPU: F15 Core i9 @ 3.40GHz
     .%%H@@@@H:. M@@M#######H##||M@ GPU: Virtual Aero Graphics
      ./X@@X- \`@M@@M########H##||M@ Memory: 4.86 GB / 16.00 GB
       . :H@@@MM@M##########H##||M@
         . -,-;//;:=, #######H##||@`;
    },

    cowsay: (args) => {
      const msg = args.join(' ') || 'Moo!';
      const border = '-'.repeat(msg.length + 2);
      return `  ${border}
  < ${msg} >
  ${border}
          \\   ^__^
           \\  (oo)\\_______
              (__)\\       )\\/\\
                  ||----w |
                  ||     ||`;
    },

    matrix: async () => {
      setIsBusy(true);
      addLines([{ type: 'output', content: 'Initializing Digital Rain...' }]);
      await new Promise(r => setTimeout(r, 600));
      for (let i = 0; i < 20; i++) {
        let line = '';
        for (let j = 0; j < 60; j++) {
          line += Math.random() > 0.4 ? String.fromCharCode(33 + Math.floor(Math.random() * 93)) : ' ';
        }
        addLines([{ type: 'matrix', content: line }]);
        await new Promise(r => setTimeout(r, 60));
      }
      setIsBusy(false);
      return 'Digital Rain completed.';
    },

    theme: (args) => {
      const t = args[0];
      if (!t) return 'Usage: theme [dark|hacker|amber|light]';
      if (['dark', 'hacker', 'amber', 'light'].includes(t)) {
        setTerminalTheme(t);
        return `Terminal theme changed to ${t}`;
      }
      return `Unknown theme: ${t}. Available: dark, hacker, amber, light`;
    }
  };

  const handleCommand = async (e) => {
    if (e.key === 'Enter' && !isBusy) {
      const trimmed = input.trim();
      
      // Add prompt line to history
      const promptLine = `guest@f15:${cwd}$ ${input}`;
      addLines([{ type: 'input', content: promptLine }]);
      setInput('');

      if (!trimmed) {
        return;
      }

      // Save input to command history
      const nextCmdHistory = [...commandHistory, trimmed];
      setCommandHistory(nextCmdHistory);
      setHistoryIndex(-1);

      const [cmd, ...args] = trimmed.split(/\s+/);

      if (commands[cmd]) {
        try {
            const result = await commands[cmd](args);
            if (result !== null) {
              addLines([{ type: 'output', content: result }]);
            }
        } catch (err) {
            console.error(err);
            addLines([{ type: 'output', content: `bash: ${cmd}: internal error` }]);
        }
      } else {
        setIsBusy(true);
        try {
            const res = await axios.post('/api/terminal/run', {
                command: trimmed,
                cwd: '/home/yashdesai/Documents/project/window'
            });
            if (res.data.stdout) {
                addLines([{ type: 'output', content: res.data.stdout }]);
            }
            if (res.data.stderr) {
                addLines([{ type: 'output', content: res.data.stderr }]);
            }
            if (res.data.error && !res.data.stdout && !res.data.stderr) {
                addLines([{ type: 'output', content: `Error: ${res.data.error}` }]);
            }
        } catch (err) {
            addLines([{ type: 'output', content: `bash: ${cmd}: command not found` }]);
        }
        setIsBusy(false);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      const idx = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(idx);
      setInput(commandHistory[idx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex === -1) return;
      if (historyIndex === commandHistory.length - 1) {
        setHistoryIndex(-1);
        setInput('');
      } else {
        const idx = historyIndex + 1;
        setHistoryIndex(idx);
        setInput(commandHistory[idx]);
      }
    }
  };

  // Focus input on console container click
  const focusInput = () => {
    inputRef.current?.focus();
  };

  // Theme configuration
  const themeClasses = {
    dark: 'bg-[#0c0c0c] text-gray-300',
    hacker: 'bg-[#000000] text-[#00ff00] font-semibold',
    amber: 'bg-[#181000] text-[#ffb000]',
    light: 'bg-[#f8f9fa] text-gray-800 border border-gray-300'
  };

  return (
    <div 
      onClick={focusInput}
      className={`flex flex-col h-full p-4 font-mono text-xs md:text-sm overflow-hidden select-text ${themeClasses[terminalTheme] || themeClasses.dark}`}
    >
      {/* Top action helper bar */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2 opacity-50 select-none text-[10px] uppercase font-bold tracking-wider">
        <span>F15 Bash Shell</span>
        <div className="flex space-x-3">
          <button onClick={() => setHistory([])} className="hover:text-red-400 transition-colors">Clear Screen</button>
          <span>|</span>
          <button onClick={() => addLines([{ type: 'output', content: commands.help() }])} className="hover:text-blue-400 transition-colors">Get Help</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar pb-2 scroll-smooth">
        {history.map((line, i) => (
          <div key={i} className={`
            ${line.type === 'input' ? 'opacity-90 font-bold' : ''}
            ${line.type === 'progress' ? 'text-blue-400 font-black' : ''}
            ${line.type === 'matrix' ? 'text-green-400 font-bold leading-none' : ''}
            ${line.type === 'sl' ? 'whitespace-pre font-mono leading-none text-white' : 'whitespace-pre-wrap leading-relaxed break-all'}
          `}>
            {line.content}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      
      {!isBusy && (
        <div className="flex items-center mt-1 pt-2 border-t border-white/5">
          <span className="mr-2 font-bold flex-shrink-0">
            guest@f15:<span className="opacity-80">{cwd}</span>$
          </span>
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent outline-none border-none font-mono text-inherit caret-current"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleCommand}
            autoFocus
            spellCheck={false}
            autoComplete="off"
          />
        </div>
      )}
      
      {isBusy && history[history.length-1]?.type !== 'sl' && (
        <div className="flex items-center mt-1 pt-2 border-t border-white/5 opacity-50 italic">
          <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin mr-3" />
          Processing command...
        </div>
      )}
    </div>
  );
};

export default Terminal;
