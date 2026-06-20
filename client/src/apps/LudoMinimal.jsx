import React, { useState, useEffect, useMemo, useReducer, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Crown, Zap, Cpu, Users, ChevronRight, Gamepad2, Settings, Trophy, Dice1, Dice2, Dice3, Dice4, Dice5, Dice6 } from 'lucide-react';
import {
  COLORS, HOME_SLOTS,
  getPiecePos, getCellType, smartBotMove,
  INIT_PIECES, gameReducer
} from './ludoEngine';

// Minimalist High-Saturation Palette
const MINIMAL_HEX = {
  red: '#FF1744',
  green: '#00E676',
  blue: '#2979FF',
  yellow: '#FFEA00',
  white: '#FFFFFF',
  charcoal: '#121212',
  grid: '#1A1A1A'
};

const MINIMAL_GLOW = {
  red: 'rgba(255, 23, 68, 0.4)',
  green: 'rgba(0, 230, 118, 0.4)',
  blue: 'rgba(41, 121, 255, 0.4)',
  yellow: 'rgba(255, 234, 0, 0.4)'
};

/* ─── UI COMPONENTS ─── */

const GlassPanel = ({ children, className = '', style = {} }) => (
  <div 
    className={`rounded-2xl border border-white/5 bg-white/[0.03] backdrop-blur-xl shadow-2xl ${className}`} 
    style={style}
  >
    {children}
  </div>
);

const DiceIcon = ({ val, color, size = 48 }) => {
  const Icons = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6];
  const Icon = Icons[(val || 1) - 1];
  return <Icon size={size} style={{ color }} />;
};

/* ═══ MAIN LUDO GAME ═══ */

export default function LudoMinimal() {
  const [setup, setSetup] = useState(null);

  if (!setup) return <SetupMenu onStart={setSetup} />;

  return <LudoBoard activePlayers={setup.activePlayers} bots={setup.bots} onExit={() => setSetup(null)} />;
}

const SetupMenu = ({ onStart }) => {
  const [gameMode, setGameMode] = useState('bot');
  const playerCount = 4;

  return (
    <div className="flex h-full w-full items-center justify-center bg-black font-sans">
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-md flex flex-col gap-10 p-8"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
            <Gamepad2 size={32} className="text-white" />
          </div>
          <h1 className="text-4xl font-black tracking-tighter text-white uppercase italic">Ludo <span className="text-[#2979FF]">Minimal</span></h1>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button 
            onClick={() => setGameMode('bot')}
            className={`p-6 rounded-2xl border transition-all flex flex-col items-center gap-2 ${gameMode === 'bot' ? 'border-[#2979FF] bg-[#2979FF]/10 text-white' : 'border-white/5 bg-white/5 text-white/40'}`}
          >
            <Cpu size={24} />
            <span className="text-[10px] font-black uppercase tracking-widest">VS AI</span>
          </button>
          <button 
            onClick={() => setGameMode('local')}
            className={`p-6 rounded-2xl border transition-all flex flex-col items-center gap-2 ${gameMode === 'local' ? 'border-[#FF1744] bg-[#FF1744]/10 text-white' : 'border-white/5 bg-white/5 text-white/40'}`}
          >
            <Users size={24} />
            <span className="text-[10px] font-black uppercase tracking-widest">LOCAL</span>
          </button>
        </div>

        <button 
          onClick={() => onStart({ 
            activePlayers: COLORS.slice(0, playerCount), 
            bots: gameMode === 'bot' ? COLORS.slice(1, playerCount) : [] 
          })}
          className="w-full py-6 rounded-2xl bg-white text-black font-black uppercase tracking-[0.4em] text-xs hover:scale-[1.02] transition-all"
        >
          Start Simulation
        </button>
      </motion.div>
    </div>
  );
};

function LudoBoard({ activePlayers, bots, onExit }) {
  const [state, dispatch] = useReducer(gameReducer, initState(activePlayers, bots));
  const { turn, dice, rolling, rolled, pieces, winner } = state;

  const activeColor = activePlayers[turn];
  const isBot = bots.includes(activeColor);

  const validMoves = useMemo(() => {
    if (!rolled || dice === null) return [];
    const res = [];
    pieces[activeColor].forEach((step, i) => {
      if (step === 56) return;
      if (step === -1 && dice === 6) res.push(i);
      else if (step >= 0 && step + dice <= 56) res.push(i);
    });
    return res;
  }, [rolled, dice, pieces, activeColor]);

  useEffect(() => {
    if (rolled && dice !== null && validMoves.length === 0 && !winner) {
      setTimeout(() => dispatch({ type: 'SKIP_TURN' }), 800);
    }
  }, [rolled, dice, validMoves, winner]);

  useEffect(() => {
    if (isBot && !rolling && !rolled && !winner) {
      setTimeout(() => {
        dispatch({ type: 'SET_ROLLING' });
        setTimeout(() => dispatch({ type: 'ROLL' }), 600);
      }, 800);
    }
    if (isBot && rolled && dice !== null && !winner) {
      setTimeout(() => {
        const idx = smartBotMove(activeColor, pieces, dice, activePlayers);
        if (idx >= 0) dispatch({ type: 'MOVE', color: activeColor, idx, dice });
        else dispatch({ type: 'SKIP_TURN' });
      }, 800);
    }
  }, [isBot, rolling, rolled, winner, dice, activeColor, pieces, activePlayers]);

  const rollDice = () => {
    if (rolling || rolled || winner || isBot) return;
    dispatch({ type: 'SET_ROLLING' });
    setTimeout(() => dispatch({ type: 'ROLL' }), 600);
  };

  const movePiece = (idx) => {
    if (!rolled || isBot || !validMoves.includes(idx)) return;
    dispatch({ type: 'MOVE', color: activeColor, idx, dice });
  };

  return (
    <div className="flex h-full w-full bg-black text-white font-sans overflow-hidden">
      {/* Simulation Field */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="relative aspect-square w-full max-w-[700px] bg-[#121212] border-4 border-white/5 shadow-2xl rounded-sm overflow-hidden grid grid-cols-[repeat(15,1fr)] grid-rows-[repeat(15,1fr)]">
          {Array.from({ length: 225 }).map((_, i) => {
            const r = Math.floor(i / 15);
            const c = i % 15;
            const type = getCellType(r, c);
            const isBase = type.includes('base');
            const isHome = type.includes('home');
            const color = type.split('-')[0];
            const homeIdx = isHome ? (color === 'red' ? c : color === 'green' ? r : color === 'yellow' ? 14 - c : 14 - r) : 0;
            
            return (
              <div 
                key={i} 
                className={`relative border border-[#1A1A1A] flex items-center justify-center transition-all duration-500`}
                style={{
                  backgroundColor: isBase ? `${MINIMAL_HEX[color]}10` : isHome ? `${MINIMAL_HEX[color]}40` : 'transparent',
                }}
              >
                {isHome && homeIdx > 0 && homeIdx < 6 && (
                  <span className="text-[10px] font-black opacity-20 select-none">{homeIdx}</span>
                )}
                {type === 'star' && <div className="w-1.5 h-1.5 bg-white/20 rotate-45" />}
              </div>
            );
          })}

          {/* Home Bases (Overlays) */}
          <div className="absolute top-0 left-0 w-[40%] h-[40%] bg-[#FF1744]/05 flex items-center justify-center p-6">
             <div className="w-full h-full border-2 border-[#FF1744]/20 rounded-xl grid grid-cols-2 grid-rows-2 p-4 gap-4">
                {[0,1,2,3].map(i => <div key={i} className="rounded-full border border-[#FF1744]/10 bg-black/40" />)}
             </div>
          </div>
          <div className="absolute top-0 right-0 w-[40%] h-[40%] bg-[#00E676]/05 flex items-center justify-center p-6">
             <div className="w-full h-full border-2 border-[#00E676]/20 rounded-xl grid grid-cols-2 grid-rows-2 p-4 gap-4">
                {[0,1,2,3].map(i => <div key={i} className="rounded-full border border-[#00E676]/10 bg-black/40" />)}
             </div>
          </div>
          <div className="absolute bottom-0 left-0 w-[40%] h-[40%] bg-[#2979FF]/05 flex items-center justify-center p-6">
             <div className="w-full h-full border-2 border-[#2979FF]/20 rounded-xl grid grid-cols-2 grid-rows-2 p-4 gap-4">
                {[0,1,2,3].map(i => <div key={i} className="rounded-full border border-[#2979FF]/10 bg-black/40" />)}
             </div>
          </div>
          <div className="absolute bottom-0 right-0 w-[40%] h-[40%] bg-[#FFEA00]/05 flex items-center justify-center p-6">
             <div className="w-full h-full border-2 border-[#FFEA00]/20 rounded-xl grid grid-cols-2 grid-rows-2 p-4 gap-4">
                {[0,1,2,3].map(i => <div key={i} className="rounded-full border border-[#FFEA00]/10 bg-black/40" />)}
             </div>
          </div>

          {/* Center Hub */}
          <div className="absolute inset-[40%] border-4 border-white/10 bg-black rotate-45 shadow-2xl flex items-center justify-center">
            <Trophy size={40} className="text-white/20 -rotate-45" />
          </div>

          {/* Pieces */}
          <div className="absolute inset-0 z-50 pointer-events-none">
            {activePlayers.map(color => (
              pieces[color].map((step, pIdx) => {
                if (step === 56) return null;
                const pos = getPiecePos(color, step, pIdx);
                const canMove = !isBot && !rolling && rolled && color === activeColor && validMoves.includes(pIdx);
                
                return (
                  <motion.div 
                    key={`${color}-${pIdx}`}
                    initial={false}
                    animate={{ left: pos.left, top: pos.top }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    style={{ position: 'absolute', width: '6.66%', height: '6.66%', transform: 'translate(-50%, -50%)' }}
                    className="flex items-center justify-center"
                  >
                    <motion.button 
                      whileHover={canMove ? { scale: 1.2 } : {}}
                      onClick={() => canMove && movePiece(pIdx)}
                      className={`w-[70%] h-[70%] rounded-full border-2 pointer-events-auto shadow-xl flex items-center justify-center transition-all ${canMove ? 'cursor-pointer animate-pulse' : 'cursor-default'}`}
                      style={{ 
                        backgroundColor: MINIMAL_HEX[color],
                        borderColor: 'white',
                        boxShadow: `0 0 15px ${MINIMAL_GLOW[color]}`
                      }}
                    >
                      {activeColor === color && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                    </motion.button>
                  </motion.div>
                );
              })
            ))}
          </div>
        </div>
      </div>

      {/* Control Sidebar (Right) */}
      <div className="w-[400px] flex flex-col gap-6 p-8 border-l border-white/5 bg-white/[0.01]">
        <GlassPanel className="p-6">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                <Gamepad2 size={20} className="text-white/40" />
              </div>
              <h2 className="text-lg font-black tracking-tight italic uppercase">Ludo <span className="text-[#2979FF]">Nexus</span></h2>
            </div>
            <button onClick={onExit} className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all">
              <RotateCcw size={16} className="text-white/40" />
            </button>
          </div>

          <div className="space-y-4">
            {activePlayers.map(c => (
              <div key={c} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: MINIMAL_HEX[c] }} />
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/40">{c} Team</span>
                </div>
                <div className="flex gap-1">
                  {[0,1,2,3].map(i => (
                    <div 
                      key={i} 
                      className="w-4 h-1 rounded-full bg-white/5"
                    >
                      <motion.div 
                        animate={{ width: pieces[c].filter(p => p === 56).length > i ? '100%' : '0%' }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: MINIMAL_HEX[c] }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel className="p-8 flex-1 flex flex-col items-center justify-center gap-8 text-center cursor-pointer group" onClick={rollDice}>
           <div className="space-y-2">
             <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20">Active Commander</p>
             <h3 className="text-3xl font-black italic tracking-tighter uppercase" style={{ color: MINIMAL_HEX[activeColor] }}>{activeColor} Team</h3>
           </div>

           <motion.div 
             animate={rolling ? { rotate: 360, scale: [1, 1.2, 1] } : {}}
             transition={rolling ? { repeat: Infinity, duration: 0.5 } : {}}
             className="w-32 h-32 rounded-[2.5rem] bg-white/5 border border-white/10 flex items-center justify-center shadow-2xl transition-all"
             style={{ borderColor: rolled ? MINIMAL_HEX[activeColor] : 'rgba(255,255,255,0.1)' }}
           >
              <DiceIcon val={dice} color={rolled ? MINIMAL_HEX[activeColor] : 'white'} size={64} />
           </motion.div>

           <div className="px-8 py-4 rounded-2xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-[0.3em] text-white/40 group-hover:text-white transition-all">
              {rolling ? 'Processing...' : rolled ? 'Move Piece' : 'Commit Roll'}
           </div>
        </GlassPanel>

        <div className="flex flex-col gap-2">
          <p className="text-[8px] font-black uppercase tracking-[0.5em] text-white/20 mb-2 ml-1">Process Output</p>
          <div className="space-y-1 font-mono text-[9px] text-white/30 h-20 overflow-hidden">
            {state.logs.map((l, i) => (
              <div key={i} className="flex gap-2">
                <span>{'>'}</span>
                <span>{l.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function initState(activePlayers, bots) {
  return {
    activePlayers, bots, turn: 0, dice: null, rolling: false, rolled: false,
    pieces: JSON.parse(JSON.stringify(INIT_PIECES)),
    winner: null, finishOrder: [], killed: null,
    logs: [{ text: `INIT_SIMULATION: ${activePlayers[0].toUpperCase()}_PRIORITY`, type:'info' }]
  };
}
