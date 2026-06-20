import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Settings, Volume2, VolumeX, Trophy, Zap } from 'lucide-react';

/* ═══ GAME CONSTANTS ═══ */
const GRAVITY = 0.65;
const JUMP_VEL = -13;
const DUCK_GRAVITY = 1.2;
const GROUND_Y = 0;
const DINO_W = 44, DINO_H = 48;
const DINO_DUCK_H = 28;
const INIT_SPEED = 6;
const MAX_SPEED = 18;
const SPEED_INC = 0.002;
const DAY_NIGHT_INTERVAL = 500; // switch every N points
const SHAKE_INTENSITY = 8;
const MAX_PARTICLES = 40;

/* ═══ AUDIO (Web Audio API — no external files) ═══ */
const audioCtx = typeof AudioContext !== 'undefined' ? new AudioContext() : null;

function playBeep(freq, dur, vol = 0.15, type = 'square') {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = vol;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.stop(audioCtx.currentTime + dur);
  } catch { /* ignore audio errors */ }
}

const sfx = {
  jump: () => playBeep(600, 0.1, 0.12, 'sine'),
  score: () => { playBeep(880, 0.08, 0.1, 'sine'); setTimeout(() => playBeep(1100, 0.08, 0.1, 'sine'), 80); },
  crash: () => { playBeep(150, 0.3, 0.2, 'sawtooth'); playBeep(80, 0.4, 0.15, 'square'); },
  milestone: () => { playBeep(523, 0.1, 0.1, 'sine'); setTimeout(() => playBeep(659, 0.1, 0.1, 'sine'), 100); setTimeout(() => playBeep(784, 0.15, 0.12, 'sine'), 200); },
  powerup: () => { playBeep(440, 0.1, 0.1, 'sine'); setTimeout(() => playBeep(880, 0.2, 0.1, 'sine'), 50); }
};

/* ═══ OBSTACLE TYPES ═══ */
const CACTUS_TEMPLATES = [
  { w: 20, h: 40, type: 'cactus' },
  { w: 28, h: 55, type: 'cactus' },
  { w: 16, h: 35, type: 'cactus' },
  { w: 50, h: 40, type: 'double-cactus' },
];
const BIRD_TEMPLATE = { w: 40, h: 28, type: 'bird' };

/* ═══ COMPONENT ═══ */
const DinoGame = () => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const rafRef = useRef(null);
  const stateRef = useRef(null); // mutable game state for RAF

  const [phase, setPhase] = useState('menu'); // menu | playing | over
  const [displayScore, setDisplayScore] = useState(0);
  const [highScore, setHighScore] = useState(() => parseInt(localStorage.getItem('f15_dino_hs') || '0'));
  const [isNight, setIsNight] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  /* ── Init mutable state ── */
  const initGameState = useCallback(() => ({
    dino: { x: 60, y: GROUND_Y, vy: 0, w: DINO_W, h: DINO_H, ducking: false, jumping: false },
    obstacles: [],
    clouds: [],
    ground: { x: 0 },
    stars: Array.from({ length: 15 }, () => ({ x: Math.random() * 1200, y: Math.random() * 120, r: Math.random() * 1.5 + 0.5, twinkle: Math.random() })),
    backgroundLayers: [
      { x: 0, speed: 0.2, type: 'mountains', color: '#1e293b' },
      { x: 0, speed: 0.5, type: 'city', color: '#334155' }
    ],
    particles: [],
    shake: 0,
    speed: INIT_SPEED,
    score: 0,
    lastObstacle: 0,
    frameCount: 0,
    isNight: false,
    runFrame: 0,
    trail: [],
  }), []);

  /* ── Drawing Helpers ── */
  const drawDino = useCallback((ctx, dino, frame, night) => {
    const { x, h } = dino;
    const footY = ctx.canvas.height - 40;
    const dy = footY - Math.abs(dino.y) - h;
    const bodyColor = night ? '#60a5fa' : '#3b82f6';
    const glowColor = night ? 'rgba(96,165,250,0.3)' : 'rgba(59,130,246,0.25)';

    ctx.save();

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(x + 22, footY + 2, 18, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glow
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 15;

    if (dino.ducking) {
      // Ducking body (wider, shorter)
      ctx.fillStyle = bodyColor;
      roundRect(ctx, x - 5, dy + h - DINO_DUCK_H, 54, DINO_DUCK_H, 6);
      ctx.fill();
      // Eye
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + 40, dy + h - DINO_DUCK_H + 6, 5, 4);
      // Legs
      ctx.fillStyle = bodyColor;
      const legOff = frame % 2 === 0 ? 0 : 4;
      ctx.fillRect(x + 5, dy + h - 2, 8, 6 - legOff);
      ctx.fillRect(x + 25, dy + h - 2, 8, 2 + legOff);
    } else {
      // Head
      ctx.fillStyle = bodyColor;
      roundRect(ctx, x + 8, dy, 32, 18, 4);
      ctx.fill();
      // Eye
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + 32, dy + 5, 5, 5);
      ctx.shadowBlur = 0;
      // Pupil
      ctx.fillStyle = '#000';
      ctx.fillRect(x + 34, dy + 6, 2, 3);
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 10;
      // Body
      ctx.fillStyle = bodyColor;
      roundRect(ctx, x + 4, dy + 16, 36, 22, 5);
      ctx.fill();
      // Tail
      ctx.fillRect(x - 2, dy + 18, 10, 8);
      // Arms
      ctx.fillRect(x + 30, dy + 22, 10, 5);
      // Legs
      ctx.shadowBlur = 0;
      ctx.fillStyle = bodyColor;
      if (dino.jumping) {
        ctx.fillRect(x + 8, dy + 36, 8, 10);
        ctx.fillRect(x + 24, dy + 36, 8, 10);
      } else {
        const legOff = frame % 2 === 0 ? 0 : 5;
        ctx.fillRect(x + 8, dy + 36, 8, 12 - legOff);
        ctx.fillRect(x + 24, dy + 36, 8, 7 + legOff);
      }
    }
    ctx.restore();
  }, []);

  const drawBackground = useCallback((ctx, layer, W, H, night) => {
    ctx.save();
    ctx.fillStyle = night ? layer.color : '#1e1b4b';
    ctx.globalAlpha = night ? 0.2 : 0.1;
    
    layer.x -= layer.speed;
    if (layer.x < -W) layer.x = 0;

    for (let i = 0; i < 2; i++) {
      const offsetX = layer.x + i * W;
      if (layer.type === 'mountains') {
        ctx.beginPath();
        ctx.moveTo(offsetX, H - 40);
        ctx.lineTo(offsetX + W * 0.2, H - 120);
        ctx.lineTo(offsetX + W * 0.4, H - 40);
        ctx.lineTo(offsetX + W * 0.6, H - 150);
        ctx.lineTo(offsetX + W * 0.8, H - 40);
        ctx.lineTo(offsetX + W, H - 100);
        ctx.lineTo(offsetX + W, H - 40);
        ctx.fill();
      } else if (layer.type === 'city') {
        for (let j = 0; j < W; j += 40) {
          const bh = 30 + Math.abs(Math.sin(j) * 60);
          ctx.fillRect(offsetX + j, H - 40 - bh, 30, bh);
        }
      }
    }
    ctx.restore();
  }, []);

  const drawParticles = useCallback((ctx, particles) => {
    particles.forEach((p, index) => {
      p.x -= p.vx;
      p.y += p.vy;
      p.life -= 0.02;
      if (p.life <= 0) {
        particles.splice(index, 1);
        return;
      }
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }, []);

  const drawTrail = useCallback((ctx, trail, night) => {
    ctx.save();
    trail.forEach((t, i) => {
      const alpha = (i / trail.length) * 0.2;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = night ? '#60a5fa' : '#3b82f6';
      const footY = ctx.canvas.height - 40;
      const ty = footY - Math.abs(t.y) - t.h;
      roundRect(ctx, t.x, ty, t.w, t.h, 5);
      ctx.fill();
    });
    ctx.restore();
  }, []);

  const drawCactus = useCallback((ctx, obs, night) => {
    const footY = ctx.canvas.height - 40;
    const x = obs.x, h = obs.h, w = obs.w;
    const color = night ? '#f87171' : '#ef4444';
    const glow = night ? 'rgba(248,113,113,0.4)' : 'rgba(239,68,68,0.3)';
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
    ctx.fillStyle = color;

    if (obs.type === 'double-cactus') {
      roundRect(ctx, x, footY - h, 16, h, 3); ctx.fill();
      roundRect(ctx, x + 28, footY - h - 8, 16, h + 8, 3); ctx.fill();
      ctx.fillRect(x + 12, footY - h + 10, 20, 6);
    } else {
      roundRect(ctx, x, footY - h, w, h, 4); ctx.fill();
      // arms
      ctx.fillRect(x - 6, footY - h + 12, 8, 5);
      ctx.fillRect(x + w - 2, footY - h + 8, 8, 5);
    }
    // Neon tip
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 0.6 + Math.sin(Date.now() / 200) * 0.3;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#fff';
    ctx.beginPath();
    ctx.arc(x + w / 2, footY - h - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  }, []);

  const drawBird = useCallback((ctx, obs, frame, night) => {
    const footY = ctx.canvas.height - 40;
    const x = obs.x;
    const birdY = footY - obs.flyH;
    const color = night ? '#fbbf24' : '#f59e0b';
    const wingUp = frame % 2 === 0;
    ctx.save();
    ctx.shadowColor = 'rgba(245,158,11,0.4)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = color;
    // body
    roundRect(ctx, x, birdY, 30, 14, 5);
    ctx.fill();
    // beak
    ctx.beginPath();
    ctx.moveTo(x + 30, birdY + 4);
    ctx.lineTo(x + 38, birdY + 7);
    ctx.lineTo(x + 30, birdY + 10);
    ctx.fill();
    // wing
    ctx.beginPath();
    if (wingUp) {
      ctx.moveTo(x + 8, birdY);
      ctx.lineTo(x + 18, birdY - 14);
      ctx.lineTo(x + 22, birdY);
    } else {
      ctx.moveTo(x + 8, birdY + 14);
      ctx.lineTo(x + 18, birdY + 26);
      ctx.lineTo(x + 22, birdY + 14);
    }
    ctx.fill();
    // eye
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(x + 25, birdY + 6, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, []);

  /* ── Main Game Loop ── */
  const gameLoop = useCallback(function loop() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const gs = stateRef.current;
    if (!gs) return;

    const W = canvas.width, H = canvas.height;
    const footY = H - 40;

    // Apply Shake
    if (gs.shake > 0) {
      const sx = (Math.random() - 0.5) * gs.shake;
      const sy = (Math.random() - 0.5) * gs.shake;
      ctx.setTransform(1, 0, 0, 1, sx, sy);
      gs.shake *= 0.9;
      if (gs.shake < 0.1) gs.shake = 0;
    } else {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    // Clear
    const nightMode = gs.isNight;
    ctx.fillStyle = nightMode ? '#0a0a14' : '#0f172a';
    ctx.fillRect(0, 0, W, H);

    // Stars (night)
    if (nightMode) {
      gs.stars.forEach(s => {
        const alpha = 0.3 + Math.sin(gs.frameCount * 0.02 + s.twinkle * 10) * 0.3;
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Parallax BG
    gs.backgroundLayers.forEach(l => drawBackground(ctx, l, W, H, nightMode));

    // Clouds
    gs.clouds.forEach(cloud => {
      ctx.fillStyle = nightMode ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.ellipse(cloud.x, cloud.y, 40 * cloud.s, 12 * cloud.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cloud.x + 25 * cloud.s, cloud.y - 5 * cloud.s, 25 * cloud.s, 10 * cloud.s, 0, 0, Math.PI * 2);
      ctx.fill();
      cloud.x -= gs.speed * 0.15;
      if (cloud.x < -80) { cloud.x = W + 80; cloud.y = 30 + Math.random() * 80; }
    });

    // Particles
    drawParticles(ctx, gs.particles);

    // Ground line + pattern
    gs.ground.x -= gs.speed;
    if (gs.ground.x < -20) gs.ground.x = 0;
    ctx.strokeStyle = nightMode ? 'rgba(139,92,246,0.4)' : 'rgba(59,130,246,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, footY);
    ctx.lineTo(W, footY);
    ctx.stroke();
    // ground dashes
    ctx.strokeStyle = nightMode ? 'rgba(139,92,246,0.15)' : 'rgba(59,130,246,0.1)';
    ctx.lineWidth = 1;
    for (let gx = gs.ground.x; gx < W; gx += 20) {
      const dashW = 5 + Math.random() * 8;
      ctx.beginPath();
      ctx.moveTo(gx, footY + 6 + Math.random() * 8);
      ctx.lineTo(gx + dashW, footY + 6 + Math.random() * 8);
      ctx.stroke();
    }

    // ── UPDATE DINO ──
    const dino = gs.dino;
    if (dino.ducking) {
      dino.vy += DUCK_GRAVITY;
    } else {
      dino.vy += GRAVITY;
    }
    dino.y += dino.vy;
    if (dino.y >= GROUND_Y) {
      dino.y = GROUND_Y;
      dino.vy = 0;
      dino.jumping = false;
      // Dust particles while running
      if (gs.frameCount % 5 === 0 && gs.particles.length < MAX_PARTICLES) {
        gs.particles.push({
          x: dino.x + 10,
          y: footY - 2,
          vx: gs.speed * 0.5,
          vy: -Math.random() * 2,
          life: 0.6 + Math.random() * 0.4,
          r: 1 + Math.random() * 2,
          color: nightMode ? '#60a5fa33' : '#3b82f633'
        });
      }
    }

    // Run frame
    gs.frameCount++;
    if (gs.frameCount % 6 === 0) gs.runFrame = (gs.runFrame + 1) % 2;

    // ── UPDATE OBSTACLES ──
    gs.lastObstacle -= gs.speed;
    if (gs.lastObstacle <= 0) {
      const minGap = Math.max(200, 400 - gs.speed * 10);
      gs.lastObstacle = minGap + Math.random() * 250;
      // Decide type
      const canBird = gs.score > 150;
      const isBird = canBird && Math.random() < 0.3;
      if (isBird) {
        const flyHeights = [40, 70, 100];
        gs.obstacles.push({ ...BIRD_TEMPLATE, x: W + 20, flyH: flyHeights[Math.floor(Math.random() * flyHeights.length)], id: Date.now() });
      } else {
        const tmpl = CACTUS_TEMPLATES[Math.floor(Math.random() * CACTUS_TEMPLATES.length)];
        gs.obstacles.push({ ...tmpl, x: W + 20, id: Date.now() });
      }
    }

    gs.obstacles.forEach(obs => { obs.x -= gs.speed; });
    gs.obstacles = gs.obstacles.filter(o => o.x > -60);

    // ── DRAW OBSTACLES ──
    gs.obstacles.forEach(obs => {
      if (obs.type === 'bird') drawBird(ctx, obs, gs.runFrame, nightMode);
      else drawCactus(ctx, obs, nightMode);
    });

    // ── DRAW DINO ──
    // Add to trail
    if (gs.frameCount % 2 === 0) {
      gs.trail.push({ x: dino.x, y: dino.y, w: dino.w, h: dino.ducking ? DINO_DUCK_H : dino.h });
      if (gs.trail.length > 8) gs.trail.shift();
    }
    drawTrail(ctx, gs.trail, dino, footY, nightMode);
    drawDino(ctx, dino, gs.runFrame, nightMode);

    // ── COLLISION ──
    const dinoTop = footY - Math.abs(dino.y) - (dino.ducking ? DINO_DUCK_H : dino.h);
    const dinoBottom = footY - Math.abs(dino.y);
    const dinoLeft = dino.x + 6; // shrunk hitbox
    const dinoRight = dino.x + dino.w - 6;

    for (const obs of gs.obstacles) {
      let oLeft, oRight, oTop, oBottom;
      if (obs.type === 'bird') {
        oLeft = obs.x + 4;
        oRight = obs.x + 30;
        oTop = footY - obs.flyH;
        oBottom = footY - obs.flyH + 14;
      } else {
        oLeft = obs.x + 3;
        oRight = obs.x + obs.w - 3;
        oTop = footY - obs.h;
        oBottom = footY;
      }
      if (dinoRight > oLeft && dinoLeft < oRight && dinoBottom > oTop && dinoTop < oBottom) {
        // Collision!
        if (soundOn) sfx.crash();
        gs.shake = SHAKE_INTENSITY * 2;
        cancelAnimationFrame(rafRef.current);
        const finalScore = Math.floor(gs.score);
        setDisplayScore(finalScore);
        if (finalScore > highScore) {
          setHighScore(finalScore);
          localStorage.setItem('f15_dino_hs', finalScore.toString());
        }
        setPhase('over');
        return;
      }
    }

    // ── SCORE ──
    gs.score += 0.15 * (gs.speed / INIT_SPEED);
    const sc = Math.floor(gs.score);
    setDisplayScore(sc);
    if (sc > 0 && sc % 100 === 0 && Math.floor(gs.score - 0.15 * (gs.speed / INIT_SPEED)) % 100 !== 0) {
      if (soundOn) sfx.milestone();
    }

    // Speed up
    gs.speed = Math.min(MAX_SPEED, gs.speed + SPEED_INC);

    // Day/Night toggle
    const shouldBeNight = Math.floor(sc / DAY_NIGHT_INTERVAL) % 2 === 1;
    if (shouldBeNight !== gs.isNight) {
      gs.isNight = shouldBeNight;
      setIsNight(shouldBeNight);
    }

    rafRef.current = requestAnimationFrame(loop);
  }, [drawDino, drawCactus, drawBird, drawBackground, drawParticles, drawTrail, highScore, soundOn]);

  /* ── Start / Restart ── */
  const startGame = useCallback(() => {
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = containerRef.current.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    const gs = initGameState();
    // Seed clouds
    for (let i = 0; i < 4; i++) {
      gs.clouds.push({ x: Math.random() * canvas.width, y: 30 + Math.random() * 80, s: 0.5 + Math.random() * 0.8 });
    }
    stateRef.current = gs;
    setDisplayScore(0);
    setIsNight(false);
    setPhase('playing');
    setShowSettings(false);
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(gameLoop);
  }, [initGameState, gameLoop]);

  /* ── Input ── */
  const handleJump = useCallback(() => {
    const gs = stateRef.current;
    if (!gs) return;
    if (!gs.dino.jumping) {
      gs.dino.vy = JUMP_VEL;
      gs.dino.jumping = true;
      gs.dino.ducking = false;
      // Jump particles
      for (let i = 0; i < 5; i++) {
        gs.particles.push({
          x: gs.dino.x + 20,
          y: canvasRef.current.height - 40,
          vx: (Math.random() - 0.5) * 4,
          vy: Math.random() * 2,
          life: 0.8,
          r: 2,
          color: gs.isNight ? '#60a5fa' : '#3b82f6'
        });
      }
      if (soundOn) sfx.jump();
    }
  }, [soundOn]);

  const handleDuckStart = useCallback(() => {
    const gs = stateRef.current;
    if (!gs) return;
    gs.dino.ducking = true;
    gs.dino.h = DINO_DUCK_H;
    if (gs.dino.jumping) gs.dino.vy = Math.max(gs.dino.vy, 6); // fast drop
  }, []);

  const handleDuckEnd = useCallback(() => {
    const gs = stateRef.current;
    if (!gs) return;
    gs.dino.ducking = false;
    gs.dino.h = DINO_H;
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (phase === 'playing') handleJump();
        else startGame();
      }
      if (e.code === 'ArrowDown' && phase === 'playing') {
        e.preventDefault();
        handleDuckStart();
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'ArrowDown') handleDuckEnd();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      cancelAnimationFrame(rafRef.current);
    };
  }, [phase, handleJump, handleDuckStart, handleDuckEnd, startGame]);

  // Resize canvas
  useEffect(() => {
    const onResize = () => {
      if (phase === 'playing' && containerRef.current && canvasRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        canvasRef.current.width = rect.width;
        canvasRef.current.height = rect.height;
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [phase]);

  /* ─── RENDER ─── */
  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none" onClick={() => { if (phase === 'playing') handleJump(); }} style={{ background: isNight ? '#0a0a14' : '#0f172a', fontFamily: "'Inter', sans-serif", cursor: phase === 'playing' ? 'pointer' : 'default' }}>

      {/* ── CANVAS ── */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" />

      {/* ── HUD ── */}
      {phase !== 'menu' && (
        <div className="absolute top-0 inset-x-0 z-20 flex items-start justify-between p-6 pointer-events-none">
          <div>
            <div className="text-[9px] font-black uppercase tracking-[0.4em] text-blue-400/60 mb-1">Score</div>
            <div className="text-4xl font-black text-white tracking-tight tabular-nums drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">{displayScore.toString().padStart(5, '0')}</div>
          </div>
          <div className="text-right flex flex-col items-end gap-3">
            <div>
              <div className="text-[9px] font-black uppercase tracking-[0.4em] text-purple-400/60 mb-1">Best</div>
              <div className="text-xl font-bold text-white/50 tracking-tight tabular-nums">{highScore.toString().padStart(5, '0')}</div>
            </div>
            <button onClick={(e) => { e.stopPropagation(); setSoundOn(!soundOn); }} className="pointer-events-auto p-2 rounded-xl bg-white/5 border border-white/10 text-white/40 hover:text-white hover:bg-white/10 transition-all">
              {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
          </div>
        </div>
      )}

      {/* Day/Night indicator */}
      {phase === 'playing' && (
        <div className="absolute bottom-6 left-6 z-20 text-[9px] font-black uppercase tracking-[0.4em] text-white/20 pointer-events-none flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isNight ? 'bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.6)]' : 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]'} transition-colors`} />
          {isNight ? 'Night Mode' : 'Day Mode'}
        </div>
      )}

      {/* Speed indicator */}
      {phase === 'playing' && (
        <div className="absolute bottom-6 right-6 z-20 text-[9px] font-black uppercase tracking-[0.4em] text-white/20 pointer-events-none flex items-center gap-2">
          <Zap size={10} className="text-yellow-500" />
          {stateRef.current ? `Speed ${stateRef.current.speed.toFixed(1)}` : ''}
        </div>
      )}

      {/* ── MENU SCREEN ── */}
      <AnimatePresence>
        {phase === 'menu' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} className="absolute inset-0 z-30 flex flex-col items-center justify-center" style={{ background: 'linear-gradient(135deg, #0c0c14, #141422, #0a0a12)' }}>
            {/* BG blobs */}
            <motion.div animate={{ scale: [1,1.2,1], rotate: [0,60,0] }} transition={{ duration: 25, repeat: Infinity }} className="absolute -top-[20%] -left-[15%] w-[50vw] h-[50vw] rounded-full opacity-[0.07] pointer-events-none" style={{ background: 'radial-gradient(circle, #3b82f6, transparent 70%)' }} />
            <motion.div animate={{ scale: [1,1.3,1], rotate: [0,-40,0] }} transition={{ duration: 30, repeat: Infinity }} className="absolute -bottom-[20%] -right-[15%] w-[40vw] h-[40vw] rounded-full opacity-[0.06] pointer-events-none" style={{ background: 'radial-gradient(circle, #a855f7, transparent 70%)' }} />

            {/* Logo */}
            <motion.div initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', damping: 15 }} className="flex flex-col items-center mb-14">
              <div className="relative mb-6">
                <div className="absolute -inset-5 bg-gradient-to-tr from-blue-500 via-purple-500 to-pink-500 rounded-[2rem] blur-xl opacity-40 animate-pulse" />
                <div className="w-20 h-20 rounded-[1.8rem] flex items-center justify-center relative" style={{ background: 'rgba(20,20,35,0.8)', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <span className="text-4xl">🦕</span>
                </div>
              </div>
              <h1 className="text-6xl font-black italic tracking-tighter">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">NEON</span>
                <span className="text-white ml-3">RUN</span>
              </h1>
              <div className="flex items-center gap-3 mt-3 text-white/30 text-[10px] font-bold tracking-[0.5em] uppercase">
                <Zap size={12} className="text-purple-400" />
                <span>Infinite Runner Engine</span>
                <Zap size={12} className="text-purple-400" />
              </div>
            </motion.div>

            {/* High Score */}
            {highScore > 0 && (
              <div className="flex items-center gap-3 mb-10 px-6 py-3 rounded-2xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <Trophy size={16} className="text-yellow-500" />
                <span className="text-sm font-bold text-white/60">Best: <span className="text-yellow-400 font-black">{highScore}</span></span>
              </div>
            )}

            {/* Controls Info */}
            <div className="flex gap-4 mb-10 text-[10px] font-bold text-white/30 uppercase tracking-widest">
              <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">Space / Click = Jump</span>
              <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">↓ Arrow = Duck</span>
            </div>

            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={startGame} className="px-16 py-5 rounded-2xl bg-gradient-to-r from-blue-500 to-purple-600 text-white font-black text-sm uppercase tracking-[0.4em] shadow-[0_15px_40px_rgba(99,102,241,0.3)] flex items-center gap-3 transition-all">
              Start Run <ChevronR />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── GAME OVER OVERLAY ── */}
      <AnimatePresence>
        {phase === 'over' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(12px)' }}>
            <motion.div initial={{ scale: 0.8, y: 40 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', damping: 15 }} className="flex flex-col items-center text-center p-12 rounded-[3rem] max-w-md w-full mx-6" style={{ background: 'rgba(18,18,30,0.9)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 40px 80px rgba(0,0,0,0.6)' }}>

              <motion.h2 animate={{ x: [-1, 1, -1] }} transition={{ repeat: 5, duration: 0.08 }} className="text-5xl font-black italic uppercase tracking-tighter text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.4)] mb-2">
                CRASHED
              </motion.h2>
              <p className="text-xs text-white/30 font-bold uppercase tracking-[0.3em] mb-8">Connection severed at {displayScore}</p>

              <div className="flex gap-8 mb-10">
                <div className="text-center">
                  <div className="text-[9px] font-black uppercase tracking-[0.3em] text-white/25 mb-1">Score</div>
                  <div className="text-3xl font-black text-white tabular-nums">{displayScore}</div>
                </div>
                <div className="w-[1px] bg-white/10" />
                <div className="text-center">
                  <div className="text-[9px] font-black uppercase tracking-[0.3em] text-yellow-500/60 mb-1">Best</div>
                  <div className="text-3xl font-black text-yellow-400 tabular-nums">{highScore}</div>
                </div>
              </div>

              {displayScore >= highScore && displayScore > 0 && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex items-center gap-2 px-5 py-2 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-black uppercase tracking-widest mb-6">
                  <Trophy size={14} /> New Record!
                </motion.div>
              )}

              <div className="flex gap-4">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={startGame} className="px-10 py-4 rounded-2xl bg-gradient-to-r from-blue-500 to-purple-600 text-white font-black uppercase tracking-widest text-xs shadow-[0_10px_30px_rgba(99,102,241,0.3)] flex items-center gap-2">
                  <RotateCcw size={16} strokeWidth={3} /> Retry
                </motion.button>
                <button onClick={(e) => { e.stopPropagation(); setShowSettings(s => !s); }} className="px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white/50 hover:text-white hover:bg-white/10 transition-all">
                  <Settings size={18} />
                </button>
              </div>

              {/* Settings panel */}
              <AnimatePresence>
                {showSettings && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="w-full overflow-hidden">
                    <div className="mt-6 p-5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white/50">Sound Effects</span>
                        <button onClick={(e) => { e.stopPropagation(); setSoundOn(!soundOn); }} className={`w-12 h-7 rounded-full transition-all relative ${soundOn ? 'bg-blue-500' : 'bg-white/10'}`}>
                          <div className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${soundOn ? 'left-6' : 'left-1'}`} />
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white/50">High Score</span>
                        <button onClick={(e) => { e.stopPropagation(); setHighScore(0); localStorage.removeItem('f15_dino_hs'); }} className="text-[10px] font-bold text-red-400 hover:text-red-300 uppercase tracking-widest">Reset</button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-6 text-[9px] text-white/20 tracking-[0.4em] uppercase font-bold">Press Space to retry</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* ── CRT OVERLAY ── */}
      <div className="absolute inset-0 pointer-events-none z-50 opacity-[0.05]" style={{ background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))', backgroundSize: '100% 4px, 3px 100%' }} />
      <div className="absolute inset-0 pointer-events-none z-50 shadow-[inset_0_0_100px_rgba(0,0,0,0.5)]" />
    </div>
  );
};

/* ─── Utility ─── */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

const ChevronR = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export default DinoGame;
