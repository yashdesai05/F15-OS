import React, { useState, useEffect, useRef } from 'react';
import { useWindowStore } from '../store';
import { Activity, Cpu, HardDrive, List, Info, AlertTriangle, ShieldCheck } from 'lucide-react';

const TaskManager = () => {
    const { windows, closeWindow } = useWindowStore();
    const [activeTab, setActiveTab] = useState('processes');
    const [selectedProcess, setSelectedProcess] = useState(null);
    const [systemStats, setSystemStats] = useState({
        cpu: 12,
        memory: 42,
        disk: 2,
        uptime: '00:00:00'
    });

    const [cpuHistory, setCpuHistory] = useState(Array(30).fill(10));
    const [memHistory, setMemHistory] = useState(Array(30).fill(40));

    const startTime = useRef(Date.now());

    // Generate real-time stats and graph history
    useEffect(() => {
        const interval = setInterval(() => {
            // Calculate uptime
            const diff = Date.now() - startTime.current;
            const secs = Math.floor((diff / 1000) % 60).toString().padStart(2, '0');
            const mins = Math.floor((diff / (1000 * 60)) % 60).toString().padStart(2, '0');
            const hours = Math.floor((diff / (1000 * 60 * 60)) % 24).toString().padStart(2, '0');
            const uptimeStr = `${hours}:${mins}:${secs}`;

            // Real-looking fluctuations
            const activeAppsCount = windows.length;
            const baseCpu = 3 + activeAppsCount * 4;
            const cpuVal = Math.min(100, Math.max(1, Math.floor(baseCpu + Math.random() * 8)));
            
            const baseMem = 35 + activeAppsCount * 2.5;
            const memVal = Math.min(100, Math.max(10, Math.floor(baseMem + Math.random() * 2)));

            setSystemStats({
                cpu: cpuVal,
                memory: memVal,
                disk: Math.floor(Math.random() * 4) + (Math.random() > 0.8 ? 15 : 0),
                uptime: uptimeStr
            });

            setCpuHistory(prev => [...prev.slice(1), cpuVal]);
            setMemHistory(prev => [...prev.slice(1), memVal]);
        }, 1000);

        return () => clearInterval(interval);
    }, [windows.length]);

    // Format bytes for memory display
    const getFakeMemoryStr = (percentage) => {
        const total = 16.0; // 16 GB RAM
        const used = ((total * percentage) / 100).toFixed(1);
        return `${used} GB / ${total} GB (${percentage}%)`;
    };

    const handleEndTask = () => {
        if (selectedProcess) {
            closeWindow(selectedProcess.id);
            setSelectedProcess(null);
        }
    };

    return (
        <div className="flex h-full bg-[#0d0f11] text-slate-200 select-none font-sans overflow-hidden">
            {/* Sidebar Navigation */}
            <div className="w-48 bg-black/30 border-r border-white/5 p-4 flex flex-col justify-between flex-shrink-0">
                <div className="space-y-1">
                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4 px-2">Task Manager</div>
                    
                    <button 
                        onClick={() => setActiveTab('processes')}
                        className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'processes' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}`}
                    >
                        <List size={16} />
                        <span>Processes</span>
                    </button>

                    <button 
                        onClick={() => setActiveTab('performance')}
                        className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'performance' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}`}
                    >
                        <Activity size={16} />
                        <span>Performance</span>
                    </button>

                    <button 
                        onClick={() => setActiveTab('system')}
                        className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'system' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}`}
                    >
                        <Info size={16} />
                        <span>System Info</span>
                    </button>
                </div>

                <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-[10px] text-slate-500 flex items-center space-x-2">
                    <ShieldCheck size={14} className="text-emerald-500" />
                    <span className="font-bold tracking-tight">System Secured</span>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden p-6">
                
                {/* Tab Content: Processes */}
                {activeTab === 'processes' && (
                    <div className="flex-1 flex flex-col overflow-hidden">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">Running Processes ({windows.length + 3})</h2>
                            <button 
                                onClick={handleEndTask}
                                disabled={!selectedProcess}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${selectedProcess ? 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/20 active:scale-95' : 'bg-white/5 text-slate-600 cursor-not-allowed'}`}
                            >
                                End Task
                            </button>
                        </div>

                        {/* Processes Table */}
                        <div className="flex-1 border border-white/5 rounded-2xl overflow-hidden bg-black/20 flex flex-col">
                            {/* Table Header */}
                            <div className="grid grid-cols-12 gap-4 bg-white/5 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-500 border-b border-white/5">
                                <div className="col-span-5">Name</div>
                                <div className="col-span-2 text-right">Status</div>
                                <div className="col-span-2 text-right">CPU</div>
                                <div className="col-span-3 text-right">Memory</div>
                            </div>

                            {/* Table Body */}
                            <div className="flex-1 overflow-y-auto divide-y divide-white/5 custom-scrollbar text-xs font-semibold">
                                {/* System Idle Process */}
                                <div className="grid grid-cols-12 gap-4 px-4 py-3 text-slate-500 bg-black/10">
                                    <div className="col-span-5 flex items-center space-x-2">
                                        <Cpu size={14} />
                                        <span>System Idle Process</span>
                                    </div>
                                    <div className="col-span-2 text-right text-emerald-500 font-bold">Running</div>
                                    <div className="col-span-2 text-right font-mono">{(100 - systemStats.cpu)}%</div>
                                    <div className="col-span-3 text-right font-mono">0.1 MB</div>
                                </div>

                                {/* OS Kernel */}
                                <div className="grid grid-cols-12 gap-4 px-4 py-3 text-slate-500 bg-black/10">
                                    <div className="col-span-5 flex items-center space-x-2">
                                        <Activity size={14} />
                                        <span>F15 OS Kernel Core</span>
                                    </div>
                                    <div className="col-span-2 text-right text-emerald-500 font-bold">Running</div>
                                    <div className="col-span-2 text-right font-mono">1.2%</div>
                                    <div className="col-span-3 text-right font-mono">142.4 MB</div>
                                </div>

                                {/* Window Server */}
                                <div className="grid grid-cols-12 gap-4 px-4 py-3 text-slate-500 bg-black/10">
                                    <div className="col-span-5 flex items-center space-x-2">
                                        <HardDrive size={14} />
                                        <span>X11 Compositor Server</span>
                                    </div>
                                    <div className="col-span-2 text-right text-emerald-500 font-bold">Running</div>
                                    <div className="col-span-2 text-right font-mono">0.8%</div>
                                    <div className="col-span-3 text-right font-mono">84.1 MB</div>
                                </div>

                                {/* Dynamic User Windows */}
                                {windows.map(win => (
                                    <div 
                                        key={win.id}
                                        onClick={() => setSelectedProcess(selectedProcess?.id === win.id ? null : win)}
                                        className={`grid grid-cols-12 gap-4 px-4 py-3 cursor-default transition-colors ${selectedProcess?.id === win.id ? 'bg-blue-600/20 text-blue-400' : 'hover:bg-white/5'}`}
                                    >
                                        <div className="col-span-5 flex items-center space-x-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                                            <span className="truncate">{win.title || win.appId}</span>
                                        </div>
                                        <div className="col-span-2 text-right text-blue-400">Active</div>
                                        <div className="col-span-2 text-right font-mono">{(1.5 + Math.random() * 2).toFixed(1)}%</div>
                                        <div className="col-span-3 text-right font-mono">{(30 + Math.random() * 45).toFixed(1)} MB</div>
                                    </div>
                                ))}

                                {windows.length === 0 && (
                                    <div className="p-8 text-center text-slate-600 italic">
                                        No user applications are currently running.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab Content: Performance */}
                {activeTab === 'performance' && (
                    <div className="flex-1 flex flex-col space-y-6 overflow-y-auto no-scrollbar">
                        <div className="grid grid-cols-3 gap-4">
                            {/* Card: CPU */}
                            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-500 mb-2">
                                    <span>CPU Usage</span>
                                    <Cpu size={14} className="text-blue-500" />
                                </div>
                                <div className="text-2xl font-black font-mono text-blue-400">{systemStats.cpu}%</div>
                                <div className="text-[10px] text-slate-500 font-semibold mt-1">Speed: 3.49 GHz</div>
                            </div>

                            {/* Card: Memory */}
                            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-500 mb-2">
                                    <span>Memory Usage</span>
                                    <Activity size={14} className="text-purple-500" />
                                </div>
                                <div className="text-2xl font-black font-mono text-purple-400">{systemStats.memory}%</div>
                                <div className="text-[10px] text-slate-500 font-semibold mt-1">{getFakeMemoryStr(systemStats.memory)}</div>
                            </div>

                            {/* Card: Disk */}
                            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-500 mb-2">
                                    <span>Disk Active Time</span>
                                    <HardDrive size={14} className="text-amber-500" />
                                </div>
                                <div className="text-2xl font-black font-mono text-amber-400">{systemStats.disk}%</div>
                                <div className="text-[10px] text-slate-500 font-semibold mt-1">Read/Write: 84 KB/s</div>
                            </div>
                        </div>

                        {/* Graph Section */}
                        <div className="flex-1 border border-white/5 rounded-2xl bg-black/20 p-6 flex flex-col justify-between min-h-[200px]">
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">CPU & Memory Performance History (30s)</span>
                                <div className="flex items-center space-x-4 text-[10px] font-bold">
                                    <span className="flex items-center space-x-1"><div className="w-2.5 h-1 bg-blue-500 rounded-full" /> <span className="text-blue-400">CPU</span></span>
                                    <span className="flex items-center space-x-1"><div className="w-2.5 h-1 bg-purple-500 rounded-full" /> <span className="text-purple-400">Memory</span></span>
                                </div>
                            </div>

                            {/* SVG Chart */}
                            <div className="flex-1 relative w-full h-40">
                                <svg className="w-full h-full" viewBox="0 0 300 100" preserveAspectRatio="none">
                                    {/* Grid Lines */}
                                    <line x1="0" y1="25" x2="300" y2="25" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />
                                    <line x1="0" y1="50" x2="300" y2="50" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />
                                    <line x1="0" y1="75" x2="300" y2="75" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />
                                    
                                    {/* CPU Line */}
                                    <polyline
                                        fill="none"
                                        stroke="rgba(59, 130, 246, 0.8)"
                                        strokeWidth="1.5"
                                        points={cpuHistory.map((val, i) => `${(i * 10)},${100 - val}`).join(' ')}
                                    />

                                    {/* Memory Line */}
                                    <polyline
                                        fill="none"
                                        stroke="rgba(147, 51, 234, 0.8)"
                                        strokeWidth="1.5"
                                        points={memHistory.map((val, i) => `${(i * 10)},${100 - val}`).join(' ')}
                                    />
                                </svg>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab Content: System Info */}
                {activeTab === 'system' && (
                    <div className="flex-1 flex flex-col space-y-6 overflow-y-auto no-scrollbar">
                        <div className="flex items-center space-x-4 p-4 bg-white/5 border border-white/5 rounded-2xl">
                            <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
                                <Activity size={32} />
                            </div>
                            <div>
                                <h3 className="text-base font-black tracking-widest uppercase">F15 OS Professional</h3>
                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">Version 2.0.4 Enterprise Core</p>
                            </div>
                        </div>

                        <div className="bg-black/20 border border-white/5 rounded-2xl p-6 divide-y divide-white/5 text-xs font-semibold">
                            <div className="flex py-3 justify-between">
                                <span className="text-slate-500">Processor</span>
                                <span className="text-slate-300">Antigravity Virtual Core x8 @ 3.49 GHz</span>
                            </div>
                            <div className="flex py-3 justify-between">
                                <span className="text-slate-500">System Memory (RAM)</span>
                                <span className="text-slate-300">16.0 GB DDR4 virtual pool</span>
                            </div>
                            <div className="flex py-3 justify-between">
                                <span className="text-slate-500">System Architecture</span>
                                <span className="text-slate-300">64-bit Virtual Kernel (Linux runtime container)</span>
                            </div>
                            <div className="flex py-3 justify-between">
                                <span className="text-slate-500">File System Driver</span>
                                <span className="text-slate-300">Postgres-MinIO hybrid Visual VFS</span>
                            </div>
                            <div className="flex py-3 justify-between">
                                <span className="text-slate-500">Active System Uptime</span>
                                <span className="text-mono text-blue-400 font-bold">{systemStats.uptime}</span>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default TaskManager;
