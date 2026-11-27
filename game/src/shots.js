// The screenshot scenes behind ?shot=title|chase|kitchen|escaped. Each one runs the
// real simulation forward from a fresh run, steered by a simple autopilot (jump what is
// ahead, duck what hangs low, dash or brake for falling knives, keep ahead of the
// farmer), then arranges the final tableau the shot is known for — a chase at full
// density, a kitchen search, an escape — using the game's own state and rules, so the
// frame is what the game really looks like at that moment.

import { FIELD, STEP } from './config.js';

const EMPTY = { left: false, right: false, up: false, down: false, jump: false };

/** One step of autopilot input for the turkey, from the live state. */
function autopilotInput(state) {
  const t = state.turkey;
  const input = { ...EMPTY };
  if (t.hidden) {
    input.right = true;
    return input;
  }
  let knifeThreat = null;
  for (const k of state.entities.knives) {
    if (k.state !== 'falling') continue;
    const dx = k.worldX - t.worldX;
    if (Math.abs(dx) < 95 && k.y > 40) knifeThreat = { dx, y: k.y };
  }
  if (knifeThreat) {
    if (knifeThreat.y < 330) input.right = true; // dash under it before it lands
    else input.left = true; // brake and let it stick in the ground ahead
    return input;
  }
  let nearest = null;
  let nd = Infinity;
  for (const o of state.entities.obstacles) {
    const d = o.worldX - o.w / 2 - t.worldX;
    if (d > -24 && d < nd) {
      nd = d;
      nearest = o;
    }
  }
  for (const o of state.entities.ovens) {
    const d = o.worldX - 46 - t.worldX;
    if (d > -24 && d < nd) {
      nd = d;
      nearest = { kind: 'oven', oven: o };
    }
  }
  if (nearest) {
    if (nearest.kind === 'lowbeam' || nearest.kind === 'panrack') {
      if (nd < 115) input.down = true;
    } else if (nearest.kind === 'oven' && nearest.oven.phase === 'flame' && nd > 95 && nd < 200) {
      input.left = true; // wait out the flame at a safe distance
    } else if (nd < 108 && t.onGround) {
      input.jump = true;
    }
  }
  const gap = t.worldX - state.farmer.worldX;
  if (state.farmer.state === 'chase' && gap < 215) input.right = true;
  return input;
}

function runSteps(api, steps, autopilot) {
  for (let i = 0; i < steps; i += 1) {
    api.step(STEP, autopilot ? autopilotInput(api.state) : { ...EMPTY });
    if (api.state.screen !== 'play' && autopilot) return false;
  }
  return api.state.screen === 'play';
}

/** Push an entity of a kind into the world if none is already near the wanted spot. */
function ensureNear(list, worldX, make) {
  if (!list.some((e) => Math.abs(e.worldX - worldX) < 130)) list.push(make());
}

function stageTitle(api) {
  api.setScreen('title');
  runSteps(api, 100, false);
  api.state.cameraX = 60;
}

function stageChase(api, seed) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    api.startRun(seed + attempt * 131);
    if (!runSteps(api, 760, true)) continue;
    const s = api.state;
    if (s.turkey.hidden) api.step(STEP, { ...EMPTY, right: true });
    // Land any mid-jump pose: the cover of the run reads best at full stride.
    for (let i = 0; i < 110 && !s.turkey.onGround; i += 1) api.step(STEP, { ...EMPTY });
    if (!s.turkey.onGround || s.screen !== 'play') continue;
    // Dress the frame: no bale under the runner, a fence to jump ahead, a bale beyond.
    s.entities.bales = s.entities.bales.filter((b) => Math.abs(b.worldX - s.turkey.worldX) > 130);
    ensureNear(s.entities.obstacles, s.turkey.worldX + 330, () => ({ kind: 'fence', worldX: s.turkey.worldX + 330, w: 66, h: 52 }));
    ensureNear(s.entities.bales, s.turkey.worldX + 580, () => ({ worldX: s.turkey.worldX + 580 }));
    // The farmer close behind, mid-shout.
    const gap = s.turkey.worldX - s.farmer.worldX;
    if (gap > 250 || gap < 90) s.farmer.worldX = s.turkey.worldX - 185;
    s.farmer.state = 'chase';
    s.farmer.bubbleText = 'Gobble back here!';
    s.farmer.bubbleT = 99;
    s.cameraX = s.turkey.worldX - 430;
    return;
  }
}

function stageKitchen(api, seed) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    api.startRun(seed + attempt * 197);
    api.warpTo(742);
    if (!runSteps(api, 280, true)) continue;
    const s = api.state;
    // A bale right at the turkey; the farmer sent far back so the dive is unseen.
    ensureNear(s.entities.bales, s.turkey.worldX + 6, () => ({ worldX: s.turkey.worldX + 6 }));
    const bale = s.entities.bales.reduce((a, b) => (Math.abs(b.worldX - s.turkey.worldX) < Math.abs(a.worldX - s.turkey.worldX) ? b : a));
    s.turkey.worldX = bale.worldX;
    s.farmer.worldX = s.turkey.worldX - 760;
    s.farmer.state = 'chase';
    api.step(STEP, { ...EMPTY, down: true }); // the turkey dives in, unseen
    if (!s.turkey.hidden) continue;
    // He runs to the spot and starts to search; step until the search is on.
    for (let i = 0; i < 240 && s.farmer.state !== 'search'; i += 1) api.step(STEP, { ...EMPTY });
    if (s.farmer.state !== 'search') continue;
    // The searcher stands off the bale so both read; a knife low in its fall beside
    // the bale, one already stuck in the counter, a flaming oven ahead and another
    // about to flare behind him complete the tableau.
    s.farmer.worldX = s.turkey.worldX - 150;
    s.farmer.facing = 1;
    s.entities.knives.push({ worldX: s.turkey.worldX + 70, y: 452, vy: 520, state: 'falling', stuckT: 0, nearMissed: false });
    s.entities.knives.push({ worldX: s.turkey.worldX + 300, y: FIELD.groundY, vy: 0, state: 'stuck', stuckT: 0.2, nearMissed: true });
    const dressOven = (dx, phase, t) => {
      ensureNear(s.entities.ovens, s.turkey.worldX + dx, () => ({ worldX: s.turkey.worldX + dx, phase, t }));
      const target = s.turkey.worldX + dx;
      const oven = s.entities.ovens.reduce((a, b) => (Math.abs(b.worldX - target) < Math.abs(a.worldX - target) ? b : a));
      oven.phase = phase;
      oven.t = t;
    };
    dressOven(400, 'flame', 0.25);
    dressOven(-350, 'warn', 0.3);
    api.step(STEP, { ...EMPTY });
    api.step(STEP, { ...EMPTY });
    s.farmer.bubbleText = 'Where did it go?';
    s.farmer.bubbleT = 99;
    s.cameraX = s.turkey.worldX - 430;
    return;
  }
}

function stageEscaped(api, seed) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    api.startRun(seed + attempt * 173);
    if (!runSteps(api, 430, true)) continue;
    const s = api.state;
    s.distance = 1000;
    s.score += 500;
    s.best = Math.max(s.best, Math.floor(s.score));
    api.setScreen('escaped');
    return;
  }
}

/**
 * Set the game to the named scene. Any name but chase/kitchen/escaped is the title.
 * Retries with neighbouring seeds if a steered run ends early, so a scene always lands.
 */
export function stageShot(name, api, seed) {
  if (name === 'chase') stageChase(api, seed);
  else if (name === 'kitchen') stageKitchen(api, seed);
  else if (name === 'escaped') stageEscaped(api, seed);
  else stageTitle(api);
  void FIELD;
}
