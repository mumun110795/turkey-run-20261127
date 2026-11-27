// Every tuning number for The Great Gobble Getaway in one place. The playfield is a fixed
// 1280x720 logical canvas; the page scales it, so no rule depends on the window size.

export const FIELD = { width: 1280, height: 720, groundY: 624 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate is. */
export const STEP = 1 / 60;

/** World pixels per metre of escape distance; the whole run is ESCAPE_METERS long. */
export const PX_PER_METER = 22;

/** The turkey's world x at distance 0; world x of a distance is START_X + metres * PX_PER_METER. */
export const START_X = 430;
export const ESCAPE_METERS = 1000;

/** Stage boundaries in metres: dawn farmyard, then the barn, then the Thanksgiving kitchen. */
export const STAGE_ENDS = [300, 650, ESCAPE_METERS];
export const STAGE_NAMES = ['THE FARMYARD', 'THE BARN', 'THE KITCHEN'];

export const TURKEY = {
  width: 78,
  height: 66,
  duckHeight: 42,
  gravity: 2100,
  jumpVelocity: -890,
  paceSlow: 248,
  paceBase: 302,
  paceFast: 388,
  invulnerableSeconds: 1.6,
};

export const FARMER = {
  /** Chase speed grows a little each stage; a burst closes big gaps, then settles. */
  chaseSpeed: [326, 338, 352],
  burstSpeed: 428,
  burstGap: 620,
  burstUntilGap: 320,
  grabGap: 46,
  /** How close he must be, in pixels, to see the turkey dive into a hay bale. */
  sightRange: 265,
  searchSeconds: 6.0,
  cornerPatience: 6.5,
  glanceWatch: 1.5,
  glanceAway: 0.9,
  reactSeconds: 0.55,
  awaySeconds: [5.0, 8.0],
};

export const LIVES = 3;

export const SCORE = {
  perMeter: 2,
  corn: 50,
  nearMiss: 25,
  stageClear: 150,
  escaped: 500,
};

/** Autumn palette shared by every stage so the three scenes read as one game. */
export const PALETTE = {
  cream: '#f6e7c8',
  paper: '#fff6e0',
  ink: '#2b1a12',
  rust: '#b5533c',
  amber: '#e8a33c',
  gold: '#f2c94c',
  leaf: '#c96f2e',
  moss: '#556b2f',
  skyTop: '#3b2d5c',
  skyMid: '#b5533c',
  skyLow: '#f2a65a',
  dirt: '#7a4a26',
  dirtDark: '#5f3820',
  barnWall: '#5a2d20',
  barnDark: '#3c1e15',
  kitchenWall: '#e8dcc3',
  kitchenAccent: '#3f7d74',
  steel: '#4a4f57',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-getaway.best';
