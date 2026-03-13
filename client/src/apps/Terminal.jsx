import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useWindowStore, useConfigStore } from '../store';

const Terminal = ({ window: win }) => {
  const [history, setHistory] = useState([
    { type: 'output', content: 'Antigravity Bash v5.0.1(1)-release (x86_64)' },
    { type: 'output', content: 'Welcome to the system. Type "help" for a list of commands.' },
    { type: 'output', content: 'Privileged user: guest (Sudo enabled)' },
    { type: 'output', content: '' },
  ]);
  const [input, setInput] = useState('');
  const [cwd, setCwd] = useState('~');
  const [isBusy, setIsBusy] = useState(false);
  const bottomRef = useRef(null);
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
    
    // Simulate progress bar in chunks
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
    help: () => `Antigravity BASH Simulation
Available commands:
  ls      - List directory contents
  cd      - Change directory
  pwd     - Print working directory
  cat     - Display file content
  touch   - Create an empty file
  rm      - Remove a file
  clear   - Clear the screen
  sudo    - Execute command with root privileges (sudo apt install ...)
  apt     - Advanced Package Tool (apt install <package>)
  exit    - Close terminal
  whoami  - Current user
  date    - Current system time
  uname   - System info`,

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
        // Logic for fake directory traversal
        setCwd(`${cwd === '~' ? '~' : cwd}/${path}`);
        return null;
    },

    pwd: () => `/home/guest/${cwd.replace('~', '').replace(/^\//, '')}`,

    whoami: () => 'guest_user',

    date: () => new Date().toLocaleString(),

    uname: () => 'Linux antigravity-os 5.15.0-x86_64 #1 SMP Google DeepMind (2026-03-12)',

    echo: (args) => args.join(' '),

    ls: async () => {
      try {
        const { data } = await axios.get('http://localhost:5000/api/files');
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
          const { data } = await axios.get(`http://localhost:5000/api/files/${args[0]}`);
          return data.content || '(empty)';
        } catch {
          return `cat: ${args[0]}: No such file or directory`;
        }
    },

    touch: async (args) => {
        if (!args[0]) return 'touch: missing file operand';
        try {
            await axios.post('http://localhost:5000/api/files', { name: args[0], content: '' });
            return null;
        } catch {
            return `touch: cannot create '${args[0]}': Permission denied`;
        }
    },

    rm: async (args) => {
        if (!args[0]) return 'rm: missing operand';
        try {
            await axios.delete(`http://localhost:5000/api/files/${args[0]}`);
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
    }
  };

  const handleCommand = async (e) => {
    if (e.key === 'Enter' && !isBusy) {
      const trimmed = input.trim();
      if (!trimmed) {
          addLines([{ type: 'input', content: `guest@antigravity:${cwd}$ ` }]);
          setInput('');
          return;
      }

      const historyInput = { type: 'input', content: `guest@antigravity:${cwd}$ ${input}` };
      addLines([historyInput]);
      setInput('');

      const [cmd, ...args] = trimmed.split(/\s+/);

      if (commands[cmd]) {
        try {
            const result = await commands[cmd](args);
            if (result !== null) {
              addLines([{ type: 'output', content: result }]);
            }
        } catch {
            addLines([{ type: 'output', content: `bash: ${cmd}: internal error` }]);
        }
      } else {
        addLines([{ type: 'output', content: `bash: ${cmd}: command not found` }]);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0c0c0c] p-6 font-mono text-xs md:text-sm overflow-hidden text-gray-300">
      <div className="flex-1 overflow-y-auto space-y-1.5 custom-scrollbar pb-4 scroll-smooth">
        {history.map((line, i) => (
          <div key={i} className={`
            ${line.type === 'input' ? 'text-blue-400 font-bold' : ''}
            ${line.type === 'output' ? 'text-gray-300' : ''}
            ${line.type === 'progress' ? 'text-green-500 font-black' : ''}
            ${line.type === 'sl' ? 'text-white whitespace-pre font-mono leading-none' : 'whitespace-pre-wrap leading-relaxed break-all'}
          `}>
            {line.content}
          </div>
        ))}
        <div ref={bottomRef} className="h-4" />
      </div>
      
      {!isBusy && (
          <div className="flex items-center mt-2 border-t border-white/5 pt-4">
            <span className="mr-2 text-green-500 font-bold flex-shrink-0">
                guest@antigravity:<span className="text-blue-400">{cwd}</span>$
            </span>
            <input
              type="text"
              className="flex-1 bg-transparent outline-none border-none text-white font-mono placeholder-white/5"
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
          <div className="flex items-center mt-2 border-t border-white/5 pt-4 opacity-50 italic">
               <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mr-3" />
               Processing command...
          </div>
      )}
    </div>
  );
};

export default Terminal;
