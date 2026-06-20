import React, { useRef, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  Pencil, Eraser, Square, Circle, Minus, Trash2, 
  Save, Undo2, Redo2, Check, AlertCircle, Palette,
  ChevronDown, Image as ImageIcon, Copy, Scissors, Clipboard,
  RotateCw, ZoomIn, ZoomOut, Maximize2, HelpCircle
} from 'lucide-react';
import { Stage, Layer, Line, Rect, Circle as KonvaCircle, Image as KonvaImage } from 'react-konva';
import { useWindowStore, useDialogStore } from '../store';

const Paint = ({ window }) => {
  const { closeWindow, updateWindowProps } = useWindowStore();
  const { openThreeChoice } = useDialogStore();

  const containerRef = useRef(null);
  const stageRef = useRef(null);
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState('pencil');
  const [color, setColor] = useState('#000000');
  const [size, setSize] = useState(4);
  const [status, setStatus] = useState('');
  
  const [shapes, setShapes] = useState([]);
  const [history, setHistory] = useState([[]]);
  const [historyStep, setHistoryStep] = useState(0);
  const [filename, setFilename] = useState('');
  const [savedFilename, setSavedFilename] = useState('');

  const [activeTab, setActiveTab] = useState('Home');
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [savedShapesStr, setSavedShapesStr] = useState('[]');

  const getShapesRepresentation = (shapesList) => {
    return JSON.stringify(shapesList.map(s => {
      if (s.type === 'image') return { type: 'image', x: s.x, y: s.y };
      return s;
    }));
  };

  const saveToHistory = useCallback((newShapes) => {
    setHistory(prev => {
        const nextHistory = prev.slice(0, historyStep + 1);
        nextHistory.push(newShapes);
        if (nextHistory.length > 30) {
            nextHistory.shift();
        }
        return nextHistory;
    });
    setHistoryStep(prev => prev + 1);
  }, [historyStep]);

  useEffect(() => {
    if (window?.title?.startsWith('Paint - ')) {
        const fn = window.title.replace('Paint - ', '');
        setFilename(fn);
        setSavedFilename(fn);
        
        const fetchFile = async () => {
            try {
                setStatus('loading');
                const res = await axios.get(`/api/files/${fn}`);
                if (res.data.content !== undefined) {
                    const img = new window.Image();
                    img.src = res.data.content;
                    img.onload = () => {
                        const imgShape = {
                            type: 'image',
                            image: img,
                            x: 0,
                            y: 0
                        };
                        setShapes([imgShape]);
                        setHistory([[imgShape]]);
                        setHistoryStep(0);
                        setSavedShapesStr(getShapesRepresentation([imgShape]));
                    };
                }
                setStatus('');
            } catch (err) {
                console.error(err);
                setStatus('error');
            }
        };
        fetchFile();
    }
  }, [window?.title]);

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
    setShapes([]);
    saveToHistory([]);
  };

  const handleMouseDown = (e) => {
    setIsDrawing(true);
    const pos = e.target.getStage().getPointerPosition();

    if (pos) {
      if (tool === 'pencil' || tool === 'eraser') {
        const newShape = {
          type: 'line',
          points: [pos.x, pos.y],
          stroke: tool === 'eraser' ? '#ffffff' : color,
          strokeWidth: parseInt(size),
          globalCompositeOperation: 'source-over',
        };
        setShapes([...shapes, newShape]);
      } else if (tool === 'rect') {
        setShapes([...shapes, { type: 'rect', startX: pos.x, startY: pos.y, width: 0, height: 0, stroke: color, strokeWidth: parseInt(size) }]);
      } else if (tool === 'circle') {
        setShapes([...shapes, { type: 'circle', startX: pos.x, startY: pos.y, radius: 0, stroke: color, strokeWidth: parseInt(size) }]);
      } else if (tool === 'line') {
        setShapes([...shapes, { type: 'primitive-line', points: [pos.x, pos.y, pos.x, pos.y], stroke: color, strokeWidth: parseInt(size) }]);
      }
    }
  };

  const handleMouseMove = (e) => {
    if (!isDrawing) return;

    const stage = e.target.getStage();
    const point = stage.getPointerPosition();
    if (!point) return;

    let newShapes = shapes.concat();
    let currentShape = newShapes[newShapes.length - 1];
    if (!currentShape) return;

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
      const nameToSave = filename || `Artwork-${Date.now().toString().slice(-4)}.png`;
      await axios.post('/api/files', {
        name: nameToSave,
        content: dataUrl,
        appFolder: 'Paint'
      });
      setFilename(nameToSave);
      setSavedFilename(nameToSave);
      setSavedShapesStr(getShapesRepresentation(shapes));
      setStatus('saved');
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
    const isDirty = getShapesRepresentation(shapes) !== savedShapesStr || filename !== savedFilename;
    
    const onCloseAttempt = () => {
      if (isDirty) {
        openThreeChoice(
          'Unsaved Changes',
          `Do you want to save changes to ${filename || 'Untitled'}?`,
          async () => {
            const success = await handleSave();
            if (success) {
              closeWindow(window.id);
            }
          },
          () => {
            closeWindow(window.id);
          },
          () => {}
        );
      } else {
        closeWindow(window.id);
      }
    };

    updateWindowProps(window.id, { onCloseAttempt });
  }, [shapes, savedShapesStr, filename, savedFilename, window?.id, openThreeChoice, closeWindow, updateWindowProps]);

  const standardColors = [
    '#000000', '#7f7f7f', '#880015', '#ed1c24', '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4',
    '#ffffff', '#c3c3c3', '#b5e61d', '#ffc90e', '#ffeaec', '#efe4b0', '#dbe6f1', '#e8e8e8', '#d3d3d3', '#b0b0b0'
  ];

  return (
    <div className="flex flex-col h-full bg-[#f5f6f7] text-gray-800 overflow-hidden font-sans select-none">
      {/* Top Windows Ribbon Bar wrapper */}
      <div className="bg-[#f5f6f7] border-b border-[#dadbdc] z-20 flex flex-col flex-shrink-0">
        
        {/* Menu Tabs Strip */}
        <div className="flex items-center h-8 px-1 space-x-1 border-b border-[#e5e5e5]">
          <div className="relative">
            <button 
              onClick={() => setFileMenuOpen(!fileMenuOpen)}
              className="bg-[#1979ca] hover:bg-[#1564a9] text-white px-5 h-8 flex items-center font-bold text-xs select-none transition-colors"
            >
              File
            </button>
            {fileMenuOpen && (
              <div className="absolute left-0 mt-0.5 w-48 bg-white border border-[#dadbdc] rounded shadow-xl z-[100] py-1 text-xs text-gray-700">
                <button 
                  onClick={() => {
                    setFileMenuOpen(false);
                    clearCanvas();
                    setFilename('');
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-[#e5f1fb] hover:text-black flex items-center space-x-3"
                >
                  <FilePlus size={14} />
                  <span>New</span>
                </button>
                <button 
                  onClick={() => {
                    setFileMenuOpen(false);
                    handleSave();
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-[#e5f1fb] hover:text-black flex items-center space-x-3"
                >
                  <Save size={14} />
                  <span>Save</span>
                </button>
                <div className="h-[1px] bg-gray-200 my-1" />
                <button 
                  onClick={() => {
                    setFileMenuOpen(false);
                    closeWindow(window.id);
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-[#e5f1fb] hover:text-black"
                >
                  Exit Paint
                </button>
              </div>
            )}
          </div>

          {['Home', 'View'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 h-8 text-xs font-semibold select-none flex items-center relative ${activeTab === tab ? 'bg-white border-t border-l border-r border-[#dadbdc] text-black z-10' : 'text-gray-600 hover:bg-[#e1dfdd] hover:text-black'}`}
            >
              {tab}
            </button>
          ))}

          {/* Quick Access Info / Save Icon */}
          <div className="flex-1" />
          <div className="flex items-center space-x-3 pr-4 text-xs font-medium text-gray-500 font-mono">
            {filename || 'Untitled.png'}
            {status === 'saving' && <span className="text-blue-500 font-bold ml-2">Saving...</span>}
            {status === 'saved' && <span className="text-green-600 font-bold ml-2">Saved</span>}
          </div>
        </div>

        {/* Ribbon Area */}
        <div className="h-24 px-4 bg-white flex items-center space-x-0 overflow-hidden select-none border-b border-[#dadbdc]">
          {activeTab === 'Home' ? (
            <>
              {/* Clipboard Group */}
              <RibbonSection label="Clipboard">
                <button onClick={() => alert('Paste placeholder')} className="flex flex-col items-center justify-center p-1 hover:bg-[#e5f1fb] rounded text-gray-700 min-w-[48px]">
                  <Clipboard size={22} className="text-[#1979ca]" />
                  <span className="text-[10px] mt-1">Paste</span>
                </button>
                <div className="flex flex-col space-y-1 ml-1 justify-center">
                  <button onClick={() => alert('Cut placeholder')} className="flex items-center space-x-1.5 px-2 py-0.5 hover:bg-[#e5f1fb] rounded text-[10px] text-gray-700">
                    <Scissors size={12} />
                    <span>Cut</span>
                  </button>
                  <button onClick={() => alert('Copy placeholder')} className="flex items-center space-x-1.5 px-2 py-0.5 hover:bg-[#e5f1fb] rounded text-[10px] text-gray-700">
                    <Copy size={12} />
                    <span>Copy</span>
                  </button>
                </div>
              </RibbonSection>

              {/* Tools Group */}
              <RibbonSection label="Tools">
                <div className="grid grid-cols-3 gap-1 p-0.5">
                  <IconButton active={tool === 'pencil'} onClick={() => setTool('pencil')} icon={Pencil} title="Pencil" />
                  <IconButton active={tool === 'eraser'} onClick={() => setTool('eraser')} icon={Eraser} title="Eraser" />
                  <IconButton onClick={() => { if(confirm('Clear entire canvas?')) clearCanvas(); }} icon={Trash2} title="Clear Canvas" />
                </div>
              </RibbonSection>

              {/* Shapes Group */}
              <RibbonSection label="Shapes">
                <div className="grid grid-cols-2 gap-1 p-0.5 mr-2">
                  <IconButton active={tool === 'line'} onClick={() => setTool('line')} icon={Minus} title="Line" />
                  <IconButton active={tool === 'rect'} onClick={() => setTool('rect')} icon={Square} title="Rectangle" />
                  <IconButton active={tool === 'circle'} onClick={() => setTool('circle')} icon={Circle} title="Oval" />
                </div>
                <div className="flex flex-col space-y-1 justify-center ml-2 border-l border-[#e5e5e5] pl-2">
                  <div className="flex items-center space-x-1">
                    <button onClick={undo} className={`p-1.5 rounded hover:bg-[#e5f1fb] ${historyStep > 0 ? 'text-gray-700' : 'text-gray-300 pointer-events-none'}`} title="Undo"><Undo2 size={15} /></button>
                    <button onClick={redo} className={`p-1.5 rounded hover:bg-[#e5f1fb] ${historyStep < history.length - 1 ? 'text-gray-700' : 'text-gray-300 pointer-events-none'}`} title="Redo"><Redo2 size={15} /></button>
                  </div>
                </div>
              </RibbonSection>

              {/* Size Group */}
              <RibbonSection label="Size">
                <div className="flex flex-col space-y-1 items-center justify-center min-w-[70px]">
                  <div className="flex items-center space-x-1 text-xs font-bold text-gray-500">
                    <span>{size}px</span>
                  </div>
                  <div className="flex flex-wrap w-24 gap-1 justify-center">
                    {[2, 4, 8, 15, 30].map(w => (
                      <button 
                        key={w} 
                        onClick={() => setSize(w)}
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${size === w ? 'bg-[#1979ca] text-white border-[#1979ca]' : 'bg-gray-100 hover:bg-gray-200 border-gray-300'}`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>
              </RibbonSection>

              {/* Colors Group */}
              <RibbonSection label="Colors">
                {/* Active Color Block */}
                <div className="flex flex-col items-center justify-center mr-3">
                  <div 
                    className="w-8 h-8 rounded border border-gray-400 shadow-inner"
                    style={{ backgroundColor: color }}
                    title="Active Color"
                  />
                  <span className="text-[9px] text-gray-500 font-bold mt-1">Color 1</span>
                </div>

                {/* Swatches Grid */}
                <div className="grid grid-cols-10 gap-0.5 mr-3">
                  {standardColors.map((c, i) => (
                    <button
                      key={i}
                      onClick={() => setColor(c)}
                      className={`w-4 h-4 border border-gray-300 shadow-sm transition-transform active:scale-95 ${color === c ? 'ring-2 ring-[#1979ca] scale-110 z-10' : 'hover:scale-115'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>

                {/* Advanced Color Input */}
                <div className="flex flex-col items-center justify-center border-l border-[#e5e5e5] pl-3">
                  <input 
                    type="color" 
                    value={color} 
                    onChange={(e) => setColor(e.target.value)} 
                    className="w-7 h-7 bg-transparent border-none cursor-pointer p-0 m-0" 
                    title="Edit Colors"
                  />
                  <span className="text-[9px] text-gray-500 font-bold mt-1">Edit</span>
                </div>
              </RibbonSection>
            </>
          ) : (
            <>
              {/* View Tab Tools */}
              <RibbonSection label="Zoom">
                <button onClick={() => alert('Zoom In placeholder')} className="flex flex-col items-center justify-center p-1.5 hover:bg-[#e5f1fb] rounded text-gray-700 min-w-[48px]">
                  <ZoomIn size={22} />
                  <span className="text-[10px] mt-1">Zoom In</span>
                </button>
                <button onClick={() => alert('Zoom Out placeholder')} className="flex flex-col items-center justify-center p-1.5 hover:bg-[#e5f1fb] rounded text-gray-700 min-w-[48px]">
                  <ZoomOut size={22} />
                  <span className="text-[10px] mt-1">Zoom Out</span>
                </button>
              </RibbonSection>
              <RibbonSection label="Show or Hide">
                <label className="flex items-center space-x-2 text-xs text-gray-700 px-2 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded" />
                  <span>Rulers</span>
                </label>
                <label className="flex items-center space-x-2 text-xs text-gray-700 px-2 cursor-pointer">
                  <input type="checkbox" className="rounded" />
                  <span>Gridlines</span>
                </label>
              </RibbonSection>
            </>
          )}
        </div>
      </div>

      {/* Main Workspace (centered canvas sheet inside light gray background) */}
      <div className="flex-1 bg-[#e9ecf0] overflow-auto p-12 flex items-start justify-center" ref={containerRef}>
        <div className="bg-white shadow-[0_4px_20px_rgba(0,0,0,0.12)] border border-[#adb2b5] flex-shrink-0 relative">
          <Stage
            width={800}
            height={600}
            onMouseDown={handleMouseDown}
            onMousemove={handleMouseMove}
            onMouseup={handleMouseUp}
            onMouseLeave={handleMouseUp}
            ref={stageRef}
            className="bg-white cursor-crosshair"
          >
            {/* Background Layer (Solid color to ensure transparent pixels are white when saved) */}
            <Layer>
              <Rect x={0} y={0} width={800} height={600} fill="#ffffff" />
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
                } else if (shape.type === 'image') {
                  return (
                    <KonvaImage
                      key={i}
                      image={shape.image}
                      x={shape.x}
                      y={shape.y}
                      width={800}
                      height={600}
                    />
                  );
                }
                return null;
              })}
            </Layer>
          </Stage>

          {/* Canvas Drag indicator handle */}
          <div className="absolute right-0 bottom-0 w-2 h-2 bg-gray-500 border border-white cursor-se-resize translate-x-1/2 translate-y-1/2" />
        </div>
      </div>

      {/* Windows Paint Status Bar */}
      <div className="bg-[#f0f0f0] border-t border-[#dadbdc] h-6 px-4 flex items-center justify-between text-xs text-gray-500 font-medium select-none z-20">
        <div className="flex items-center space-x-6">
          <span>{tool.toUpperCase()} mode</span>
          <span className="opacity-40">|</span>
          <span>800 x 600px</span>
        </div>
        <div className="flex items-center space-x-4">
          <span>100%</span>
        </div>
      </div>
    </div>
  );
};

const RibbonSection = ({ label, children }) => (
  <div className="flex flex-col h-full py-1.5 px-3 border-r border-[#e5e5e5] justify-between">
    <div className="flex-1 flex items-center">
      {children}
    </div>
    <span className="text-[9px] text-gray-400 text-center select-none font-medium mt-1">{label}</span>
  </div>
);

const IconButton = ({ active, onClick, icon: Icon, title }) => (
  <button
    onClick={onClick}
    title={title}
    className={`p-1 rounded transition-colors ${active ? 'bg-[#cce4f7] border border-[#a3d0f5] text-black' : 'hover:bg-[#e5f1fb] text-gray-700'}`}
  >
    <Icon size={16} />
  </button>
);

export default Paint;
