// config.js — every number that tunes Kopi Terakhir FC in one place.
// Canvas is a fixed 1280x720 stage; the pitch sits in the middle with the
// crowd stands around it, so the scoreboard and the stands are always visible.
export const VIEW = { W: 1280, H: 720 };

// Pitch rectangle (logical units = screen pixels at 1280x720).
export const PITCH = {
  x: 96, y: 118, w: 1088, h: 484,
  line: '#f4f6ee',
  stripeA: '#3f9e4d',
  stripeB: '#379147',
};
export const GOAL = { depth: 26, half: 62 }; // goal mouth half-height
export const BALL_R = 9;

// Teams. Original names: a warung-kopi side from the kampung against the
// neighbourhood side. No real club, player or brand is used anywhere.
export const HOME = {
  key: 'home', name: 'WARUNG KOPI FC', short: 'WKF',
  shirt: '#8e2f32', shirtDark: '#6e2225', shorts: '#f2e8d5',
  sock: '#8e2f32', trim: '#f6c453', keeper: '#f6c453',
};
export const AWAY = {
  key: 'away', name: 'KAMPUNG UNITED', short: 'KPU',
  shirt: '#1f4e79', shirtDark: '#16395a', shorts: '#ffffff',
  sock: '#1f4e79', trim: '#7ec8e3', keeper: '#ff9f1c',
};

// Match length: 150 real seconds play as a full 90-minute game clock.
export const MATCH_SECONDS = 150;
export const CLOCK_MINUTES = 90;

// Movement / physics tuning.
export const TUNE = {
  walkSpeed: 168,
  sprintSpeed: 246,
  aiSpeed: 158,
  keeperSpeed: 200,
  accel: 1500,
  friction: 0.86,          // per-frame ball drag (applied at 60fps steps)
  ballMaxSpeed: 900,
  dribblePush: 200,
  passSpeed: 560,
  shootSpeed: 820,
  shotRise: 300,           // upward velocity of a shot, so it visibly lifts
  gravity: 620,            // pulls the ball's height back to the grass
  tackleRange: 26,
  pressRadius: 240,
  staminaMax: 100,
  staminaDrain: 26,        // per second of sprinting
  staminaRegen: 13,        // per second at rest / walking
  staminaLow: 22,          // below this the player is visibly gassed
  goalPause: 3.0,          // seconds of celebration after a goal
  kickoffPause: 1.2,
};

// Squad: five a side. Formation offsets are fractions of the pitch, measured
// from the team's own goal (x = 0) toward the opponent's (x = 1).
// Roles: GK, DF, MF, MF, FW. Numbers and nicknames are original.
export const SQUAD = [
  { role: 'GK', num: 1, name: 'Pak Dar', fx: 0.05, fy: 0.50 },
  { role: 'DF', num: 2, name: 'Udin',   fx: 0.24, fy: 0.22 },
  { role: 'DF', num: 5, name: 'Slamet', fx: 0.24, fy: 0.78 },
  { role: 'MF', num: 8, name: 'Budi',   fx: 0.48, fy: 0.38 },
  { role: 'FW', num: 9, name: 'Joko',   fx: 0.68, fy: 0.58 },
];
export const AWAY_NAMES = ['Tono', 'Agus', 'Rudi', 'Bambang', 'Sigit'];
