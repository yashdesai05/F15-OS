import React, { useRef, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  Pencil, Eraser, Square, Circle, Minus, Trash2, 
  Save, Undo2, Redo2, Check, AlertCircle, Palette
} from 'lucide-react';
import { Stage, Layer, Line, Rect, Circle as KonvaCircle } from 'react-konva';

const Paint = () => {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState('pencil');
  const [color, setColor] = useState('#ffffff');
  const [size, setSize] = useState(5);
  const [status, setStatus] = useState('');
  
  const [shapes, setShapes] = useState([]);
  const [history, setHistory] = useState([[]]);
  const [historyStep, setHistoryStep] = useState(0);

  // Resize handling
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver(entries => {
      for (let entry of entries) {
        setDimensions({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const saveToHistory = useCallback((newShapes) => {
    const nextHistory = history.slice(0, historyStep + 1);
    nextHistory.push(newShapes);
    // limit history size to 30 to save memory
    if (nextHistory.length > 30) {
        nextHistory.shift();
    }
    setHistory(nextHistory);
    setHistoryStep(nextHistory.length - 1);
  }, [history, historyStep]);

  const undo = () => {
    if (historyStep === 0) return;
    const nextStep = historyStep - 1;
    setHistoryStep(nextStep);
    setShapes(history[nextStep]);
  };

  const redo = () => {
    if (historyStep === history.length - 1) return;
    const nextStep = historyStep + 1;
    setHistoryStep(nextStep);
    setShapes(history[nextStep]);
  };

  const clearCanvas = () => {
    if (confirm('Clear entire canvas?')) {
        setShapes([]);
        saveToHistory([]);
    }
  };

  const handleMouseDown = (e) => {
    setIsDrawing(true);
    const pos = e.target.getStage().getPointerPosition();

    if (tool === 'pencil' || tool === 'eraser') {
      const newShape = {
        type: 'line',
        points: [pos.x, pos.y],
        stroke: color,
        strokeWidth: parseInt(size),
        globalCompositeOperation: tool === 'eraser' ? 'destination-out' : 'source-over',
      };
      setShapes([...shapes, newShape]);
    } else if (tool === 'rect') {
      setShapes([...shapes, { type: 'rect', startX: pos.x, startY: pos.y, width: 0, height: 0, stroke: color, strokeWidth: parseInt(size) }]);
    } else if (tool === 'circle') {
      setShapes([...shapes, { type: 'circle', startX: pos.x, startY: pos.y, radius: 0, stroke: color, strokeWidth: parseInt(size) }]);
    } else if (tool === 'line') {
      setShapes([...shapes, { type: 'primitive-line', points: [pos.x, pos.y, pos.x, pos.y], stroke: color, strokeWidth: parseInt(size) }]);
    }
  };

  const handleMouseMove = (e) => {
    if (!isDrawing) return;

    const stage = e.target.getStage();
    const point = stage.getPointerPosition();
    let newShapes = shapes.concat();
    let currentShape = newShapes[newShapes.length - 1];

    if (currentShape.type === 'line') {
      currentShape.points = currentShape.points.concat([point.x, point.y]);
    } else if (currentShape.type === 'rect') {
      currentShape.width = point.x - currentShape.startX;
      currentShape.height = point.y - currentShape.startY;
    } else if (currentShape.type === 'circle') {
      const dx = point.x - currentShape.startX;
      const dy = point.y - currentShape.startY;
      currentShape.radius = Math.sqrt(dx * dx + dy * dy);
    } else if (currentShape.type === 'primitive-line') {
      currentShape.points[2] = point.x;
      currentShape.points[3] = point.y;
    }

    newShapes[newShapes.length - 1] = currentShape;
    setShapes(newShapes);
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    saveToHistory(shapes);
  };

  const handleSave = async () => {
    try {
      setStatus('saving');
      const dataUrl = stageRef.current.toDataURL({ pixelRatio: 2 });
      await axios.post('http://localhost:5000/api/files', {
        name: `Artwork-${Date.now().toString().slice(-4)}.png`,
        content: dataUrl,
        appFolder: 'Paint'
      });
      setStatus('saved');
      setTimeout(() => setStatus(''), 2000);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus(''), 3000);
    }
  };

  const colors = [
    '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', 
    '#ffff00', '#ff00ff', '#00ffff', '#ffa500', '#800080',
    '#a52a2a', '#808080', '#c0c0c0', '#ffd700', '#4b0082'
  ];

  return (
    <div className="flex flex-col h-full bg-[#2a2a2a] text-white overflow-hidden font-sans">
      {/* Top Professional Header */}
      <div className="bg-[#1e1e1e] px-4 py-2 border-b border-white/5 flex items-center justify-between z-20">
            <div className="flex items-center space-x-3">
                <div className="bg-pink-500 p-1.5 rounded-lg shadow-lg shadow-pink-500/20">
                    <Palette size={18} className="text-white" />
                </div>
                <span className="text-xs font-black uppercase tracking-[0.2em] opacity-80">Antigravity Paint Pro</span>
            </div>
            <div className="flex items-center space-x-4">
                <div className="flex items-center bg-white/5 p-1 rounded-xl">
                    <button onClick={undo} className={`p-2 rounded-lg transition-colors ${historyStep > 0 ? 'opacity-100 hover:bg-white/10' : 'opacity-30 cursor-not-allowed'}`} title="Undo"><Undo2 size={16} /></button>
                    <button onClick={redo} className={`p-2 rounded-lg transition-colors ${historyStep < history.length - 1 ? 'opacity-100 hover:bg-white/10' : 'opacity-30 cursor-not-allowed'}`} title="Redo"><Redo2 size={16} /></button>
                </div>
                <button 
                  onClick={handleSave}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/20 flex items-center space-x-2 transition-all active:scale-95"
                >
                    {status === 'saving' ? <div className="w-3 h-3 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : 
                     (status === 'saved' ? <Check size={14} /> : (status === 'error' ? <AlertCircle size={14} /> : <Save size={14} />))}
                    <span>{status === 'saved' ? 'Saved' : 'Export PNG'}</span>
                </button>
            </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar Tools */}
        <div className="w-16 bg-[#1e1e1e] border-r border-white/5 flex flex-col items-center py-6 space-y-6 shadow-2xl z-20">
            <ToolButton active={tool === 'pencil'} onClick={() => setTool('pencil')} icon={Pencil} label="Pencil" />
            <ToolButton active={tool === 'rect'} onClick={() => setTool('rect')} icon={Square} label="Rectangle" />
            <ToolButton active={tool === 'circle'} onClick={() => setTool('circle')} icon={Circle} label="Circle" />
            <ToolButton active={tool === 'line'} onClick={() => setTool('line')} icon={Minus} label="Line" />
            <ToolButton active={tool === 'eraser'} onClick={() => setTool('eraser')} icon={Eraser} label="Eraser" />
            <div className="w-8 h-[1px] bg-white/5" />
            <button onClick={clearCanvas} className="p-3 rounded-2xl bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-all shadow-lg hover:shadow-red-500/20"><Trash2 size={20} /></button>
        </div>

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col relative bg-[#121212]">
            {/* Tool Options Bar */}
            <div className="bg-[#1e1e1e]/50 backdrop-blur-md px-6 py-3 flex items-center space-x-8 border-b border-white/5 z-20">
                <div className="flex flex-col space-y-1">
                    <span className="text-[9px] font-black uppercase tracking-widest opacity-30">Brush Size</span>
                    <input type="range" min="1" max="100" value={size} onChange={(e) => setSize(e.target.value)} className="w-32 accent-pink-500" />
                </div>
                <div className="h-8 w-[1px] bg-white/5" />
                <div className="flex flex-col space-y-2">
                    <span className="text-[9px] font-black uppercase tracking-widest opacity-30">Active Palette</span>
                    <div className="flex items-center space-x-1.5 flex-wrap max-w-[300px]">
                        {colors.map(c => (
                            <button 
                                key={c} 
                                onClick={() => setColor(c)}
                                className={`w-5 h-5 rounded-full border-2 transition-all ${color === c ? 'border-white scale-125 shadow-lg' : 'border-transparent opacity-60 hover:opacity-100 hover:scale-110'}`} 
                                style={{ backgroundColor: c }} 
                            />
                        ))}
                        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-5 h-5 bg-transparent border-none cursor-pointer p-0 m-0" />
                    </div>
                </div>
            </div>

            <div className="flex-1 relative cursor-crosshair overflow-hidden group" ref={containerRef}>
                {dimensions.width > 0 && dimensions.height > 0 && (
                    <Stage
                        width={dimensions.width}
                        height={dimensions.height}
                        onMouseDown={handleMouseDown}
                        onMousemove={handleMouseMove}
                        onMouseup={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                        ref={stageRef}
                        className="w-full h-full bg-[#181818]"
                    >
                        {/* Background Layer (Solid color to ensure transparent pixels are black when saved) */}
                        <Layer>
                            <Rect x={0} y={0} width={dimensions.width} height={dimensions.height} fill="#181818" />
                        </Layer>

                        <Layer>
                            {shapes.map((shape, i) => {
                                if (shape.type === 'line') {
                                    return (
                                        <Line
                                            key={i}
                                            points={shape.points}
                                            stroke={shape.stroke}
                                            strokeWidth={shape.strokeWidth}
                                            tension={0.5}
                                            lineCap="round"
                                            lineJoin="round"
                                            globalCompositeOperation={shape.globalCompositeOperation}
                                        />
                                    );
                                } else if (shape.type === 'rect') {
                                    return (
                                        <Rect
                                            key={i}
                                            x={shape.startX}
                                            y={shape.startY}
                                            width={shape.width}
                                            height={shape.height}
                                            stroke={shape.stroke}
                                            strokeWidth={shape.strokeWidth}
                                        />
                                    );
                                } else if (shape.type === 'circle') {
                                    return (
                                        <KonvaCircle
                                            key={i}
                                            x={shape.startX}
                                            y={shape.startY}
                                            radius={Math.abs(shape.radius)}
                                            stroke={shape.stroke}
                                            strokeWidth={shape.strokeWidth}
                                        />
                                    );
                                } else if (shape.type === 'primitive-line') {
                                    return (
                                        <Line
                                            key={i}
                                            points={shape.points}
                                            stroke={shape.stroke}
                                            strokeWidth={shape.strokeWidth}
                                            lineCap="round"
                                            lineJoin="round"
                                        />
                                    );
                                }
                                return null;
                            })}
                        </Layer>
                    </Stage>
                )}
                
                {/* Floating Tooltips */}
                <div className="absolute bottom-6 right-6 px-4 py-2 bg-black/50 backdrop-blur-xl border border-white/5 rounded-2xl text-[10px] font-mono opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-4 pointer-events-none">
                    <span className="text-white/40">Tool: <span className="text-pink-400 font-bold uppercase">{tool}</span></span>
                    <span className="text-white/40">Size: <span className="text-white">{size}px</span></span>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

const ToolButton = ({ active, onClick, icon: Icon, label }) => (
    <button 
        onClick={onClick}
        title={label}
        className={`p-3.5 rounded-2xl transition-all duration-300 relative group ${active ? 'bg-pink-500 text-white shadow-xl shadow-pink-500/20 scale-110' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
    >
        <Icon size={22} />
        {active && <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-pink-500 rounded-r-full" />}
    </button>
);

export default Paint;
