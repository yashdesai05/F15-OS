import React, { useState } from 'react';
import { Delete, Trash2 } from 'lucide-react';

const Calculator = () => {
    const [display, setDisplay] = useState('0');
    const [equation, setEquation] = useState('');
    const [history, setHistory] = useState([]);

    const handleDigit = (digit) => {
        if (display === '0') {
            setDisplay(digit);
        } else {
            setDisplay(prev => prev + digit);
        }
    };

    const handleOperator = (operator) => {
        setEquation(prev => prev + display + ' ' + operator + ' ');
        setDisplay('0');
    };

    const handleClear = () => {
        setDisplay('0');
        setEquation('');
    };

    const handleBackspace = () => {
        if (display.length > 1) {
            setDisplay(prev => prev.slice(0, -1));
        } else {
            setDisplay('0');
        }
    };

    const handleCalculate = () => {
        let fullEq = equation + display;
        try {
            // Safe evaluation (using simple JS eval but sanitizing characters)
            const cleanEq = fullEq.replace(/x/g, '*').replace(/÷/g, '/');
            const result = eval(cleanEq);
            
            if (isNaN(result) || !isFinite(result)) {
                setDisplay('Error');
            } else {
                setDisplay(Number(result.toFixed(8)).toString()); // avoid float precision errors
                setHistory(prev => [...prev, `${fullEq} = ${result}`].slice(-5));
            }
            setEquation('');
        } catch (err) {
            setDisplay('Error');
        }
    };

    const handleScientific = (type) => {
        const val = parseFloat(display);
        if (isNaN(val)) return;
        
        let result;
        switch (type) {
            case 'sqrt':
                result = Math.sqrt(val);
                break;
            case 'sqr':
                result = val * val;
                break;
            case 'sin':
                result = Math.sin((val * Math.PI) / 180);
                break;
            case 'cos':
                result = Math.cos((val * Math.PI) / 180);
                break;
            case 'tan':
                result = Math.tan((val * Math.PI) / 180);
                break;
            case 'log':
                result = Math.log10(val);
                break;
            case 'ln':
                result = Math.log(val);
                break;
            default:
                return;
        }
        
        setDisplay(Number(result.toFixed(8)).toString());
        setHistory(prev => [...prev, `${type}(${val}) = ${Number(result.toFixed(8)).toString()}`].slice(-5));
    };

    return (
        <div className="flex h-full bg-[#0e1113] text-white select-none font-sans overflow-hidden">
            {/* Main Calculator */}
            <div className="flex-1 flex flex-col p-6 justify-between">
                {/* Displays */}
                <div className="text-right pr-2 space-y-1">
                    <div className="text-xs text-white/40 font-semibold font-mono h-5 overflow-hidden truncate">
                        {equation}
                    </div>
                    <div className="text-4xl font-black font-mono tracking-tight h-12 overflow-hidden select-text truncate">
                        {display}
                    </div>
                </div>

                {/* Keypad */}
                <div className="grid grid-cols-4 gap-2 mt-4">
                    {/* Row 1 Scientifics */}
                    <button onClick={() => handleScientific('sqrt')} className="py-3 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-xs font-bold text-blue-400 transition-all">√</button>
                    <button onClick={() => handleScientific('sqr')} className="py-3 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-xs font-bold text-blue-400 transition-all">x²</button>
                    <button onClick={() => handleScientific('sin')} className="py-3 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-xs font-bold text-blue-400 transition-all">sin</button>
                    <button onClick={() => handleScientific('cos')} className="py-3 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-xs font-bold text-blue-400 transition-all">cos</button>

                    {/* Row 2 Controls / Ops */}
                    <button onClick={handleClear} className="py-4 bg-red-500/10 hover:bg-red-500/20 active:scale-95 rounded-xl text-xs font-black text-red-400 transition-all">C</button>
                    <button onClick={handleBackspace} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl flex items-center justify-center text-white/70 transition-all"><Delete size={16} /></button>
                    <button onClick={() => handleScientific('tan')} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-xs font-bold text-blue-400 transition-all">tan</button>
                    <button onClick={() => handleOperator('/')} className="py-4 bg-white/10 hover:bg-white/15 active:scale-95 rounded-xl text-sm font-black text-blue-400 transition-all">÷</button>

                    {/* Row 3 Numbers */}
                    <button onClick={() => handleDigit('7')} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-sm font-bold transition-all">7</button>
                    <button onClick={() => handleDigit('8')} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-sm font-bold transition-all">8</button>
                    <button onClick={() => handleDigit('9')} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-sm font-bold transition-all">9</button>
                    <button onClick={() => handleOperator('*')} className="py-4 bg-white/10 hover:bg-white/15 active:scale-95 rounded-xl text-sm font-black text-blue-400 transition-all">x</button>

                    {/* Row 4 Numbers */}
                    <button onClick={() => handleDigit('4')} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-sm font-bold transition-all">4</button>
                    <button onClick={() => handleDigit('5')} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-sm font-bold transition-all">5</button>
                    <button onClick={() => handleDigit('6')} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-sm font-bold transition-all">6</button>
                    <button onClick={() => handleOperator('-')} className="py-4 bg-white/10 hover:bg-white/15 active:scale-95 rounded-xl text-sm font-black text-blue-400 transition-all">-</button>

                    {/* Row 5 Numbers */}
                    <button onClick={() => handleDigit('1')} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-sm font-bold transition-all">1</button>
                    <button onClick={() => handleDigit('2')} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-sm font-bold transition-all">2</button>
                    <button onClick={() => handleDigit('3')} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-sm font-bold transition-all">3</button>
                    <button onClick={() => handleOperator('+')} className="py-4 bg-white/10 hover:bg-white/15 active:scale-95 rounded-xl text-sm font-black text-blue-400 transition-all">+</button>

                    {/* Row 6 Zero / Equals */}
                    <button onClick={() => handleDigit('0')} className="col-span-2 py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-sm font-bold transition-all">0</button>
                    <button onClick={() => handleDigit('.')} className="py-4 bg-white/5 hover:bg-white/10 active:scale-95 rounded-xl text-sm font-bold transition-all">.</button>
                    <button onClick={handleCalculate} className="py-4 bg-blue-600 hover:bg-blue-500 active:scale-95 rounded-xl text-sm font-black text-white transition-all shadow-lg shadow-blue-500/20">=</button>
                </div>
            </div>

            {/* History Sidebar */}
            <div className="w-44 bg-black/20 border-l border-white/5 p-4 flex flex-col justify-between flex-shrink-0">
                <div>
                    <div className="flex items-center justify-between text-[9px] font-black text-slate-500 uppercase tracking-widest mb-4">
                        <span>History</span>
                        <button onClick={() => setHistory([])} className="text-slate-500 hover:text-red-400 transition-colors"><Trash2 size={12} /></button>
                    </div>
                    <div className="space-y-3 overflow-y-auto max-h-[260px] pr-1">
                        {history.map((item, idx) => (
                            <div key={idx} className="text-[10px] font-semibold text-slate-400 border-b border-white/5 pb-2 font-mono break-all leading-relaxed">
                                {item}
                            </div>
                        ))}
                        {history.length === 0 && (
                            <div className="text-[10px] text-slate-600 italic mt-8 text-center">No history yet</div>
                        )}
                    </div>
                </div>
                <div className="text-[8.5px] text-slate-500 font-mono tracking-tighter text-center">F15 OS Calc Core v1.0</div>
            </div>
        </div>
    );
};

export default Calculator;
