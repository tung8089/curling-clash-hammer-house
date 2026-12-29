// Sheet geometry and match rules for Curling Clash.
export const W = 1280, H = 720;
export const SHEET = { x: 36, y: 104, w: 1208, h: 556 };
export const HACK = { x: 158, y: 382 };
export const HOUSE = { x: 1024, y: 382, rings: [152, 104, 58, 24] };
export const STONE_R = 17;
export const HOG_FAR = 842;          // a stone must fully cross this line to stay
export const BACK_LINE = 1196;
export const STONES_PER_END = 4;     // per team: a snappy 8-stone end
export const ENDS = 3;
export const FRICTION = 54;          // px/s^2 of ice drag
export const SWEPT_FRICTION = 30;    // sweeping polishes the ice ahead
export const CURL = 26;              // lateral bend strength from rotation
export const TEAMS = {
  red:    { name: 'YOU · RED',    handle: '#e63946', dark: '#8f1d2c', light: '#ff8fa3' },
  yellow: { name: 'CPU · YELLOW', handle: '#f4b400', dark: '#9a6b00', light: '#ffe08a' },
};
export const other = (t) => (t === 'red' ? 'yellow' : 'red');
