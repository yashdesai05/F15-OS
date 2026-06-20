import React, { useState, useEffect, useMemo, useReducer, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Trophy, Crown, Zap, Monitor, Users, ChevronRight, Cpu, Gamepad2 } from 'lucide-react';
import {
  COLORS, HEX, GLOW, LIGHT, HOME_SLOTS, STAR_CELLS,
  getPiecePos, getCellType, smartBotMove,
  INIT_PIECES, gameReducer
} from './ludoEngine';

/* ─── Dice SVG ─── */
const DiceDots = ({ val, size = 80, color = '#fff' }) => {
  const D = { 1:[[50,50]], 2:[[28,28],[72,72]], 3:[[28,28],[50,50],[72,72]], 4:[[28,28],[72,28],[28,72],[72,72]], 5:[[28,28],[72,28],[50,50],[28,72],[72,72]], 6:[[28,28],[72,28],[28,50],[72,50],[28,72],[72,72]] };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <rect x="3" y="3" width="94" height="94" rx="16" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
      {(D[val]||[]).map(([x,y],i)=><circle key={i} cx={x} cy={y} r="9" fill={color}/>)}
    </svg>
  );
};

/* ─── Glass Panel ─── */
const Glass = ({ children, className = '', style = {}, ...rest }) => (
  <div className={`rounded-[2rem] ${className}`} style={{ background:'rgba(18,18,30,0.65)', border:'1px solid rgba(255,255,255,0.06)', backdropFilter:'blur(20px)', ...style }} {...rest}>
    {children}
  </div>
);

/* ═══ SETUP MENU ═══ */
const SetupMenu = ({ onStart }) => {
  const [gameMode, setGameMode] = useState('bot'); // 'bot' | 'local'
  const [playerCount, setPlayerCount] = useState(4);

  const handleStart = () => {
    const activePlayers = COLORS.slice(0, playerCount);
    const bots = gameMode === 'bot' ? activePlayers.slice(1) : [];
    onStart({ activePlayers, bots });
  };

  return (
    <div className="flex h-full w-full items-center justify-center relative overflow-hidden" style={{ background:'linear-gradient(135deg,#0c0c14,#141422,#0a0a12)', fontFamily:"'Inter',sans-serif" }}>
      {/* BG blobs */}
      <motion.div animate={{ scale:[1,1.2,1], rotate:[0,90,0] }} transition={{ duration:30, repeat:Infinity }} className="absolute -top-[30%] -left-[20%] w-[60vw] h-[60vw] rounded-full opacity-[0.06] pointer-events-none" style={{ background:'radial-gradient(circle,#3388FF,transparent 70%)' }}/>
      <motion.div animate={{ scale:[1,1.3,1], rotate:[0,-60,0] }} transition={{ duration:35, repeat:Infinity }} className="absolute -bottom-[30%] -right-[20%] w-[50vw] h-[50vw] rounded-full opacity-[0.05] pointer-events-none" style={{ background:'radial-gradient(circle,#FF3355,transparent 70%)' }}/>
      <div className="absolute inset-0 opacity-[0.1] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay"/>

      <motion.div initial={{ y:40, opacity:0 }} animate={{ y:0, opacity:1 }} transition={{ type:'spring', damping:20 }} className="relative z-10 flex flex-col items-center w-full max-w-xl px-8">

        {/* Logo */}
        <div className="flex flex-col items-center mb-14">
          <div className="relative mb-6">
            <div className="absolute -inset-6 bg-gradient-to-tr from-blue-500 via-pink-500 to-yellow-400 rounded-[2.5rem] blur-xl opacity-30 animate-pulse"/>
            <div className="w-24 h-24 rounded-[2rem] flex items-center justify-center relative" style={{ background:'rgba(20,20,35,0.8)', border:'1px solid rgba(255,255,255,0.1)' }}>
              <Gamepad2 size={48} className="text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.6)]"/>
            </div>
          </div>
          <h1 className="text-6xl font-black italic tracking-tighter text-white">LUDO <span className="text-blue-400">NEXUS</span></h1>
          <div className="flex items-center gap-3 mt-3 text-white/30 text-[10px] font-bold tracking-[0.5em] uppercase">
            <Zap size={12} className="text-blue-400"/><span>Pro Max Engine</span><Zap size={12} className="text-blue-400"/>
          </div>
        </div>

        {/* Mode Selection */}
        <Glass className="w-full p-6 mb-5">
          <p className="text-[9px] font-black uppercase tracking-[0.4em] text-white/25 mb-4">Game Mode</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id:'bot', icon:<Cpu size={22}/>, label:'Vs Computer', sub:'Smart AI Opponents' },
              { id:'local', icon:<Users size={22}/>, label:'Local Multi', sub:'Pass & Play' }
            ].map(m => (
              <button key={m.id} onClick={()=>setGameMode(m.id)} className={`p-5 rounded-2xl border-2 flex flex-col items-center gap-3 transition-all duration-300 ${gameMode===m.id ? 'border-blue-500/60 bg-blue-500/10 text-white shadow-[0_0_30px_rgba(51,136,255,0.15)]' : 'border-white/5 bg-white/[0.02] text-white/40 hover:text-white hover:bg-white/[0.04]'}`}>
                {m.icon}
                <span className="text-xs font-black uppercase tracking-wider">{m.label}</span>
                <span className="text-[8px] font-bold text-white/25 tracking-widest uppercase">{m.sub}</span>
              </button>
            ))}
          </div>
        </Glass>

        {/* Player Count */}
        <Glass className="w-full p-6 mb-8">
          <p className="text-[9px] font-black uppercase tracking-[0.4em] text-white/25 mb-4">Player Count</p>
          <div className="flex gap-3">
            {[2,3,4].map(n=>(
              <button key={n} onClick={()=>setPlayerCount(n)} className={`flex-1 py-4 rounded-2xl font-black text-lg transition-all duration-300 ${playerCount===n ? 'bg-white text-black shadow-[0_10px_30px_rgba(255,255,255,0.15)] scale-105' : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white'}`}>
                {n}P
              </button>
            ))}
          </div>
          <div className="flex gap-2 mt-4 justify-center">
            {COLORS.map((c,i)=>(
              <div key={c} className={`w-8 h-8 rounded-full border-2 transition-all duration-300 flex items-center justify-center ${i < playerCount ? 'opacity-100 scale-100' : 'opacity-20 scale-75'}`} style={{ background: i < playerCount ? HEX[c] : 'transparent', borderColor: HEX[c] }}>
                {gameMode === 'bot' && i > 0 && i < playerCount && <Cpu size={12} className="text-black/60"/>}
              </div>
            ))}
          </div>
        </Glass>

        {/* Start Button */}
        <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }} onClick={handleStart} className="w-full py-6 rounded-2xl bg-gradient-to-r from-blue-500 to-purple-600 text-white font-black text-sm uppercase tracking-[0.4em] flex items-center justify-center gap-3 shadow-[0_15px_40px_rgba(59,130,246,0.3)] transition-all">
          Launch Game <ChevronRight size={20} strokeWidth={3}/>
        </motion.button>
      </motion.div>
    </div>
  );
};

/* ═══ MAIN LUDO GAME ═══ */
function initState(activePlayers, bots) {
  return {
    activePlayers, bots, turn: 0, dice: null, rolling: false, rolled: false,
    pieces: JSON.parse(JSON.stringify(INIT_PIECES)),
    winner: null, finishOrder: [], killed: null,
    logs: [{ text: `${activePlayers[0].toUpperCase()} starts!`, type:'info' }]
  };
}

export default function Ludo() {
  const [setup, setSetup] = useState(null); // null = show menu

  if (!setup) return <SetupMenu onStart={({ activePlayers, bots }) => setSetup({ activePlayers, bots })} />;
  return <LudoBoard activePlayers={setup.activePlayers} bots={setup.bots} onExit={() => setSetup(null)} />;
}

function LudoBoard({ activePlayers, bots, onExit }) {
  const [state, dispatch] = useReducer(gameReducer, initState(activePlayers, bots));
  const { turn, dice, rolling, rolled, pieces, winner, finishOrder, killed, logs } = state;

  const activeColor = activePlayers[turn];
  const isBot = bots.includes(activeColor);
  const hex = HEX[activeColor];
  const glow = GLOW[activeColor];

  const addLog = useCallback((text, type='info') => dispatch({ type:'LOG', entry:{ text, type } }), []);

  const validMoves = useMemo(() => {
    if (!rolled || dice === null) return [];
    const res = [];
    pieces[activeColor].forEach((p, i) => {
      if (p === 56) return;
      if (p === -1 && dice === 6) res.push(i);
      else if (p >= 0 && p + dice <= 56) res.push(i);
    });
    return res;
  }, [rolled, dice, pieces, activeColor]);

  // Auto-skip when no valid moves
  useEffect(() => {
    if (rolled && dice !== null && validMoves.length === 0 && !winner) {
      addLog(`${activeColor.toUpperCase()} — no moves`, 'warn');
      const t = setTimeout(() => dispatch({ type:'SKIP_TURN' }), 1000);
      return () => clearTimeout(t);
    }
  }, [rolled, dice, validMoves, activeColor, winner, addLog]);

  // Clear kill flash
  useEffect(() => {
    if (killed) { const t = setTimeout(() => dispatch({ type:'CLEAR_KILL' }), 1200); return () => clearTimeout(t); }
  }, [killed]);

  // Bot AI auto-play
  useEffect(() => {
    if (!isBot || winner) return;
    if (!rolled && !rolling) {
      const t = setTimeout(() => {
        dispatch({ type:'SET_ROLLING' });
        setTimeout(() => {
          dispatch({ type:'ROLL' });
          addLog(`${activeColor.toUpperCase()} rolled`, 'roll');
        }, 600);
      }, 700);
      return () => clearTimeout(t);
    }
    if (rolled && dice !== null && validMoves.length > 0) {
      const t = setTimeout(() => {
        const idx = smartBotMove(activeColor, pieces, dice, activePlayers);
        if (idx >= 0) dispatch({ type:'MOVE', color: activeColor, idx, dice });
      }, 800);
      return () => clearTimeout(t);
    }
  }, [isBot, rolled, rolling, dice, validMoves, activeColor, pieces, activePlayers, winner, addLog]);

  const rollDice = () => {
    if (rolling || rolled || winner || isBot) return;
    dispatch({ type:'SET_ROLLING' });
    setTimeout(() => {
      dispatch({ type:'ROLL' });
      addLog(`${activeColor.toUpperCase()} rolled`, 'roll');
    }, 650);
  };

  const movePiece = (idx) => {
    if (!validMoves.includes(idx) || isBot) return;
    dispatch({ type:'MOVE', color: activeColor, idx, dice });
  };

  const resetGame = () => onExit();

  return (
    <div className="flex h-full w-full overflow-hidden relative select-none" style={{ background:'linear-gradient(135deg,#0c0c14,#141420,#0a0a12)', fontFamily:"'Inter',sans-serif" }}>
      {/* BG mesh */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div animate={{ scale:[1,1.15,1], rotate:[0,50,0] }} transition={{ duration:25, repeat:Infinity, ease:'linear' }} className="absolute -top-[30%] -left-[20%] w-[60vw] h-[60vw] rounded-full opacity-[0.06]" style={{ background:`radial-gradient(circle,${hex},transparent 70%)` }}/>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.1] mix-blend-overlay"/>
      </div>

      {/* ── BOARD ── */}
      <div className="flex-1 flex items-center justify-center p-5 relative z-10">
        <div className="relative aspect-square w-full max-w-[740px] rounded-[3rem] overflow-hidden border-[5px] shadow-[0_30px_80px_rgba(0,0,0,0.7)]" style={{ borderColor:'rgba(255,255,255,0.07)', background:'rgba(18,18,30,0.85)', backdropFilter:'blur(30px)' }}>
          {/* 15×15 grid */}
          <div className="absolute inset-3 grid grid-cols-[repeat(15,1fr)] grid-rows-[repeat(15,1fr)] gap-[2px] rounded-[2rem] overflow-hidden">
            {Array.from({ length:225 }).map((_,i)=>{
              const r=Math.floor(i/15), c=i%15, type=getCellType(r,c);
              if(type==='center') return <div key={i}/>;
              let bg='rgba(28,28,46,0.6)', border='1px solid rgba(255,255,255,0.03)', radius='8px';
              if(type==='red-base'){bg=`${HEX.red}18`;border=`1px solid ${HEX.red}22`;radius='12px';}
              else if(type==='green-base'){bg=`${HEX.green}18`;border=`1px solid ${HEX.green}22`;radius='12px';}
              else if(type==='yellow-base'){bg=`${HEX.yellow}18`;border=`1px solid ${HEX.yellow}22`;radius='12px';}
              else if(type==='blue-base'){bg=`${HEX.blue}18`;border=`1px solid ${HEX.blue}22`;radius='12px';}
              else if(type==='red-home'){bg=`${HEX.red}88`;border='none';}
              else if(type==='green-home'){bg=`${HEX.green}88`;border='none';}
              else if(type==='yellow-home'){bg=`${HEX.yellow}88`;border='none';}
              else if(type==='blue-home'){bg=`${HEX.blue}88`;border='none';}
              else if(type.includes('entry')){const ec=type.split('-')[0];bg=HEX[ec];border='none';radius='10px';}
              else if(type==='star'){bg='rgba(255,255,255,0.07)';border='1px solid rgba(255,255,255,0.1)';radius='10px';}
              return <div key={i} style={{background:bg,border,borderRadius:radius}} className="relative flex items-center justify-center">{type==='star'&&<span className="text-white/20 text-[9px] font-black">★</span>}</div>;
            })}
          </div>

          {/* Base panels */}
          {COLORS.map(color=>{
            if(!activePlayers.includes(color)) return null;
            const pos={red:'top-3 left-3',green:'top-3 right-3',blue:'bottom-3 left-3',yellow:'bottom-3 right-3'}[color];
            const isActive=activeColor===color;
            return(
              <div key={color} className={`absolute ${pos} z-10`} style={{width:'38.5%',height:'38.5%'}}>
                <motion.div animate={isActive?{boxShadow:[`0 0 30px ${GLOW[color]}`,`0 0 70px ${GLOW[color]}`,`0 0 30px ${GLOW[color]}`]}:{}} transition={isActive?{duration:2,repeat:Infinity}:{}} className="w-full h-full rounded-[2rem] flex items-center justify-center p-[14%]" style={{background:`linear-gradient(135deg,${HEX[color]}20,${HEX[color]}08)`,border:`2px solid ${HEX[color]}${isActive?'50':'20'}`,backdropFilter:'blur(10px)',transition:'border-color 0.5s'}}>
                  <div className="w-full h-full rounded-[1.4rem] grid grid-cols-2 gap-2.5 p-3" style={{background:'rgba(12,12,22,0.7)',border:'1px solid rgba(255,255,255,0.05)'}}>
                    {HOME_SLOTS[color].map((_,si)=><div key={si} className="rounded-full" style={{background:`${HEX[color]}12`,border:`2px dashed ${HEX[color]}20`,boxShadow:'inset 0 3px 10px rgba(0,0,0,0.5)'}}/>)}
                  </div>
                </motion.div>
              </div>
            );
          })}

          {/* Center hub */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20" style={{width:'19%',height:'19%'}}>
            <div className="w-full h-full rotate-45 rounded-2xl overflow-hidden relative" style={{border:'3px solid rgba(255,255,255,0.08)',boxShadow:'0 8px 30px rgba(0,0,0,0.8)'}}>
              <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">{COLORS.map(c=><div key={c} style={{background:HEX[c]}} className="opacity-80"/>)}</div>
              <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center -rotate-45"><Trophy size={34} className="text-white/50 drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]"/></div>
            </div>
          </div>

          {/* ── PIECES ── */}
          <div className="absolute inset-3 z-50 pointer-events-none">
            {activePlayers.map(color=>
              pieces[color].map((step,pIdx)=>{
                if(step===56) return null;
                const pos=getPiecePos(color,step,pIdx);
                const canMove=activeColor===color&&validMoves.includes(pIdx)&&!isBot;
                return(
                  <motion.div key={`${color}-${pIdx}`} animate={{top:pos.top,left:pos.left}} transition={{type:'spring',stiffness:300,damping:22,mass:0.7}} onClick={canMove?()=>movePiece(pIdx):undefined} className="absolute pointer-events-auto" style={{width:'5.5%',height:'5.5%',transform:'translate(-50%,-50%)',zIndex:canMove?120:60,cursor:canMove?'pointer':'default'}}>
                    <motion.div animate={canMove?{scale:[1,1.15,1],y:[0,-5,0]}:{scale:1,y:0}} transition={canMove?{duration:0.7,repeat:Infinity,ease:'easeInOut'}:{}} className="w-full h-full rounded-full relative" style={{background:`radial-gradient(ellipse at 35% 30%,${LIGHT[color]},${HEX[color]} 50%,${HEX[color]}80)`,boxShadow:canMove?`0 0 22px ${GLOW[color]},0 6px 18px rgba(0,0,0,0.7),inset 0 -3px 6px rgba(0,0,0,0.4),inset 0 3px 5px rgba(255,255,255,0.4)`:`0 5px 14px rgba(0,0,0,0.6),inset 0 -3px 5px rgba(0,0,0,0.3),inset 0 3px 4px rgba(255,255,255,0.3)`}}>
                      <div className="absolute top-[12%] left-[18%] w-[35%] h-[25%] bg-white/40 rounded-full blur-[2px] -rotate-[30deg]"/>
                      {canMove&&<motion.div animate={{scale:[1,1.8,1],opacity:[0.5,0,0.5]}} transition={{duration:1,repeat:Infinity}} className="absolute -inset-2 rounded-full" style={{border:`2px solid ${LIGHT[color]}`}}/>}
                    </motion.div>
                  </motion.div>
                );
              })
            )}
          </div>

          {/* Kill Flash */}
          <AnimatePresence>{killed&&<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="absolute inset-0 z-[200] flex items-center justify-center pointer-events-none"><motion.div initial={{scale:0}} animate={{scale:[0,1.4,1]}} className="text-5xl font-black italic text-white drop-shadow-[0_0_30px_rgba(255,255,255,0.5)]">ELIMINATED!</motion.div></motion.div>}</AnimatePresence>
        </div>
      </div>

      {/* ── SIDEBAR ── */}
      <div className="w-[370px] flex flex-col gap-4 p-5 z-20 overflow-y-auto" style={{scrollbarWidth:'none'}}>
        {/* Title */}
        <Glass className="p-5 text-center relative overflow-hidden">
          <motion.div animate={{opacity:[0.3,0.5,0.3]}} transition={{duration:3,repeat:Infinity}} className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl pointer-events-none" style={{background:hex}}/>
          <h1 className="text-3xl font-black italic tracking-tighter text-white relative z-10">LUDO <span style={{color:hex}}>NEXUS</span></h1>
          <div className="flex items-center justify-center gap-2 mt-1 relative z-10"><Zap size={10} style={{color:hex}}/><span className="text-[8px] font-bold tracking-[0.4em] text-white/25 uppercase">Pro Max</span><Zap size={10} style={{color:hex}}/></div>
        </Glass>

        {/* Active Turn */}
        <Glass className="p-5 flex items-center gap-4">
          <motion.div animate={{boxShadow:[`0 0 12px ${glow}`,`0 0 30px ${glow}`,`0 0 12px ${glow}`]}} transition={{duration:1.5,repeat:Infinity}} className="w-12 h-12 rounded-xl flex items-center justify-center" style={{background:`${hex}20`,border:`2px solid ${hex}40`}}>
            {isBot?<Cpu size={24} style={{color:hex}}/>:<Crown size={24} style={{color:hex}}/>}
          </motion.div>
          <div>
            <p className="text-[8px] font-bold uppercase tracking-[0.3em] text-white/25">{isBot?'AI Commander':'Your Turn'}</p>
            <p className="text-lg font-black uppercase italic" style={{color:hex}}>{activeColor} Team</p>
          </div>
        </Glass>

        {/* Dice */}
        <Glass className="p-6 flex flex-col items-center justify-center relative overflow-hidden group" style={{minHeight:'180px',cursor:(!rolling&&!rolled&&!winner&&!isBot)?'pointer':'default'}} onClick={(!rolling&&!rolled&&!winner&&!isBot)?rollDice:undefined}>
          <motion.div animate={{opacity:[0.15,0.4,0.15]}} transition={{duration:2,repeat:Infinity}} className="absolute inset-0 pointer-events-none" style={{background:`radial-gradient(circle at center,${glow},transparent 60%)`}}/>
          {rolling?(
            <motion.div animate={{rotateX:[0,360,720],rotateY:[0,180,360],scale:[1,0.7,1]}} transition={{duration:0.6}}>
              <DiceDots val={Math.ceil(Math.random()*6)} size={85} color="rgba(255,255,255,0.25)"/>
            </motion.div>
          ):dice?(
            <motion.div initial={{scale:0,rotateZ:-90}} animate={{scale:1,rotateZ:0}} transition={{type:'spring',damping:12,stiffness:200}}>
              <DiceDots val={dice} size={85} color={hex}/>
            </motion.div>
          ):(
            <div className="flex flex-col items-center gap-3 text-white/25">
              <DiceDots val={5} size={65} color="rgba(255,255,255,0.08)"/>
              <span className="text-[10px] font-black uppercase tracking-[0.5em]">{isBot?'AI Thinking...':'Click to Roll'}</span>
            </div>
          )}
          {rolled&&validMoves.length>0&&!isBot&&<motion.div initial={{y:8,opacity:0}} animate={{y:0,opacity:1}} className="absolute bottom-3 px-5 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest z-20" style={{background:hex,color:'#000'}}>Select Piece</motion.div>}
        </Glass>

        {/* Scoreboard */}
        <Glass className="p-5 space-y-2.5">
          <p className="text-[8px] font-black uppercase tracking-[0.3em] text-white/20 mb-2">Scoreboard</p>
          {activePlayers.map(c=>{
            const done=pieces[c].filter(p=>p===56).length;
            return(
              <div key={c} className="flex items-center gap-3">
                <div className="w-2.5 h-2.5 rounded-full" style={{background:HEX[c],boxShadow:`0 0 6px ${GLOW[c]}`}}/>
                <span className="text-[10px] font-bold uppercase tracking-wider w-12" style={{color:HEX[c]}}>{c}</span>
                <div className="flex-1 flex gap-1">{[0,1,2,3].map(j=><div key={j} className="flex-1 h-2.5 rounded-full overflow-hidden" style={{background:'rgba(255,255,255,0.04)'}}><motion.div animate={{width:j<done?'100%':'0%'}} className="h-full rounded-full" style={{background:`linear-gradient(90deg,${HEX[c]},${LIGHT[c]})`,boxShadow:j<done?`0 0 8px ${GLOW[c]}`:'none'}}/></div>)}</div>
                <span className="text-[9px] font-black text-white/30 w-7 text-right">{done}/4</span>
                {bots.includes(c)&&<Cpu size={10} className="text-white/20"/>}
              </div>
            );
          })}
        </Glass>

        {/* Log */}
        <Glass className="flex-1 p-4 flex flex-col overflow-hidden" style={{minHeight:'100px',background:'rgba(10,10,18,0.8)'}}>
          <p className="text-[8px] font-black uppercase tracking-[0.3em] text-white/15 mb-2 pb-1.5" style={{borderBottom:'1px solid rgba(255,255,255,0.04)'}}>Log</p>
          <div className="flex-1 overflow-y-auto space-y-0.5" style={{scrollbarWidth:'none'}}>
            {logs.map((l,i)=><motion.div key={i+l.text} initial={{opacity:0,x:-6}} animate={{opacity:1,x:0}} className={`text-[9px] font-mono tracking-wide ${i===0?'text-white font-bold':'text-white/35'} ${l.type==='kill'?'!text-red-400':l.type==='crit'?'!text-yellow-400':''}`}>{'>'} {l.text}</motion.div>)}
          </div>
        </Glass>

        {/* Back */}
        <button onClick={onExit} className="mt-auto py-3 rounded-2xl bg-white/5 text-white/40 border border-white/5 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 hover:text-white transition-all flex items-center justify-center gap-2"><RotateCcw size={14}/> Back to Menu</button>
      </div>

      {/* ── WINNER ── */}
      <AnimatePresence>
        {winner&&(
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="absolute inset-0 z-[10000] flex items-center justify-center" style={{background:'rgba(0,0,0,0.75)',backdropFilter:'blur(20px)'}}>
            <motion.div initial={{scale:0.7,y:60}} animate={{scale:1,y:0}} transition={{type:'spring',damping:15}} className="flex flex-col items-center text-center p-12 rounded-[3.5rem] max-w-lg w-full" style={{background:'rgba(18,18,30,0.9)',border:'1px solid rgba(255,255,255,0.1)',boxShadow:`0 40px 80px rgba(0,0,0,0.6),0 0 60px ${GLOW[winner]}`}}>
              <motion.div animate={{rotate:[0,8,-8,0],scale:[1,1.1,1]}} transition={{duration:2,repeat:Infinity}}><Trophy size={90} style={{color:HEX[winner],filter:`drop-shadow(0 0 25px ${GLOW[winner]})`}}/></motion.div>
              <h2 className="text-5xl font-black italic uppercase tracking-tighter mt-6 mb-3"><span style={{color:HEX[winner]}}>{winner}</span> <span className="text-white">Wins!</span></h2>

              {/* Leaderboard */}
              <div className="w-full max-w-xs my-6 space-y-2">
                {finishOrder.map((c,i)=>(
                  <div key={c} className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{background:`${HEX[c]}15`,border:`1px solid ${HEX[c]}30`}}>
                    <span className="text-lg font-black" style={{color:HEX[c]}}>#{i+1}</span>
                    <div className="w-5 h-5 rounded-full" style={{background:HEX[c]}}/>
                    <span className="text-sm font-bold uppercase text-white/80">{c} Team</span>
                    {i===0&&<Crown size={16} className="ml-auto" style={{color:HEX[c]}}/>}
                  </div>
                ))}
              </div>

              <p className="text-xs text-white/35 font-medium mb-8 max-w-xs">Tactical domination achieved. Board conquered with precision.</p>
              <button onClick={resetGame} className="flex items-center gap-3 px-10 py-5 rounded-2xl text-black font-black uppercase tracking-widest text-sm hover:scale-105 active:scale-95 transition-all" style={{background:HEX[winner],boxShadow:`0 10px 25px ${GLOW[winner]}`}}>
                <RotateCcw size={18} strokeWidth={3}/> Play Again
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
