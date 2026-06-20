import React, { useState, useEffect, useReducer, useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { 
  MeshTransmissionMaterial, OrbitControls, 
  PerspectiveCamera, Environment, 
  ContactShadows, Stars, Sparkles
} from '@react-three/drei';
import { EffectComposer, Bloom, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Physics, useBox } from '@react-three/cannon';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Crown, Zap, Cpu, Users, ChevronRight, Gamepad2, Settings, Trophy as TrophyIcon } from 'lucide-react';
// Refined Gemstone Colors
const NEXUS_COLORS = {
  red: '#E0115F',    // Ruby
  green: '#50C878',  // Emerald
  blue: '#0F52BA',   // Sapphire
  yellow: '#FFBF00', // Amber
  cyan: '#00FFFF'    // Accent
};

import {
  COLORS, HEX, GLOW, LIGHT,
  getPiecePos, getCellType, smartBotMove,
  INIT_PIECES, gameReducer
} from './ludoEngine';

/* ─── 3D ASSETS ─── */

// 1. Gemstone Sphere Pawn
const Pawn3D = ({ color, position, isMoving, onClick, canMove, isCapturing }) => {
  const meshRef = useRef();
  const hexColor = NEXUS_COLORS[color];
  const glowColor = LIGHT[color];

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.01;
      if (isMoving) {
        meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 10) * 0.2 + 1.2;
      } else {
        meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, 0.5, 0.1);
      }
      if (canMove) {
        const pulse = Math.sin(state.clock.elapsedTime * 5) * 0.05 + 1.1;
        meshRef.current.scale.set(pulse, pulse, pulse);
      } else {
        meshRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
      }
    }
  });

  return (
    <group position={position} onClick={onClick}>
      {/* Inner Glow */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.2, 32, 32]} />
        <meshBasicMaterial color={glowColor} />
      </mesh>
      
      {/* Glass Body */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.4, 64, 64]} />
        <MeshTransmissionMaterial
          backside
          samples={16}
          thickness={0.8}
          roughness={0.02}
          chromaticAberration={0.1}
          anisotropy={1}
          distortion={0.2}
          distortionScale={0.5}
          temporalDistortion={0.1}
          color={hexColor}
          attenuationDistance={1}
          attenuationColor={hexColor}
          transmission={1}
        />
      </mesh>

      {/* Shadow */}
      <ContactShadows 
        opacity={0.6} 
        scale={2} 
        blur={2} 
        far={1.5} 
        resolution={256} 
        color={hexColor} 
      />

      {/* Capture sparks */}
      {isCapturing && (
        <Sparkles 
          count={50} 
          scale={1.5} 
          size={2} 
          speed={0.4} 
          color={hexColor} 
        />
      )}
    </group>
  );
};

// 2. Frosted Glass Dice
const Dice3D = ({ val, rolling, position }) => {
  const [ref, api] = useBox(() => ({ 
    mass: 1, 
    position, 
    rotation: [Math.random(), Math.random(), Math.random()],
    args: [1, 1, 1] 
  }));

  useEffect(() => {
    if (rolling) {
      api.velocity.set(0, 10, 0);
      api.angularVelocity.set(Math.random() * 20, Math.random() * 20, Math.random() * 20);
    }
  }, [rolling, api]);

  // Dice Pips Mapping
  const pips = React.useMemo(() => {
    const d = { 
      1:[[0,0,0.51]], 
      2:[[-0.25,-0.25,0.51],[0.25,0.25,0.51]], 
      3:[[-0.25,-0.25,0.51],[0,0,0.51],[0.25,0.25,0.51]], 
      4:[[-0.25,-0.25,0.51],[0.25,-0.25,0.51],[-0.25,0.25,0.51],[0.25,0.25,0.51]],
      5:[[-0.25,-0.25,0.51],[0.25,-0.25,0.51],[0,0,0.51],[-0.25,0.25,0.51],[0.25,0.25,0.51]],
      6:[[-0.25,-0.25,0.51],[0.25,-0.25,0.51],[-0.25,0,0.51],[0.25,0,0.51],[-0.25,0.25,0.51],[0.25,0.25,0.51]],
    };
    return d[val] || [];
  }, [val]);

  return (
    <mesh ref={ref} castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <MeshTransmissionMaterial
        samples={10}
        thickness={1}
        roughness={0.2}
        chromaticAberration={0.05}
        transmission={0.9}
        color="#ffffff"
      />
      {pips.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshBasicMaterial color="#00ff00" />
        </mesh>
      ))}
    </mesh>
  );
};

// 3. Victory Vortex
const VictoryVortex = () => {
  const meshRef = useRef();
  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.05;
      meshRef.current.rotation.z += 0.02;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      <mesh ref={meshRef}>
        <torusKnotGeometry args={[0.8, 0.3, 200, 32]} />
        <meshStandardMaterial 
          color="#ffffff" 
          metalness={1} 
          roughness={0} 
          emissive="#ffffff"
          emissiveIntensity={0.5}
        />
      </mesh>
      
      {/* Plasma Swirls */}
      <Sparkles count={50} scale={2} size={4} speed={0.5} color={NEXUS_COLORS.red} />
      <Sparkles count={50} scale={2} size={4} speed={0.5} color={NEXUS_COLORS.green} />
      <Sparkles count={50} scale={2} size={4} speed={0.5} color={NEXUS_COLORS.blue} />
      <Sparkles count={50} scale={2} size={4} speed={0.5} color={NEXUS_COLORS.yellow} />
      
      <pointLight intensity={10} distance={10} color="#ff00ff" />
    </group>
  );
};

// Tile with Breeding Effect
const LudoTile = ({ type, x, y }) => {
  const meshRef = useRef();
  
  let tileColor = '#000000';
  let glowColor = '#ffffff';
  let emissiveIntensity = 0.2;

  const isBase = type.includes('base');
  
  if (type.includes('red')) { tileColor = NEXUS_COLORS.red; glowColor = NEXUS_COLORS.red; }
  else if (type.includes('green')) { tileColor = NEXUS_COLORS.green; glowColor = NEXUS_COLORS.green; }
  else if (type.includes('yellow')) { tileColor = NEXUS_COLORS.yellow; glowColor = NEXUS_COLORS.yellow; }
  else if (type.includes('blue')) { tileColor = NEXUS_COLORS.blue; glowColor = NEXUS_COLORS.blue; }
  else if (type === 'path') { tileColor = '#1a1a1a'; glowColor = '#2a2a2a'; }

  if (isBase) { emissiveIntensity = 0; }

  useFrame((state) => {
    if (meshRef.current && !isBase) {
      const pulse = Math.sin(state.clock.elapsedTime * 2) * 0.05 + 0.15;
      meshRef.current.material.emissiveIntensity = pulse;
    }
  });

  return (
    <mesh ref={meshRef} position={[x, y, 0.01]}>
      <planeGeometry args={[0.95, 0.95]} />
      <meshStandardMaterial 
        color={tileColor} 
        transparent 
        opacity={isBase ? 0.3 : 0.8} 
        emissive={glowColor}
        emissiveIntensity={isBase ? 0 : emissiveIntensity}
      />
    </mesh>
  );
};

const LudoBoard3D = () => {
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      {/* Void Black Field */}
      <mesh receiveShadow>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial 
          color="#000000" 
          roughness={1} 
          metalness={0} 
        />
      </mesh>

      {/* Grid Tiles */}
      {Array.from({ length: 225 }).map((_, i) => {
        const r = Math.floor(i / 15);
        const c = i % 15;
        const type = getCellType(r, c);
        const x = c - 7;
        const y = 7 - r;
        
        return <LudoTile key={i} type={type} x={x} y={y} />;
      })}

      {/* Plasma Energy HUB */}
      <VictoryVortex />
    </group>
  );
};
// End Board Section

/* ─── UI COMPONENTS (Holographic Style) ─── */

const HolographicScoreboard = ({ activePlayers, pieces }) => {
  return (
    <div className="absolute top-8 right-8 w-80 space-y-4 pointer-events-none">
      <div className="p-6 rounded-3xl bg-black/40 backdrop-blur-3xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
        <h3 className="text-[10px] font-black uppercase tracking-[0.5em] text-white/30 mb-6">Nexus Command Center</h3>
        <div className="space-y-4">
          {activePlayers.map(c => (
            <div key={c} className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: NEXUS_COLORS[c] }}>{c} Team</span>
                <span className="text-[10px] font-mono text-white/40">{pieces[c].filter(p => p === 56).length}/4</span>
              </div>
              <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(pieces[c].filter(p => p === 56).length / 4) * 100}%` }}
                  className="h-full" 
                  style={{ background: NEXUS_COLORS[c], boxShadow: `0 0 10px ${NEXUS_COLORS[c]}80` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const DashboardUI = ({ state, rollDice, isBot, activeColor, onExit }) => {
  const { rolling, rolled, winner } = state;
  const hex = HEX[activeColor];

  return (
    <div className="absolute inset-0 z-50 pointer-events-none flex flex-col justify-between p-10">
      {/* Header */}
      <div className="w-full flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 flex items-center justify-center">
            <Gamepad2 className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black italic tracking-tighter text-white">LUDO <span style={{ color: NEXUS_COLORS.cyan }}>NEXUS</span></h1>
            <p className="text-[10px] font-bold text-white/20 tracking-[0.3em] uppercase">Hyperflow Engine</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={onExit} className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/40 hover:text-white transition-all">
            <RotateCcw size={20} />
          </button>
          <button className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/40 hover:text-white transition-all">
            <Settings size={20} />
          </button>
        </div>
      </div>

      {/* Footer Controls */}
      <div className="w-full flex items-end justify-between">
        <div className="flex flex-col gap-4 pointer-events-auto">
          <AnimatePresence>
            {!winner && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="flex items-center gap-6 p-8 rounded-[3rem] bg-black/50 backdrop-blur-3xl border border-white/10 shadow-[0_30px_60px_rgba(0,0,0,0.5)]"
              >
                <div className="flex items-center gap-4 border-r border-white/10 pr-6 mr-6">
                  <div 
                    className="w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500"
                    style={{ background: `${hex}20`, border: `2px solid ${hex}40`, boxShadow: `0 0 30px ${hex}30` }}
                  >
                    {isBot ? <Cpu size={28} style={{ color: hex }} /> : <Crown size={28} style={{ color: hex }} />}
                  </div>
                  <div>
                    <p className="text-[8px] font-black uppercase tracking-[0.4em] text-white/20">{isBot ? 'Synthesized Intelligence' : 'Human Commander'}</p>
                    <p className="text-xl font-black uppercase italic tracking-tight" style={{ color: NEXUS_COLORS[activeColor] }}>{activeColor} Team</p>
                  </div>
                </div>

                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={rollDice}
                  disabled={rolling || rolled || isBot}
                  className="px-10 py-5 rounded-2xl bg-white text-black font-black uppercase tracking-[0.3em] text-xs shadow-[0_15px_30px_rgba(255,255,255,0.2)] disabled:opacity-30 disabled:pointer-events-none transition-all"
                >
                  {rolling ? 'Synthesizing...' : 'Calibrate Dice'}
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Real-time Log */}
        <div className="w-64 p-6 rounded-3xl bg-black/40 backdrop-blur-2xl border border-white/5 pointer-events-auto">
          <p className="text-[8px] font-black uppercase tracking-[0.5em] text-white/20 mb-3 ml-1">System Out</p>
          <div className="space-y-1 h-20 overflow-hidden font-mono text-[9px]">
            {state.logs.map((l, i) => (
              <div key={i} className={`flex gap-2 ${i === 0 ? 'text-white' : 'text-white/25'}`}>
                <span>{'>'}</span> <span>{l.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ═══ MAIN ASSEMBLY ═══ */

const LudoNexusScene = ({ state, rollDice, movePiece, isBot, activeColor, onExit }) => {
  const { pieces, activePlayers, dice, rolling, turn } = state;
  const activeIdx = activePlayers.indexOf(activeColor);

  return (
    <div className="relative w-full h-full bg-[#050508] overflow-hidden">
      <Canvas shadows gl={{ antialias: true }}>
        <PerspectiveCamera makeDefault position={[0, 15, 12]} fov={35} />
        <OrbitControls 
          enablePan={false} 
          minPolarAngle={Math.PI / 6} 
          maxPolarAngle={Math.PI / 2.5}
          minDistance={10}
          maxDistance={25}
        />
        
        <ambientLight intensity={0.2} />
        <spotLight position={[10, 20, 10]} angle={0.2} penumbra={1} intensity={1} castShadow />
        <pointLight position={[-10, 10, -10]} intensity={0.5} color="#3388ff" />
        <pointLight position={[10, 10, 10]} intensity={0.5} color="#ff3355" />
        
        <Environment preset="night" />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        <Sparkles count={100} scale={20} size={1} speed={0.2} color="#ffffff" opacity={0.2} />

        <Suspense fallback={null}>
          <Physics gravity={[0, -20, 0]}>
            <LudoBoard3D pieces={pieces} />

            {activePlayers.map(color => (
              pieces[color].map((step, pIdx) => {
                if (step === 56) return null;
                const pos = getPiecePos(color, step, pIdx);
                const x = (parseFloat(pos.left) / 100) * 15 - 7.5;
                const y = (parseFloat(pos.top) / 100) * 15 - 7.5;
                const canMove = !isBot && !rolling && dice !== null && color === activeColor;
                
                return (
                  <Pawn3D 
                    key={`${color}-${pIdx}`} 
                    color={color} 
                    position={[x, 0.5, -y]} 
                    canMove={canMove}
                    onClick={() => canMove && movePiece(pIdx)}
                    isMoving={rolling && turn === activeIdx}
                    isCapturing={state.killed === color}
                  />
                );
              })
            ))}

            <Dice3D 
              val={dice || 1} 
              rolling={rolling} 
              position={[0, 5, 0]} 
            />
          </Physics>
        </Suspense>

        <EffectComposer disableNormalPass>
          <Bloom luminanceThreshold={1} mipmapBlur intensity={1.5} radius={0.4} />
          <Noise opacity={0.05} />
        </EffectComposer>
      </Canvas>

      {/* Scoreboard */}
      <HolographicScoreboard activePlayers={state.activePlayers} pieces={state.pieces} />

      {/* Main UI Overlay */}
      <DashboardUI 
        state={state} 
        rollDice={rollDice} 
        isBot={isBot} 
        activeColor={activeColor} 
        onExit={onExit}
      />

      {/* Winner Modal */}
      <AnimatePresence>
        {state.winner && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-3xl"
          >
            <motion.div 
              initial={{ scale: 0.8, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              className="flex flex-col items-center gap-6 p-16 rounded-[4rem] bg-black/60 border border-white/10 shadow-[0_0_100px_rgba(255,255,255,0.1)]"
            >
              <TrophyIcon size={120} style={{ color: HEX[state.winner] }} className="drop-shadow-[0_0_50px_rgba(255,255,255,0.3)]" />
              <h2 className="text-6xl font-black italic tracking-tighter text-white">
                <span style={{ color: NEXUS_COLORS[state.winner] }}>{state.winner.toUpperCase()}</span> VICTORIOUS
              </h2>
              <p className="text-white/40 tracking-[0.5em] font-bold text-xs uppercase mb-10">Ascension Complete</p>
              <button onClick={onExit} className="px-12 py-6 rounded-2xl bg-white text-black font-black uppercase tracking-[0.3em] text-sm hover:scale-105 transition-all">
                New Reality
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function LudoNexus() {
  const [setup, setSetup] = useState(null);

  if (!setup) return <SetupMenu onStart={setSetup} />;

  return <LudoNexusBoard activePlayers={setup.activePlayers} bots={setup.bots} onExit={() => setSetup(null)} />;
}

// Reuse SetupMenu from Ludo.jsx (or a stylized version)
const SetupMenu = ({ onStart }) => {
  const [gameMode, setGameMode] = useState('bot');
  const playerCount = 4;

  return (
    <div className="flex h-full w-full items-center justify-center relative overflow-hidden bg-[#050508] p-10">
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-0 -left-1/4 w-[80%] h-full bg-blue-500/20 rounded-full blur-[150px]" />
        <div className="absolute bottom-0 -right-1/4 w-[80%] h-full bg-red-500/20 rounded-full blur-[150px]" />
      </div>

      <motion.div 
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="relative z-10 w-full max-w-2xl flex flex-col items-center gap-16"
      >
        <div className="flex flex-col items-center gap-6">
          <motion.div 
            animate={{ rotateY: [0, 360] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
            className="w-24 h-24 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center"
          >
            <Gamepad2 size={48} className="text-white" />
          </motion.div>
          <div className="text-center">
            <h1 className="text-7xl font-black italic tracking-tighter text-white mb-2">LUDO <span className="text-blue-500">NEXUS</span></h1>
            <div className="flex items-center justify-center gap-4 text-white/20 text-[10px] font-black uppercase tracking-[0.4em]">
              <Zap size={14} className="text-blue-500" /> Professional 3D Engine <Zap size={14} className="text-blue-500" />
            </div>
          </div>
        </div>

        <div className="w-full grid grid-cols-2 gap-6">
          <div className="p-8 rounded-3xl bg-white/5 border border-white/10 hover:border-white/20 transition-all cursor-pointer group" onClick={() => setGameMode('bot')}>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 transition-all ${gameMode === 'bot' ? 'bg-blue-500 text-white' : 'bg-white/5 text-white/30'}`}>
              <Cpu size={24} />
            </div>
            <h3 className="text-lg font-black text-white mb-2">VS MACHINE</h3>
            <p className="text-xs text-white/30 font-medium leading-relaxed">Engage with advanced synthetic neural networks.</p>
          </div>
          <div className="p-8 rounded-3xl bg-white/5 border border-white/10 hover:border-white/20 transition-all cursor-pointer group" onClick={() => setGameMode('local')}>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 transition-all ${gameMode === 'local' ? 'bg-red-500 text-white' : 'bg-white/5 text-white/30'}`}>
              <Users size={24} />
            </div>
            <h3 className="text-lg font-black text-white mb-2">LOCAL NEXUS</h3>
            <p className="text-xs text-white/30 font-medium leading-relaxed">Synchronous multiplayer for up to 4 entities.</p>
          </div>
        </div>

        <button 
          onClick={() => onStart({ 
            activePlayers: COLORS.slice(0, playerCount), 
            bots: gameMode === 'bot' ? COLORS.slice(1, playerCount) : [] 
          })}
          className="w-full py-8 rounded-3xl bg-white text-black font-black uppercase tracking-[0.5em] text-sm shadow-[0_20px_50px_rgba(255,255,255,0.2)] hover:scale-[1.02] transition-all"
        >
          Initialize Simulation
        </button>
      </motion.div>
    </div>
  );
};

function LudoNexusBoard({ activePlayers, bots, onExit }) {
  const [state, dispatch] = useReducer(gameReducer, initState(activePlayers, bots));
  const { turn, dice, rolling, rolled, pieces, winner } = state;

  const activeColor = activePlayers[turn];
  const isBot = bots.includes(activeColor);

  const rollDice = () => {
    if (rolling || rolled || winner || isBot) return;
    dispatch({ type: 'SET_ROLLING' });
    setTimeout(() => {
      dispatch({ type: 'ROLL' });
    }, 1000);
  };

  const movePiece = (idx) => {
    if (isBot || !rolled || dice === null) return;
    dispatch({ type: 'MOVE', color: activeColor, idx, dice });
  };

  // Bot logic
  useEffect(() => {
    if (isBot && !rolling && !rolled && !winner) {
      setTimeout(() => {
        dispatch({ type: 'SET_ROLLING' });
        setTimeout(() => {
          dispatch({ type: 'ROLL' });
        }, 1000);
      }, 1000);
    }

    if (isBot && rolled && dice !== null && !winner) {
      setTimeout(() => {
        const idx = smartBotMove(activeColor, pieces, dice, activePlayers);
        if (idx >= 0) dispatch({ type: 'MOVE', color: activeColor, idx, dice });
        else dispatch({ type: 'SKIP_TURN' });
      }, 1000);
    }
  }, [isBot, rolling, rolled, winner, dice, activeColor, pieces, activePlayers]);

  return (
    <LudoNexusScene 
      state={state} 
      rollDice={rollDice} 
      movePiece={movePiece}
      isBot={isBot} 
      activeColor={activeColor} 
      onExit={onExit}
    />
  );
}

function initState(activePlayers, bots) {
  return {
    activePlayers, bots, turn: 0, dice: null, rolling: false, rolled: false,
    pieces: JSON.parse(JSON.stringify(INIT_PIECES)),
    winner: null, finishOrder: [], killed: null,
    logs: [{ text: `SIMULATION_START: ${activePlayers[0].toUpperCase()}_PRIORITY`, type:'info' }]
  };
}
