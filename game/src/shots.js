// Staged scenes for ?shot=cover|aim|sweep|end screenshots: real game state,
// frozen mid-action so the house, both teams, brush trail and score all show.
import { HOUSE, HACK } from './config.js';
import { makeStone } from './physics.js';

function stone(team, x, y, rot) { const s = makeStone(team, x, y); s.rot = rot; return s; }
function trailArc(x0, y0, x1, y1, bend) {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    pts.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bend,
               a: Math.atan2(y1 - y0, x1 - x0), life: 0.35 + t * 0.65 });
  }
  return pts;
}
export function stageShot(name, st) {
  st.score = { red: 3, yellow: 2 }; st.end = 2; st.hammer = 'red';
  st.left = { red: 1, yellow: 1 }; st.endScores = ['RED +2', 'YELLOW +2'];
  st.stones = [
    stone('yellow', HOUSE.x + 8, HOUSE.y - 30, 0.7),     // shot stone
    stone('red', HOUSE.x - 44, HOUSE.y + 26, 2.2),
    stone('red', HOUSE.x + 62, HOUSE.y + 48, 4.0),
    stone('yellow', HOUSE.x - 96, HOUSE.y - 64, 1.3),
    stone('red', HOUSE.x - 238, HOUSE.y - 18, 5.1),      // centre guard
    stone('yellow', HOUSE.x - 196, HOUSE.y + 92, 3.4),
  ];
  st.trail = trailArc(430, 300, HOUSE.x - 250, HOUSE.y - 26, -46)
    .concat(trailArc(520, 486, HOUSE.x - 210, HOUSE.y + 84, 40));
  if (name === 'cover' || name === 'sweep') {
    const thrown = stone('red', name === 'cover' ? 752 : 668, name === 'cover' ? 288 : 344, 1.1);
    thrown.vx = 250; thrown.vy = 26; thrown.moving = true; thrown.spin = 1;
    st.stones.push(thrown); st.thrown = thrown; st.sweeping = true; st.phase = 'slide';
    st.trail = st.trail.concat(trailArc(430, 286, 712, 324, -30));
    st.banner = name === 'cover' ? 'END 2 · HAMMER IN HAND — SWEEP IT HOME! 🧹' : 'SWEEP! SWEEP! — TAKEOUT ON THE WAY 🧹';
    st.hint = 'Hold SPACE / mouse to sweep: farther + straighter';
  } else if (name === 'aim') {
    st.phase = 'aim'; st.banner = 'YOUR HAMMER — DRAW TO THE BUTTON 🎯';
    st.aim = { angle: -0.035, power: 318, spin: 1, dragging: true };
    st.hint = 'Drag back & release to throw · Q/E curl · hold SPACE to sweep';
  } else if (name === 'end') {
    st.score = { red: 6, yellow: 4 }; st.end = 3; st.phase = 'over';
    st.endScores = ['RED +2', 'YELLOW +2', 'RED +4'];
    st.banner = ''; st.hint = '';
  }
  st.frozen = true;
  return st;
}
export { HACK };
