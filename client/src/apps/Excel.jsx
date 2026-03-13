import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import jspreadsheet from 'jspreadsheet-ce';
import 'jspreadsheet-ce/dist/jspreadsheet.css';
import { 
    FileSpreadsheet, Save, Sigma, 
    Table, Grid3X3, Search, User, ChevronDown, Plus,
    Type, AlignCenter, Bold, Italic, FunctionSquare,
    Image as ImageIcon, BarChart3, Lock, Eye, HelpCircle,
    Layout, Filter, Database, MessageSquare
} from 'lucide-react';

const Excel = () => {
  const [status, setStatus] = useState('');
  const [activeTab, setActiveTab] = useState('Home');
  const [selection, setSelection] = useState({ col: 'A', row: 1, val: '' });
  const jspreadsheetRef = useRef(null);
  const spreadsheetInstance = useRef(null);

  useEffect(() => {
    const container = jspreadsheetRef.current;
    if (!container) return;
    
    const initialData = Array.from({length: 40}, () => Array(26).fill(''));

    spreadsheetInstance.current = jspreadsheet(container, {
        data: initialData,
        minDimensions: [26, 40],
        tableOverflow: true,
        tableWidth: "100%",
        tableHeight: "100%",
        columns: Array.from({length: 26}, () => ({ type: 'text', width: 100 })),
        onselection: (instance, x1, y1) => {
            const col = String.fromCharCode(65 + parseInt(x1));
            const row = parseInt(y1) + 1;
            const val = instance.jexcel.getValueFromCoords(x1, y1);
            setSelection({ col, row, val });
        },
        onchange: (instance, cell, x, y, value) => {
            setSelection(prev => ({ ...prev, val: value }));
        }
    });

    return () => {
        if (container) {
            container.innerHTML = '';
        }
    }
  }, []);

  const handleSave = async () => {
    try {
      setStatus('saving');
      const currentData = spreadsheetInstance.current?.getData() || [];
      await axios.post('http://localhost:5000/api/files', {
        name: 'Spreadsheet1.xlsx',
        content: JSON.stringify(currentData),
        appFolder: 'Excel'
      });
      setStatus('saved');
      setTimeout(() => setStatus(''), 2000);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus(''), 2000);
    }
  };

  const tabs = ['File', 'Home', 'Insert', 'Page Layout', 'Formulas', 'Data', 'Review', 'View', 'Help'];

  return (
    <div className="flex flex-col h-full bg-[#f3f2f1] text-gray-800 font-sans overflow-hidden">
      {/* Top Green Header */}
      <div className="bg-[#217346] text-white h-10 flex items-center justify-between px-4 flex-shrink-0 shadow-md relative z-20">
        <div className="flex items-center space-x-4">
            <div className="bg-white/10 p-1.5 rounded hover:bg-white/20 cursor-pointer transition-colors">
                <FileSpreadsheet size={16} />
            </div>
            <div className="flex flex-col">
                <span className="text-[11px] font-bold leading-tight">Book1.xlsx</span>
                <span className="text-[9px] opacity-70 leading-tight">Saved to Antigravity OS</span>
            </div>
        </div>
        
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center bg-black/10 rounded-md px-3 py-1 w-1/3">
            <Search size={14} className="opacity-60 mr-2" />
            <input 
                type="text" 
                placeholder="Search" 
                className="bg-transparent border-none outline-none text-xs w-full placeholder:text-white/40"
            />
        </div>

        <div className="flex items-center space-x-3">
             <div className="flex items-center space-x-1 mr-4">
                {status === 'saving' && <div className="w-2 h-2 rounded-full bg-green-300 animate-ping" />}
                <span className="text-[10px] opacity-60">
                    {status === 'saved' ? 'Saved' : (status === 'saving' ? 'Saving...' : '')}
                </span>
            </div>
            <div className="w-7 h-7 rounded-full bg-green-400 flex items-center justify-center border border-white/20">
                <User size={16} />
            </div>
        </div>
      </div>

      {/* Ribbon Workspace */}
      <div className="bg-white border-b border-gray-200 shadow-sm relative z-30">
        <div className="flex items-center px-4 h-9">
            {tabs.map(tab => (
                <button 
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`h-full px-4 text-xs transition-all relative ${activeTab === tab ? 'text-[#217346] font-bold after:content-[""] after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.5 after:bg-[#217346]' : 'hover:bg-gray-100'}`}
                >
                    {tab}
                </button>
            ))}
        </div>

        <div className="h-24 px-6 flex items-center space-x-0 bg-white border-t border-gray-100 overflow-hidden">
            {activeTab === 'Home' && (
                <>
                    <RibbonGroup label="Font">
                        <div className="flex items-center space-x-1 mb-1">
                            <Dropdown label="Calibri" width="w-24" />
                            <Dropdown label="11" width="w-10" />
                        </div>
                        <div className="flex items-center space-x-0.5">
                            <RibbonButton icon={Bold} />
                            <RibbonButton icon={Italic} />
                            <RibbonButton icon={Type} />
                        </div>
                    </RibbonGroup>
                    <RibbonGroup label="Alignment">
                        <div className="flex items-center space-x-0.5 mb-1">
                            <RibbonButton icon={AlignCenter} />
                            <RibbonButton icon={Grid3X3} />
                        </div>
                        <button className="text-[9px] text-gray-500 border border-gray-200 rounded px-1 py-0.5 hover:bg-gray-50">Merge & Center</button>
                    </RibbonGroup>
                    <RibbonGroup label="Number">
                        <Dropdown label="General" width="w-24" className="mb-1" />
                        <div className="flex items-center space-x-2 text-gray-500">
                            <span className="text-[10px] font-bold border rounded px-1 cursor-pointer">$</span>
                            <span className="text-[10px] font-bold border rounded px-1 cursor-pointer">%</span>
                        </div>
                    </RibbonGroup>
                </>
            )}

            {activeTab === 'Insert' && (
                <>
                    <RibbonGroup label="Tables">
                        <RibbonButton icon={Table} label="Table" />
                    </RibbonGroup>
                    <RibbonGroup label="Illustrations">
                        <RibbonButton icon={ImageIcon} label="Pictures" />
                    </RibbonGroup>
                    <RibbonGroup label="Charts">
                        <RibbonButton icon={BarChart3} label="Charts" />
                    </RibbonGroup>
                </>
            )}

            {activeTab === 'Formulas' && (
                <>
                    <RibbonGroup label="Function Library">
                        <RibbonButton icon={Sigma} label="AutoSum" />
                        <RibbonButton icon={FunctionSquare} label="Insert" />
                    </RibbonGroup>
                </>
            )}

            {activeTab === 'Page Layout' && (
                <>
                    <RibbonGroup label="Themes">
                        <RibbonButton icon={Layout} label="Themes" />
                    </RibbonGroup>
                </>
            )}

            {activeTab === 'Data' && (
                <>
                    <RibbonGroup label="Sort & Filter">
                        <RibbonButton icon={Filter} label="Filter" />
                        <RibbonButton icon={Database} label="Get Data" />
                    </RibbonGroup>
                </>
            )}

            {activeTab === 'Review' && (
                <>
                    <RibbonGroup label="Changes">
                        <RibbonButton icon={Lock} label="Protect" />
                        <RibbonButton icon={MessageSquare} label="Notes" />
                    </RibbonGroup>
                </>
            )}

            {activeTab === 'View' && (
                <>
                    <RibbonGroup label="Show">
                        <RibbonButton icon={Eye} label="Gridlines" active />
                        <RibbonButton icon={ChevronDown} label="Freeze" />
                    </RibbonGroup>
                </>
            )}

            {activeTab === 'Help' && (
                <>
                    <RibbonGroup label="Support">
                        <RibbonButton icon={HelpCircle} label="Contact" />
                    </RibbonGroup>
                </>
            )}

            <div className="flex-1 flex justify-end items-center pr-4">
                <button 
                    onClick={handleSave}
                    className="bg-[#217346] text-white px-5 py-2 rounded shadow-lg shadow-green-500/10 hover:bg-[#1a5a37] transition-all flex items-center space-x-2 active:scale-95"
                >
                    <Save size={16} />
                    <span className="text-[11px] font-bold uppercase tracking-widest">Save Sheet</span>
                </button>
            </div>
        </div>
      </div>

      {/* Formula Bar */}
      <div className="h-9 bg-white border-b border-gray-200 flex items-center px-2 space-x-2 flex-shrink-0 z-20">
          <div className="bg-gray-50 border border-gray-200 rounded px-3 py-1 text-[11px] font-bold text-gray-500 min-w-[60px] text-center">
              {selection.col}{selection.row}
          </div>
          <div className="w-[1px] h-4 bg-gray-200" />
          <FunctionSquare size={14} className="text-gray-400" />
          <input 
            type="text" 
            value={selection.val}
            onChange={(e) => {
                const newVal = e.target.value;
                setSelection(prev => ({ ...prev, val: newVal }));
                if (spreadsheetInstance.current) {
                    const x = selection.col.charCodeAt(0) - 65;
                    const y = selection.row - 1;
                    spreadsheetInstance.current.setValueFromCoords(x, y, newVal);
                }
            }}
            className="flex-1 bg-transparent border-none outline-none text-xs font-medium px-2"
            placeholder="Enter formula or value"
          />
      </div>

      {/* Spreadsheet Main Grid */}
      <div className="flex-1 overflow-hidden relative bg-[#e1e1e1] flex flex-col z-10">
          <style dangerouslySetInnerHTML={{__html: `
              .jexcel_container { 
                width: 100% !important; 
                height: 100% !important; 
                display: flex !important; 
                flex-direction: column !important; 
                background: #f3f3f3 !important;
              }
              .jexcel_content { 
                flex: 1 !important; 
                overflow: auto !important; 
                background: white !important;
              }
              .jexcel > thead > tr > td {
                background: #f8f9fa !important;
                font-size: 11px !important;
                border: 1px solid #d1d3d4 !important;
                color: #666 !important;
                height: 25px !important;
                font-weight: bold !important;
                text-align: center !important;
              }
              .jexcel > tbody > tr > td {
                border: 1px solid #e1e3e4 !important;
                font-size: 11px !important;
                padding: 4px 8px !important;
              }
          `}} />
          <div ref={jspreadsheetRef} className="w-full h-full" />
      </div>

      {/* Modern Excel Status Bar */}
      <div className="bg-[#217346] text-white h-7 flex items-center justify-between px-4 text-[10px] font-medium flex-shrink-0 z-20">
          <div className="flex items-center h-full">
              <div className="bg-white/10 px-4 h-full flex items-center cursor-pointer font-bold border-b-2 border-white">Sheet1</div>
              <div className="px-4 h-full flex items-center cursor-pointer hover:bg-white/5 opacity-60">Sheet2</div>
              <div className="px-2 h-full flex items-center cursor-pointer hover:bg-white/5 opacity-40"><Plus size={12} /></div>
          </div>
          <div className="flex items-center space-x-6">
              <span className="opacity-60">Ready</span>
              <div className="w-[1px] h-3 bg-white/20" />
              <div className="flex items-center space-x-4">
                  <span className="opacity-80">Sum: 0</span>
                  <span className="opacity-80">Count: 0</span>
              </div>
          </div>
      </div>
    </div>
  );
};

const RibbonGroup = ({ label, children }) => (
    <div className="flex flex-col h-full py-2 px-4 border-r border-gray-100 min-w-fit">
        <div className="flex-1 flex flex-col justify-center items-center">
            <div className="flex items-center space-x-1">
                {children}
            </div>
        </div>
        <span className="text-[8px] text-gray-400 text-center uppercase tracking-widest mt-1 font-bold">{label}</span>
    </div>
);

const Dropdown = ({ label, width, className = "" }) => (
    <div className={`flex items-center border border-gray-200 rounded px-2 py-0.5 text-[10px] ${width} cursor-pointer hover:bg-gray-50 ${className}`}>
        <span className="flex-1 truncate">{label}</span>
        <ChevronDown size={10} />
    </div>
);

const RibbonButton = ({ icon: Icon, label, onClick, active }) => {
    return (
        <button 
            onClick={onClick}
            className={`flex flex-col items-center justify-center p-1.5 rounded transition-all min-w-[48px] ${active ? 'bg-green-50 text-[#217346]' : 'hover:bg-gray-100 text-gray-600'}`}
        >
            <Icon size={18} strokeWidth={1.5} />
            {label && <span className="text-[9px] mt-1 whitespace-nowrap">{label}</span>}
        </button>
    );
};

export default Excel;

