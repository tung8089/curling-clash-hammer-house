// The CPU skip: it reads the house, weighs draw / guard / take-out / freeze,
// and searches real simulated shots before choosing one.
import { HACK, HOUSE } from './config.js';
import { makeStone, stepStones, anyMoving, scoreEnd, shotQuality, distToButton } from './physics.js';

function simulate(stones, team, angle, power, spin) {
  const copy = stones.map((s) => ({ ...s }));
  const thrown = makeStone(team, HACK.x, HACK.y);
  thrown.vx = Math.cos(angle) * power; thrown.vy = Math.sin(angle) * power;
  thrown.spin = spin; thrown.moving = true;
  copy.push(thrown);
  let guard = 0;
  while (anyMoving(copy) && guard++ < 1400) stepStones(copy, 1 / 60, false, thrown);
  return copy;
}

export function planShot(stones, team, stonesLeft, lastStone) {
  const foe = team === 'red' ? 'yellow' : 'red';
  const standing = scoreEnd(stones);
  const foeBest = stones.filter((s) => s.team === foe && !s.out)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  const targets = [];
  // Draw to the button (slightly past it with hammer, short without).
  targets.push({ kind: 'DRAW', x: HOUSE.x + (lastStone ? 6 : -14), y: HOUSE.y });
  targets.push({ kind: 'DRAW', x: HOUSE.x - 46, y: HOUSE.y - 52 });
  targets.push({ kind: 'DRAW', x: HOUSE.x - 46, y: HOUSE.y + 52 });
  // Guard the front of the house when ahead or protecting shot stone.
  if (standing.team === team || stonesLeft > 2)
    targets.push({ kind: 'GUARD', x: HOUSE.x - 238, y: HOUSE.y + (Math.random() < 0.5 ? -34 : 34) });
  // Take out / hit-and-roll on the opponent's counting stone.
  if (foeBest && distToButton(foeBest) < 190) {
    targets.push({ kind: 'TAKEOUT', x: foeBest.x + 26, y: foeBest.y });
    targets.push({ kind: 'FREEZE', x: foeBest.x - 40, y: foeBest.y });
  }
  let best = null;
  for (const t of targets) {
    for (const spin of [-1, 1]) {
      for (let aimOff = -0.055; aimOff <= 0.055; aimOff += 0.011) {
        for (let wOff = -34; wOff <= 34; wOff += 17) {
          const dx = t.x - HACK.x, dy = t.y - HACK.y;
          const dist = Math.hypot(dx, dy);
          const angle = Math.atan2(dy, dx) + aimOff - spin * 0.028;
          const power = Math.sqrt(2 * 54 * dist) + wOff + (t.kind === 'TAKEOUT' ? 120 : 0);
          const after = simulate(stones, team, angle, power, spin);
          let value = shotQuality(after, team);
          if (t.kind === 'GUARD') value += 26;              // guards pay off later
          if (standing.team === foe && scoreEnd(after).team === team) value += 40;
          value += Math.random() * 14;                      // human wobble
          if (!best || value > best.value) best = { angle, power, spin, kind: t.kind, value };
        }
      }
    }
  }
  // Execution error keeps the CPU beatable, less so with the hammer.
  const err = lastStone ? 0.006 : 0.011;
  best.angle += (Math.random() - 0.5) * 2 * err;
  best.power += (Math.random() - 0.5) * 16;
  best.sweep = Math.random() < 0.75;
  return best;
}
