// Curling Clash — Hammer & House. Drag back and release to throw, Q/E set
// the curl, hold SPACE (or the mouse) to sweep. Four stones each, three ends,
// hammer to the loser of the last end. First to outscore the CPU skip wins.
import { W, H, HACK, HOUSE, STONE_R, HOG_FAR, STONES_PER_END, ENDS, other } from './config.js';
import { makeStone, stepStones, anyMoving, scoreEnd, speedOf } from './physics.js';
import { planShot } from './ai.js';
import { drawSheet, drawTrail, drawStone, drawSweepers, drawAim, drawScoreboard, drawParticles, drawEndOverlay } from './render.js';
import { wakeAudio, clack, release, scoreChime, setSweepHiss } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const st = {
  stones: [], trail: [], parts: [], score: { red: 0, yellow: 0 }, endScores: [],
  end: 1, hammer: 'red', turn: 'yellow', left: { red: STONES_PER_END, yellow: STONES_PER_END },
  phase: 'aim', banner: '', hint: '', aim: { angle: 0, power: 310, spin: 1, dragging: false },
  thrown: null, sweeping: false, cpuPlan: null, timer: 0, frozen: false, shake: 0,
};
let mouse = { x: 900, y: 382, down: false, dragX: 0, dragY: 0 };
let keys = {};
let last = performance.now(), time = 0;

function banner(msg, hint = '') { st.banner = msg; st.hint = hint; }
function newMatch() {
  st.score = { red: 0, yellow: 0 }; st.endScores = []; st.end = 1; st.hammer = 'red';
  startEnd();
}
function startEnd() {
  st.stones = []; st.trail = []; st.parts = [];
  st.left = { red: STONES_PER_END, yellow: STONES_PER_END };
  st.turn = other(st.hammer);           // hammer throws last
  nextTurn();
}
function nextTurn() {
  st.thrown = null; st.sweeping = false; setSweepHiss(false);
  if (st.left.red === 0 && st.left.yellow === 0) return finishEnd();
  st.phase = st.turn === 'red' ? 'aim' : 'cpuWait';
  st.timer = 0.85;
  const lastStone = st.left[st.turn] === 1 && st.left[other(st.turn)] === 0;
  if (st.turn === 'red')
    banner(lastStone ? '🔨 YOUR HAMMER — LAST STONE!' : 'YOUR STONE — DRAG BACK & RELEASE',
           'Drag back & release to throw · Q/E curl · then hold SPACE to sweep');
  else banner(lastStone ? '🔨 CPU HAMMER — LAST STONE…' : 'CPU SKIP IS READING THE HOUSE…', '');
  st.aim.dragging = false;
}
function throwStone(team, angle, power, spin, sweepPlan = false) {
  const s = makeStone(team, HACK.x, HACK.y);
  s.vx = Math.cos(angle) * power; s.vy = Math.sin(angle) * power;
  s.spin = spin; s.moving = true;
  st.stones.push(s); st.thrown = s; st.left[team]--;
  st.phase = 'slide'; st.cpuSweep = sweepPlan;
  release();
  banner(power > 400 ? '💥 TAKEOUT WEIGHT!' : power < 255 ? '🛡️ GUARD WEIGHT…' : '🥌 DRAW WEIGHT — CURLING IN…',
         team === 'red' ? 'Hold SPACE / mouse to SWEEP — farther & straighter!' : '');
}
function settleShot() {
  const s = st.thrown;
  // Hog-line rule: a stone that never crossed the far hog line (and touched
  // nothing) is removed; so is one that slid through the house and out.
  if (s && !s.out && s.x - STONE_R < HOG_FAR && !s.touched) {
    s.out = true; banner('🚫 HOGGED! TOO LIGHT — STONE REMOVED', '');
  }
  for (const x of st.stones) if (!x.out && x.x > HOUSE.x + 190) x.out = true;
  const r = scoreEnd(st.stones);
  st.counting = r.counting;
  if (r.team) banner(`${r.team === 'red' ? '🔴 YOU' : '🟡 CPU'} LIE ${r.points} — CLOSEST TO THE BUTTON`, st.hint);
  st.turn = other(st.turn);
  if (st.left[st.turn] === 0) st.turn = other(st.turn);
  st.phase = 'pause'; st.timer = 1.05;
}
function finishEnd() {
  const r = scoreEnd(st.stones);
  if (r.team) {
    st.score[r.team] += r.points;
    st.endScores.push(`${r.team === 'red' ? 'RED' : 'YELLOW'} +${r.points}`);
    banner(`END ${st.end}: ${r.team === 'red' ? '🔴 YOU SCORE' : '🟡 CPU SCORES'} ${r.points}!`, '');
    scoreChime(r.team === 'red');
    st.hammer = other(r.team);          // loser of the end takes the hammer
  } else {
    st.endScores.push('BLANK');
    banner(`END ${st.end}: BLANK — HAMMER STAYS`, '');
  }
  st.counting = r.counting;
  st.phase = 'endPause'; st.timer = 2.4;
}
function spray(x, y, n, spread = 90) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.29, v = 30 + Math.random() * spread;
    st.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 26, r: 1.6 + Math.random() * 2.6, life: 1 });
  }
}

function update(dt) {
  time += dt;
  for (const t of st.trail) t.life -= dt * 0.055;
  st.trail = st.trail.filter((t) => t.life > 0);
  for (const p of st.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt * 1.5; }
  st.parts = st.parts.filter((p) => p.life > 0);
  st.shake = Math.max(0, st.shake - dt * 26);
  if (st.frozen) return;

  if (st.phase === 'cpuWait') {
    st.timer -= dt;
    if (st.timer <= 0) {
      const lastStone = st.left.yellow === 1 && st.left.red === 0;
      const plan = planShot(st.stones, 'yellow', st.left.yellow, lastStone);
      banner(`CPU CALLS: ${plan.kind}!`, '');
      throwStone('yellow', plan.angle, plan.power, plan.spin, plan.sweep);
    }
  } else if (st.phase === 'slide') {
    const wantSweep = st.thrown.team === 'red'
      ? (keys[' '] || mouse.down)
      : (st.cpuSweep && speedOf(st.thrown) > 120 && st.thrown.x < HOUSE.x - 60);
    st.sweeping = !!wantSweep && speedOf(st.thrown) > 26;
    setSweepHiss(st.sweeping && st.thrown.team === 'red');
    if (st.sweeping) {
      const s = st.thrown, sp = speedOf(s);
      st.trail.push({ x: s.x + s.vx / sp * 42, y: s.y + s.vy / sp * 42,
                      a: Math.atan2(s.vy, s.vx), life: 1 });
      if (Math.random() < 0.7) spray(s.x + s.vx / sp * 44, s.y + s.vy / sp * 44, 2, 55);
    }
    const events = stepStones(st.stones, dt, st.sweeping, st.thrown, []);
    for (const e of events) {
      if (e.type === 'clack') {
        clack(e.power); spray(e.x, e.y, 6 + e.power * 16 | 0, 130);
        st.shake = Math.max(st.shake, e.power * 5);
        if (st.thrown) st.thrown.touched = true;
        if (e.power > 0.55) banner('💥 BIG TAKEOUT!', st.hint);
      } else if (e.type === 'boards') spray(e.stone.x, e.stone.y, 10, 90);
    }
    if (!anyMoving(st.stones)) { setSweepHiss(false); settleShot(); }
  } else if (st.phase === 'pause' || st.phase === 'endPause') {
    st.timer -= dt;
    if (st.timer <= 0) {
      if (st.phase === 'pause') nextTurn();
      else if (st.end >= ENDS) { st.phase = 'over'; banner('', ''); }
      else { st.end++; startEnd(); }
    }
  }
}

function draw() {
  g.save();
  if (st.shake > 0) g.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
  drawSheet(g);
  drawTrail(g, st.trail);
  const counting = new Set(st.counting || []);
  for (const s of st.stones) drawStone(g, s, counting.has(s));
  if (st.phase === 'aim') {
    const ready = makeStone('red', HACK.x, HACK.y); ready.rot = time * 0.8;
    drawStone(g, ready, true);
    if (st.aim.dragging) drawAim(g, st.aim.angle, st.aim.power, st.aim.spin);
    else {
      drawAim(g, Math.atan2(mouse.y - HACK.y, Math.max(60, mouse.x - HACK.x)) * 0.35, 312, st.aim.spin);
    }
  }
  if (st.phase === 'slide' && st.thrown && st.sweeping) drawSweepers(g, st.thrown, time, st.thrown.team);
  drawParticles(g, st.parts);
  g.restore();
  drawScoreboard(g, st);
  if (st.phase === 'over') drawEndOverlay(g, st);
}

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e); mouse.x = p.x; mouse.y = p.y;
  if (st.phase === 'aim' && mouse.down) {
    const dx = mouse.dragX - p.x, dy = mouse.dragY - p.y;   // pull back, slingshot style
    const len = Math.hypot(dx, dy);
    st.aim.dragging = len > 12;
    st.aim.angle = Math.atan2(dy, Math.max(24, dx));
    st.aim.power = 130 + Math.min(430, len * 1.55);
  }
});
canvas.addEventListener('pointerdown', (e) => {
  wakeAudio();
  const p = toGame(e); mouse.down = true; mouse.dragX = p.x; mouse.dragY = p.y;
  if (st.phase === 'over') newMatch();
});
window.addEventListener('pointerup', () => {
  if (st.phase === 'aim' && mouse.down && st.aim.dragging && st.aim.power > 165)
    throwStone('red', st.aim.angle, st.aim.power, st.aim.spin);
  mouse.down = false; st.aim.dragging = false;
});
window.addEventListener('keydown', (e) => {
  wakeAudio();
  keys[e.key.toLowerCase()] = true;
  if (e.key === ' ') { keys[' '] = true; e.preventDefault(); }
  if (e.key.toLowerCase() === 'q') st.aim.spin = -1;
  if (e.key.toLowerCase() === 'e') st.aim.spin = 1;
  if (e.key.toLowerCase() === 'r' && st.phase === 'over') newMatch();
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; if (e.key === ' ') keys[' '] = false; });

if (params.get('shot')) stageShot(params.get('shot'), st);
else newMatch();
window.__curling = st;   // playtest hook
requestAnimationFrame(frame);
