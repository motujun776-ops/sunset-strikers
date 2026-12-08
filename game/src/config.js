// Sunset Strikers — tuning numbers and colours in one place.
// Logical play area is 1280x720; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
// The pitch rectangle inside the stadium surround.
export const PITCH = { x: 70, y: 96, w: 1140, h: 528 };
export const GOAL = { half: 78, depth: 30 };
export const BALL_R = 11;

export const STEP = 1 / 60;
/** A match lasts two minutes of playing time. */
export const MATCH_SECONDS = 120;

export const PLAYER = {
  radius: 17,
  accel: 1500,
  maxSpeed: 265,
  sprintMax: 345,
  friction: 6.5,
  /** How close a player must be to touch the ball. */
  touch: 26,
};

export const BALL = {
  friction: 0.55, // per second, exponential damping
  wallBounce: 0.62,
  postBounce: 0.72,
  maxSpeed: 1150,
};

export const SHOOT = {
  power: 980,
  cooldown: 0.45,
};

/** Team colours, names and which goal each attacks. Home attacks right. */
export const TEAMS = [
  {
    name: 'SUNSET STRIKERS',
    short: 'SUN',
    primary: '#ff7a1a',
    secondary: '#ffd23f',
    dark: '#c2410c',
    attacksRight: true,
  },
  {
    name: 'AZURE WAVES',
    short: 'AZU',
    primary: '#2f7bff',
    secondary: '#7dd3fc',
    dark: '#1d4ed8',
    attacksRight: false,
  },
];

/** Formation slots as fractions of the pitch (x from own goal, y across). */
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.26, y: 0.28 },
  { role: 'DF', x: 0.26, y: 0.72 },
  { role: 'MF', x: 0.5, y: 0.5 },
  { role: 'FW', x: 0.72, y: 0.5 },
];

export const PALETTE = {
  skyTop: '#1b1035',
  skyMid: '#3b1d5e',
  skyLow: '#7c2d4e',
  stand: '#241a33',
  standEdge: '#3d2c52',
  grassA: '#3f9e4d',
  grassB: '#379144',
  line: 'rgba(255,255,255,0.92)',
  lineSoft: 'rgba(255,255,255,0.55)',
  net: 'rgba(255,255,255,0.85)',
  post: '#f8fafc',
  text: '#f8fafc',
  muted: '#cbd5e1',
  panel: 'rgba(10,10,26,0.72)',
  panelSolid: '#14102a',
  gold: '#ffd23f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'sunset-strikers.best';
