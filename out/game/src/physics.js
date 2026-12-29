// Stone physics: ice friction, rotation curl, sweeping and elastic collisions.
import { HOUSE, STONE_R, FRICTION, SWEPT_FRICTION, CURL, SHEET } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, rot: Math.random() * 6.28, moving: false, out: false, swept: 0 };
}
export const speedOf = (s) => Math.hypot(s.vx, s.vy);
export const distToButton = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);

// Advance every stone one step. `sweeping` polishes the ice in front of the
// thrown stone: less friction (it runs farther) and less curl (it holds line).
export function stepStones(stones, dt, sweeping, thrown, events = []) {
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const sp = speedOf(s);
    if (sp < 4) { s.vx = s.vy = 0; s.moving = false; continue; }
    const swept = sweeping && s === thrown;
    if (swept) s.swept += dt;
    const fric = swept ? SWEPT_FRICTION : FRICTION;
    // Curl: rotation bends the path sideways, stronger as the stone slows.
    const bend = s.spin * CURL * (140 / (sp + 90)) * (swept ? 0.45 : 1);
    const px = -s.vy / sp, py = s.vx / sp;
    s.vx += px * bend * dt; s.vy += py * bend * dt;
    const ns = Math.max(0, sp - fric * dt), k = ns / sp;
    s.vx *= k; s.vy *= k;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.rot += s.spin * dt * 1.6 + sp * dt * 0.004;
    if (s.y < SHEET.y + STONE_R || s.y > SHEET.y + SHEET.h - STONE_R ||
        s.x > SHEET.x + SHEET.w - STONE_R || s.x < SHEET.x + STONE_R) {
      if (sp > 60) events.push({ type: 'boards', stone: s });
      s.out = true; s.moving = false; s.vx = s.vy = 0;
    }
  }
  // Stone-on-stone: equal masses, near-elastic, with a touch of tangential loss.
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (a.out || b.out) continue;
    let dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy), min = STONE_R * 2;
    if (d === 0 || d >= min) continue;
    dx /= d; dy /= d;
    const push = (min - d) / 2;
    a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
    const rel = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy;
    if (rel >= 0) continue;
    const impulse = -rel * 0.96;
    a.vx -= impulse * dx; a.vy -= impulse * dy;
    b.vx += impulse * dx; b.vy += impulse * dy;
    a.moving = b.moving = true;
    b.spin += a.spin * 0.25; a.spin *= 0.6;
    events.push({ type: 'clack', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: Math.min(1, -rel / 320) });
  }
  return events;
}

export const anyMoving = (stones) => stones.some((s) => s.moving && !s.out);

// Dotted aim preview: where this weight and curl would run with no traffic.
export function previewPath(angle, power, spin) {
  const ghost = makeStone('red', 158, 382);
  ghost.vx = Math.cos(angle) * power; ghost.vy = Math.sin(angle) * power;
  ghost.spin = spin; ghost.moving = true;
  const pts = [];
  for (let t = 0; t < 900 && ghost.moving && !ghost.out; t++) {
    stepStones([ghost], 1 / 60, false, ghost);
    if (t % 7 === 0) pts.push({ x: ghost.x, y: ghost.y });
  }
  return { pts, rest: { x: ghost.x, y: ghost.y, out: ghost.out } };
}

// Curling scoring: only the team closest to the button scores, one point for
// each of its stones nearer than the opponent's best.
export function scoreEnd(stones) {
  const inHouse = stones.filter((s) => !s.out && distToButton(s) < 152 + STONE_R)
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!inHouse.length) return { team: null, points: 0, counting: [] };
  const team = inHouse[0].team, counting = [];
  for (const s of inHouse) { if (s.team !== team) break; counting.push(s); }
  return { team, points: counting.length, counting };
}
export function shotQuality(stones, team) {
  const r = scoreEnd(stones);
  if (!r.team) return 0;
  return (r.team === team ? 1 : -1) * (r.points * 100 - distToButton(r.counting[0]) * 0.4);
}
