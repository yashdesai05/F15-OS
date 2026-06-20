/* ═══════════════════════════════════════════════════════
   F15 LUDO NEXUS — Core Engine & Constants
   ═══════════════════════════════════════════════════════ */

export const COLORS = ['red', 'green', 'yellow', 'blue'];
export const HEX = { red: '#FF3355', green: '#00E87B', yellow: '#FFD600', blue: '#3388FF' };
export const GLOW = { red: 'rgba(255,51,85,0.5)', green: 'rgba(0,232,123,0.5)', yellow: 'rgba(255,214,0,0.5)', blue: 'rgba(51,136,255,0.5)' };
export const LIGHT = { red: '#ff7a95', green: '#66ffb9', yellow: '#ffe566', blue: '#80b8ff' };

/* 52-cell main track coords on 15×15 grid */
export const PATH = [
  {r:6,c:1},{r:6,c:2},{r:6,c:3},{r:6,c:4},{r:6,c:5},
  {r:5,c:6},{r:4,c:6},{r:3,c:6},{r:2,c:6},{r:1,c:6},{r:0,c:6},
  {r:0,c:7},{r:0,c:8},
  {r:1,c:8},{r:2,c:8},{r:3,c:8},{r:4,c:8},{r:5,c:8},
  {r:6,c:9},{r:6,c:10},{r:6,c:11},{r:6,c:12},{r:6,c:13},{r:6,c:14},
  {r:7,c:14},{r:8,c:14},
  {r:8,c:13},{r:8,c:12},{r:8,c:11},{r:8,c:10},{r:8,c:9},
  {r:9,c:8},{r:10,c:8},{r:11,c:8},{r:12,c:8},{r:13,c:8},{r:14,c:8},
  {r:14,c:7},{r:14,c:6},
  {r:13,c:6},{r:12,c:6},{r:11,c:6},{r:10,c:6},{r:9,c:6},
  {r:8,c:5},{r:8,c:4},{r:8,c:3},{r:8,c:2},{r:8,c:1},{r:8,c:0},
  {r:7,c:0},{r:6,c:0}
];

export const HOME_PATHS = {
  red:    [{r:7,c:1},{r:7,c:2},{r:7,c:3},{r:7,c:4},{r:7,c:5},{r:7,c:6}],
  green:  [{r:1,c:7},{r:2,c:7},{r:3,c:7},{r:4,c:7},{r:5,c:7},{r:6,c:7}],
  yellow: [{r:7,c:13},{r:7,c:12},{r:7,c:11},{r:7,c:10},{r:7,c:9},{r:7,c:8}],
  blue:   [{r:13,c:7},{r:12,c:7},{r:11,c:7},{r:10,c:7},{r:9,c:7},{r:8,c:7}]
};

export const OFFSETS = { red: 0, green: 13, yellow: 26, blue: 39 };
export const SAFE_INDICES = [0, 8, 13, 21, 26, 34, 39, 47];

export const HOME_SLOTS = {
  red:    [{r:1.8,c:1.8},{r:1.8,c:4.2},{r:4.2,c:1.8},{r:4.2,c:4.2}],
  green:  [{r:1.8,c:10.8},{r:1.8,c:13.2},{r:4.2,c:10.8},{r:4.2,c:13.2}],
  yellow: [{r:10.8,c:10.8},{r:10.8,c:13.2},{r:13.2,c:10.8},{r:13.2,c:13.2}],
  blue:   [{r:10.8,c:1.8},{r:10.8,c:4.2},{r:13.2,c:1.8},{r:13.2,c:4.2}]
};

export const STAR_CELLS = [{r:2,c:6},{r:6,c:12},{r:12,c:8},{r:8,c:2}];

/* ─── Positional helpers ─── */
export function getPiecePos(color, step, pIdx) {
  if (step === -1) {
    const s = HOME_SLOTS[color][pIdx];
    return { top: `${((s.r+0.5)/15)*100}%`, left: `${((s.c+0.5)/15)*100}%` };
  }
  if (step >= 0 && step <= 50) {
    const g = (OFFSETS[color] + step) % 52;
    const p = PATH[g];
    return { top: `${((p.r+0.5)/15)*100}%`, left: `${((p.c+0.5)/15)*100}%` };
  }
  const hi = step - 51;
  if (hi >= 0 && hi < 6) {
    const h = HOME_PATHS[color][hi];
    return { top: `${((h.r+0.5)/15)*100}%`, left: `${((h.c+0.5)/15)*100}%` };
  }
  return { top: '50%', left: '50%' };
}

export function getCellType(r, c) {
  if (r < 6 && c < 6) return 'red-base';
  if (r < 6 && c > 8) return 'green-base';
  if (r > 8 && c > 8) return 'yellow-base';
  if (r > 8 && c < 6) return 'blue-base';
  if (r === 7 && c >= 1 && c <= 6) return 'red-home';
  if (c === 7 && r >= 1 && r <= 6) return 'green-home';
  if (r === 7 && c >= 8 && c <= 13) return 'yellow-home';
  if (c === 7 && r >= 8 && r <= 13) return 'blue-home';
  if (r >= 6 && r <= 8 && c >= 6 && c <= 8) return 'center';
  if (STAR_CELLS.some(s => s.r === r && s.c === c)) return 'star';
  const entries = [{r:6,c:1,t:'red'},{r:1,c:8,t:'green'},{r:8,c:13,t:'yellow'},{r:13,c:6,t:'blue'}];
  const e = entries.find(x => x.r === r && x.c === c);
  if (e) return `${e.t}-entry`;
  return 'path';
}

/* ─── Smart AI Bot ─── */
export function smartBotMove(color, pieces, dice, activePlayers) {
  const myPieces = pieces[color];
  const candidates = [];

  myPieces.forEach((pos, idx) => {
    if (pos === 56) return;
    if (pos === -1 && dice !== 6) return;
    if (pos === -1 && dice === 6) { candidates.push({ idx, score: 50 }); return; }
    const next = pos + dice;
    if (next > 56) return;
    candidates.push({ idx, score: scoreBotMove(color, pos, next, pieces, activePlayers) });
  });

  if (candidates.length === 0) return -1;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].idx;
}

function scoreBotMove(color, from, to, pieces, activePlayers) {
  let score = 10;
  if (to === 56) return 200;          // reach home = highest priority
  if (to > 50) score += 40;           // entering home corridor
  const globalTo = to <= 50 ? (OFFSETS[color] + to) % 52 : -1;

  // Kill opportunity
  if (globalTo >= 0 && !SAFE_INDICES.includes(globalTo)) {
    for (const c of activePlayers) {
      if (c === color) continue;
      for (const p of pieces[c]) {
        if (p >= 0 && p <= 50 && (OFFSETS[c] + p) % 52 === globalTo) {
          score += 100; // Kill!
        }
      }
    }
  }
  // Moving to safe zone
  if (globalTo >= 0 && SAFE_INDICES.includes(globalTo)) score += 30;
  // Avoid being vulnerable — prefer advancing pieces that are behind
  score += Math.min(from, 30);
  // Prefer moving a piece that's closer to home
  if (to > 40 && to <= 50) score += 20;
  return score;
}

/* ─── Reducer ─── */
export const INIT_PIECES = { red:[-1,-1,-1,-1], green:[-1,-1,-1,-1], yellow:[-1,-1,-1,-1], blue:[-1,-1,-1,-1] };

export function gameReducer(state, action) {
  switch (action.type) {
    case 'ROLL': {
      const val = Math.floor(Math.random() * 6) + 1;
      return { ...state, dice: val, rolled: true, rolling: false };
    }
    case 'SET_ROLLING':
      return { ...state, rolling: true };
    case 'MOVE': {
      const { color, idx, dice: d } = action;
      const np = JSON.parse(JSON.stringify(state.pieces));
      const cur = np[color][idx];
      const next = cur === -1 ? 0 : cur + d;
      np[color][idx] = next;

      let killed = false;
      let killMsg = null;
      if (next >= 0 && next <= 50) {
        const gt = (OFFSETS[color] + next) % 52;
        if (!SAFE_INDICES.includes(gt)) {
          state.activePlayers.forEach(c => {
            if (c === color) return;
            np[c] = np[c].map(p => {
              if (p >= 0 && p <= 50 && (OFFSETS[c] + p) % 52 === gt) {
                killed = true;
                killMsg = `${color.toUpperCase()} killed ${c.toUpperCase()}!`;
                return -1;
              }
              return p;
            });
          });
        }
      }

      const reachedHome = next === 56;
      const extraTurn = d === 6 || killed || reachedHome;

      // Determine next turn
      let nextTurn = state.turn;
      if (!extraTurn) {
        const ap = state.activePlayers;
        const ci = ap.indexOf(color);
        nextTurn = (ci + 1) % ap.length;
      } else {
        nextTurn = state.activePlayers.indexOf(color);
      }

      // Check winner
      let winner = state.winner;
      const finishOrder = [...state.finishOrder];
      state.activePlayers.forEach(c => {
        if (np[c].every(p => p === 56) && !finishOrder.includes(c)) {
          finishOrder.push(c);
          if (!winner) winner = c;
        }
      });

      const logs = [...state.logs];
      if (killMsg) logs.unshift({ text: killMsg, type: 'kill' });
      if (reachedHome) logs.unshift({ text: `${color.toUpperCase()} pawn reached Home!`, type: 'crit' });

      return { ...state, pieces: np, dice: null, rolled: false, turn: nextTurn, winner, finishOrder, killed: killed ? color : null, logs: logs.slice(0, 10) };
    }
    case 'SKIP_TURN': {
      const ap = state.activePlayers;
      const ci = ap.indexOf(state.activePlayers[state.turn]);
      return { ...state, dice: null, rolled: false, turn: (ci + 1) % ap.length };
    }
    case 'LOG':
      return { ...state, logs: [action.entry, ...state.logs].slice(0, 10) };
    case 'CLEAR_KILL':
      return { ...state, killed: null };
    case 'RESET':
      return action.payload;
    default:
      return state;
  }
}
