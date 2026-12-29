// All drawing: pebbled ice, the house, granite stones, brush trails,
// sweepers, scoreboard with end / hammer / score, and shot feedback.
import { W, H, SHEET, HACK, HOUSE, STONE_R, HOG_FAR, BACK_LINE, TEAMS, ENDS, STONES_PER_END } from './config.js';
import { previewPath, distToButton } from './physics.js';

// Fixed pebble speckle so the ice looks the same every frame.
const pebbles = [];
{ let seed = 1234567; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 900; i++) pebbles.push({ x: SHEET.x + rnd() * SHEET.w, y: SHEET.y + rnd() * SHEET.h, r: 0.8 + rnd() * 1.7, a: 0.05 + rnd() * 0.13 }); }
const crowd = [];
{ let seed = 987654; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const cols = ['#e63946','#f4b400','#4cc9f0','#f1fa8c','#ff8fa3','#90e0a8','#ffffff'];
  for (let i = 0; i < 260; i++) crowd.push({ x: rnd() * W, y: 8 + rnd() * 52, c: cols[(rnd() * cols.length) | 0], r: 2.4 + rnd() * 2.6 }); }

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function text(g, s, x, y, size, color, align = 'center', weight = 800) {
  g.fillStyle = color; g.font = `${weight} ${size}px Verdana, Geneva, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
}

export function drawSheet(g) {
  const grad = g.createLinearGradient(0, SHEET.y, 0, SHEET.y + SHEET.h);
  grad.addColorStop(0, '#eaf6ff'); grad.addColorStop(0.5, '#d7ecfb'); grad.addColorStop(1, '#c3e0f5');
  g.fillStyle = '#123a5c'; g.fillRect(0, 0, W, H);
  for (const c of crowd) { g.fillStyle = c.c; g.globalAlpha = 0.85; g.beginPath(); g.arc(c.x, c.y, c.r, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  // Advertising boards framing the sheet.
  const boards = ['CURLING CLASH', 'HAMMER & HOUSE', 'SWEEP! SWEEP!', 'GRANITE KINGS', 'ICE COLD'];
  boards.forEach((b, i) => {
    const x = 44 + i * 242;
    g.fillStyle = i % 2 ? '#f4b400' : '#e63946'; rr(g, x, 664, 228, 40, 7); g.fill();
    text(g, b, x + 114, 685, 19, '#ffffff');
  });
  g.fillStyle = grad; rr(g, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 16); g.fill();
  g.strokeStyle = '#7fb6d9'; g.lineWidth = 3; rr(g, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 16); g.stroke();
  for (const p of pebbles) { g.fillStyle = `rgba(255,255,255,${p.a})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.29); g.fill(); }
  // Centre line, hog lines, back line, tee line.
  g.strokeStyle = 'rgba(30,90,150,.55)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(SHEET.x + 8, HOUSE.y); g.lineTo(SHEET.x + SHEET.w - 8, HOUSE.y); g.stroke();
  g.strokeStyle = '#e63946'; g.lineWidth = 7;
  for (const x of [330, HOG_FAR]) { g.beginPath(); g.moveTo(x, SHEET.y + 6); g.lineTo(x, SHEET.y + SHEET.h - 6); g.stroke(); }
  g.strokeStyle = 'rgba(20,60,110,.8)'; g.lineWidth = 4;
  for (const x of [HOUSE.x, BACK_LINE]) { g.beginPath(); g.moveTo(x, SHEET.y + 6); g.lineTo(x, SHEET.y + SHEET.h - 6); g.stroke(); }
  text(g, 'HOG LINE', HOG_FAR, SHEET.y + 22, 14, '#c22536');
  // The house: blue, white, red rings and the button.
  const ringCols = ['#2f7fd0', '#ffffff', '#e63946', '#ffffff'];
  HOUSE.rings.forEach((r, i) => {
    g.fillStyle = ringCols[i]; g.beginPath(); g.arc(HOUSE.x, HOUSE.y, r, 0, 6.29); g.fill();
    g.strokeStyle = 'rgba(20,60,110,.35)'; g.lineWidth = 2; g.stroke();
  });
  g.fillStyle = '#123a5c'; g.beginPath(); g.arc(HOUSE.x, HOUSE.y, 5, 0, 6.29); g.fill();
  // The hack the thrower pushes from.
  g.fillStyle = '#33475b'; rr(g, HACK.x - 34, HACK.y - 26, 16, 52, 5); g.fill();
  g.fillStyle = '#f4b400'; rr(g, HACK.x - 34, HACK.y - 26, 16, 10, 4); g.fill();
}

export function drawTrail(g, trail) {
  for (const t of trail) {
    g.save(); g.translate(t.x, t.y); g.rotate(t.a);
    g.fillStyle = `rgba(255,255,255,${0.34 * t.life})`;
    g.beginPath(); g.ellipse(0, 0, 30, 15, 0, 0, 6.29); g.fill();
    g.strokeStyle = `rgba(90,160,220,${0.5 * t.life})`; g.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-24, i * 6); g.lineTo(24, i * 6); g.stroke(); }
    g.restore();
  }
}

export function drawStone(g, s, glow = false) {
  if (s.out) return;
  const t = TEAMS[s.team];
  g.fillStyle = 'rgba(15,45,80,.30)';
  g.beginPath(); g.ellipse(s.x + 4, s.y + 7, STONE_R, STONE_R * 0.82, 0, 0, 6.29); g.fill();
  if (glow) { g.strokeStyle = 'rgba(255,215,0,.95)'; g.lineWidth = 4; g.beginPath(); g.arc(s.x, s.y, STONE_R + 6, 0, 6.29); g.stroke(); }
  const grad = g.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  grad.addColorStop(0, '#f4f6f8'); grad.addColorStop(0.65, '#b9c4cd'); grad.addColorStop(1, '#77858f');
  g.fillStyle = grad; g.beginPath(); g.arc(s.x, s.y, STONE_R, 0, 6.29); g.fill();
  g.strokeStyle = '#54626d'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#93a3ad'; g.beginPath(); g.arc(s.x, s.y, STONE_R - 5, 0, 6.29); g.fill();
  // Coloured handle, turning with the stone's rotation.
  g.save(); g.translate(s.x, s.y); g.rotate(s.rot);
  g.fillStyle = t.handle; rr(g, -13, -5, 26, 10, 5); g.fill();
  g.fillStyle = t.dark; rr(g, -13, 1, 26, 4, 2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(9, 0, 3, 0, 6.29); g.fill();
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.75)';
  g.beginPath(); g.ellipse(s.x - 7, s.y - 9, 6, 3.4, -0.6, 0, 6.29); g.fill();
}

// Two sweepers with brushes working the ice ahead of a sliding stone.
export function drawSweepers(g, s, time, team) {
  const sp = Math.hypot(s.vx, s.vy); if (sp < 8) return;
  const ux = s.vx / sp, uy = s.vy / sp, px = -uy, py = ux, t = TEAMS[team];
  for (const side of [-1, 1]) {
    const bx = s.x + ux * 46 + px * side * 26, by = s.y + uy * 46 + py * side * 26;
    const wig = Math.sin(time * 26 + side * 2) * 7;
    g.strokeStyle = '#7a4a21'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx + px * side * 26, by + py * side * 26 - 16); g.lineTo(bx + ux * wig, by + uy * wig); g.stroke();
    g.fillStyle = t.handle;
    g.save(); g.translate(bx + ux * wig, by + uy * wig); g.rotate(Math.atan2(uy, ux));
    rr(g, -6, -17, 12, 34, 4); g.fill(); g.restore();
    const hx = bx + px * side * 46, hy = by + py * side * 46 - 26;
    g.fillStyle = t.dark; g.beginPath(); g.arc(hx, hy, 10, 0, 6.29); g.fill();       // head + cap
    g.fillStyle = '#ffd9b3'; g.beginPath(); g.arc(hx, hy + 3, 7.5, 0, 6.29); g.fill();
    g.strokeStyle = t.handle; g.lineWidth = 9;
    g.beginPath(); g.moveTo(hx, hy + 10); g.lineTo(hx - px * side * 8, hy + 30); g.stroke(); // body
  }
}

export function drawAim(g, angle, power, spin) {
  const { pts, rest } = previewPath(angle, power, spin);
  pts.forEach((p, i) => {
    g.fillStyle = `rgba(230,57,70,${0.25 + 0.65 * (i / Math.max(1, pts.length))})`;
    g.beginPath(); g.arc(p.x, p.y, 4.6, 0, 6.29); g.fill();
  });
  g.strokeStyle = rest.out ? '#e63946' : '#1d9e57'; g.lineWidth = 4;
  g.beginPath(); g.arc(rest.x, rest.y, STONE_R, 0, 6.29); g.stroke();
  text(g, rest.out ? 'OUT!' : 'RESTS HERE', rest.x, rest.y - 34, 15, rest.out ? '#c22536' : '#14713e');
  // Power meter with draw / take-out weight zones.
  const x = 70, y = 596, w = 340;
  g.fillStyle = 'rgba(10,35,60,.88)'; rr(g, x - 14, y - 72, w + 28, 116, 12); g.fill();
  text(g, 'WEIGHT', x + w / 2, y - 24, 15, '#ffffff');
  const frac = Math.min(1, Math.max(0, (power - 130) / 430));
  const grad = g.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#4cc9f0'); grad.addColorStop(0.55, '#2ecc71'); grad.addColorStop(0.8, '#f4b400'); grad.addColorStop(1, '#e63946');
  g.fillStyle = '#24425f'; rr(g, x, y - 8, w, 20, 9); g.fill();
  g.fillStyle = grad; rr(g, x, y - 8, Math.max(14, w * frac), 20, 9); g.fill();
  text(g, 'GUARD', x + 34, y + 26, 12, '#bfe3ff');
  text(g, 'DRAW', x + 168, y + 26, 12, '#b9f5cd');
  text(g, 'TAKEOUT', x + 300, y + 26, 12, '#ffd9de');
  text(g, spin < 0 ? 'CURL ↺  (Q/E)' : 'CURL ↻  (Q/E)', x + w / 2, y - 54, 17, '#ffe08a');
}

export function drawScoreboard(g, st) {
  g.fillStyle = 'rgba(8,28,50,.92)'; rr(g, 330, 66, 620, 34, 10); g.fill();
  g.strokeStyle = '#f4b400'; g.lineWidth = 2; rr(g, 330, 66, 620, 34, 10); g.stroke();
  text(g, `END ${Math.min(st.end, ENDS)}/${ENDS}`, 398, 84, 19, '#ffffff');
  g.fillStyle = TEAMS.red.handle; g.beginPath(); g.arc(478, 83, 11, 0, 6.29); g.fill();
  text(g, `${st.score.red}`, 512, 84, 24, '#ff8fa3');
  text(g, '—', 545, 84, 20, '#ffffff');
  text(g, `${st.score.yellow}`, 578, 84, 24, '#ffe08a');
  g.fillStyle = TEAMS.yellow.handle; g.beginPath(); g.arc(612, 83, 11, 0, 6.29); g.fill();
  text(g, `HAMMER: ${st.hammer === 'red' ? 'YOU' : 'CPU'} 🔨`, 742, 84, 18, '#ffe08a');
  // Stones still to throw, as pips either side.
  for (const [team, x0] of [['red', 70], ['yellow', 1120]]) {
    text(g, TEAMS[team].name, x0 + 45, 74, 14, team === 'red' ? '#ff8fa3' : '#ffe08a');
    for (let i = 0; i < STONES_PER_END; i++) {
      g.globalAlpha = i < st.left[team] ? 1 : 0.22;
      g.fillStyle = TEAMS[team].handle;
      g.beginPath(); g.arc(x0 + 14 + i * 24, 96, 9, 0, 6.29); g.fill();
      g.fillStyle = '#e8eef2'; g.beginPath(); g.arc(x0 + 14 + i * 24, 96, 4, 0, 6.29); g.fill();
    }
    g.globalAlpha = 1;
  }
  if (st.banner) {
    g.fillStyle = 'rgba(8,28,50,.88)'; rr(g, 340, 112, 600, 46, 12); g.fill();
    text(g, st.banner, 640, 136, st.banner.length > 40 ? 20 : 25, '#ffffff');
  }
  if (st.hint) { g.fillStyle = 'rgba(8,28,50,.85)'; rr(g, 330, 622, 620, 32, 10); g.fill(); text(g, st.hint, 640, 639, 15, '#ffffff'); }
}

export function drawParticles(g, parts) {
  for (const p of parts) {
    g.fillStyle = `rgba(255,255,255,${p.life})`;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.29); g.fill();
  }
}
export function drawEndOverlay(g, st) {
  g.fillStyle = 'rgba(6,22,40,.72)'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#0e2c4a'; rr(g, 340, 196, 600, 300, 22); g.fill();
  g.strokeStyle = '#f4b400'; g.lineWidth = 4; rr(g, 340, 196, 600, 300, 22); g.stroke();
  const won = st.score.red > st.score.yellow, tied = st.score.red === st.score.yellow;
  text(g, tied ? '🤝 DEAD HEAT!' : won ? '🏆 YOU WIN THE BONSPIEL!' : '🥌 CPU TAKES IT', 640, 262, 40, '#ffffff');
  text(g, `RED ${st.score.red}  —  ${st.score.yellow} YELLOW`, 640, 330, 46, won ? '#ff8fa3' : '#ffe08a');
  text(g, st.endScores.map((e, i) => `End ${i + 1}: ${e}`).join('    '), 640, 386, 20, '#bfe3ff');
  g.fillStyle = '#e63946'; rr(g, 500, 420, 280, 54, 14); g.fill();
  text(g, '▶  PLAY AGAIN  (R)', 640, 448, 24, '#ffffff');
}
export { distToButton };
