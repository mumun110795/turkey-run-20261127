// The Great Gobble Getaway: a side-scrolling turkey escape in three stages.
// This module owns the world state and the one fixed-step simulation: the turkey's run,
// jump, duck and hay-bale hiding; the farmer's chase, search and cornering; hazards and
// pickups (in hazards.js); and the screen flow — title, play, paused, caught, escaped.
// Rendering lives in render.js; the screenshot scenes in shots.js steer this same
// simulation with synthetic input.
//
// ?seed=N fixes a run's random pattern. ?shot=title|chase|kitchen|escaped (with &seed=N)
// stages that scene, paints it and sets window.__shotReady for a screenshot.

import { BEST_KEY, ESCAPE_METERS, FARMER, FIELD, LIVES, PX_PER_METER, SCORE, START_X, STEP, TURKEY } from './config.js';
import { createRandom } from './random.js';
import { createInput } from './input.js';
import { sounds, unlockAudio } from './audio.js';
import { stageIndexAt } from './stages.js';
import {
  addPopup, boxesOverlap, cornBox, createEntities, createSpawnPlan, flameBox, knifeBox,
  obstacleBox, ovenBox, pruneEntities, spawnAhead, turkeyBox, updateHazards,
} from './hazards.js';
import { FARMER_LINES } from './farmer.js';
import { drawGame, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, TITLE_BUTTONS } from './render.js';
import { stageShot } from './shots.js';

const TURKEY_SCREEN_X = 430;

function freshTurkey() {
  return {
    worldX: START_X, y: FIELD.groundY, vy: 0, onGround: true,
    ducking: false, hidden: false, bale: null, invuln: 0, runPhase: 0, pace: TURKEY.paceBase,
  };
}

function freshFarmer() {
  return {
    worldX: START_X - 560, state: 'chase', facing: 1, phase: 0,
    lastSeenX: START_X, blind: false, stateT: 0, patience: 0,
    watching: true, glanceT: FARMER.glanceWatch, reactT: 0, awayT: 0, trippedT: 0,
    bubbleText: '', bubbleT: 0, wanderDir: 1,
  };
}

function createState() {
  return {
    screen: SCREEN_TITLE,
    time: 0, runTime: 0, cameraX: 0,
    distance: 0, score: 0, lives: LIVES, cornEaten: 0, nearMisses: 0,
    stage: 0, stageBanner: 0, shake: 0, caughtBy: 'farmer', best: 0,
    turkey: freshTurkey(), farmer: freshFarmer(),
    entities: createEntities(), spawn: createSpawnPlan(), rng: createRandom(1),
  };
}

function say(state, text, seconds = 2.4) {
  state.farmer.bubbleText = text;
  state.farmer.bubbleT = seconds;
}

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const state = createState();
  const ui = { showHow: false, hover: null };
  try {
    state.best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    state.best = 0;
  }

  function saveBest() {
    if (state.score > state.best) {
      state.best = Math.floor(state.score);
      try {
        window.localStorage.setItem(BEST_KEY, String(state.best));
      } catch {
        // Storage can be off; the best then lasts this visit only.
      }
    }
  }

  function startRun(seed) {
    const keepBest = state.best;
    Object.assign(state, createState());
    state.best = keepBest;
    state.rng = createRandom(seed >>> 0 || 1);
    state.screen = SCREEN_PLAY;
    spawnAhead(state);
    say(state, state.rng.pick(FARMER_LINES.chase), 2.2);
  }

  function endRun(screen, caughtBy) {
    state.screen = screen;
    state.caughtBy = caughtBy;
    if (screen === SCREEN_ESCAPED) {
      state.score += SCORE.escaped;
      sounds.escaped();
    } else {
      sounds.caught();
    }
    saveBest();
  }

  function hurt(state_, by) {
    if (state.turkey.invuln > 0 || state.screen !== SCREEN_PLAY) return;
    state.lives -= 1;
    state.shake = 0.4;
    state.turkey.invuln = TURKEY.invulnerableSeconds;
    sounds.thud();
    sounds.squawk();
    addPopup(state, state.turkey.worldX, state.turkey.y - 96, 'OUCH!', '#e85d26');
    if (state.lives <= 0) endRun(SCREEN_CAUGHT, by === 'farmer' ? 'farmer' : 'hazards');
  }

  // ---------------------------------------------------------- farmer behaviour

  function onTurkeyHidden() {
    const f = state.farmer;
    const gap = state.turkey.worldX - f.worldX;
    f.lastSeenX = state.turkey.worldX;
    if (f.state === 'chase' || f.state === 'search') {
      if (gap <= FARMER.sightRange && gap > -40) {
        f.state = 'corner';
        f.stateT = 0;
        f.patience = FARMER.cornerPatience;
        f.watching = true;
        f.glanceT = FARMER.glanceWatch;
        say(state, state.rng.pick(FARMER_LINES.cornerWatch), 2.6);
        sounds.spotted();
      } else {
        f.state = 'chase';
        f.blind = true;
      }
    }
  }

  function onTurkeyExited() {
    const f = state.farmer;
    const t = state.turkey;
    if (f.state === 'corner') {
      const gap = t.worldX - f.worldX;
      if (f.watching && gap < 175) {
        say(state, 'Gotcha!', 1.6);
        hurt(state, 'farmer');
        if (state.screen === SCREEN_PLAY) sendFarmerAway(true);
        return;
      }
      f.state = 'chase';
      f.reactT = f.watching ? 0.15 : FARMER.reactSeconds;
      say(state, state.rng.pick(FARMER_LINES.spotted), 1.8);
      sounds.spotted();
    } else if (f.state === 'search' || f.blind) {
      f.state = 'chase';
      f.blind = false;
      say(state, state.rng.pick(FARMER_LINES.spotted), 1.8);
      sounds.spotted();
    }
  }

  function sendFarmerAway(tripped) {
    const f = state.farmer;
    f.state = 'gone';
    f.stateT = 0;
    f.blind = false;
    if (tripped) {
      f.trippedT = 0.9;
      say(state, state.rng.pick(FARMER_LINES.tripped), 1.8);
    }
  }

  function updateFarmer(dt) {
    const f = state.farmer;
    const t = state.turkey;
    f.stateT += dt;
    if (f.bubbleT > 0) f.bubbleT -= dt;
    if (f.trippedT > 0) f.trippedT -= dt;
    const gap = t.worldX - f.worldX;

    if (f.state === 'chase') {
      if (!f.blind && t.hidden) f.blind = true; // hid while he was away: he runs to the spot
      if (f.blind) {
        // Running to where the turkey vanished; on arrival the search begins.
        const toSeen = f.lastSeenX - f.worldX;
        const step = Math.sign(toSeen) * FARMER.chaseSpeed[state.stage] * dt;
        f.worldX += Math.abs(step) > Math.abs(toSeen) ? toSeen : step;
        f.facing = toSeen >= 0 ? 1 : -1;
        f.phase += dt * 11;
        if (Math.abs(toSeen) < 26) {
          f.state = 'search';
          f.stateT = 0;
          f.blind = false;
          say(state, state.rng.pick(FARMER_LINES.search), 2.4);
        }
        return;
      }
      if (f.reactT > 0) {
        f.reactT -= dt;
        return;
      }
      let speed = FARMER.chaseSpeed[state.stage];
      if (gap > FARMER.burstGap) speed = FARMER.burstSpeed;
      else if (gap < FARMER.burstUntilGap && speed > FARMER.chaseSpeed[state.stage]) speed = FARMER.chaseSpeed[state.stage];
      f.worldX += speed * dt;
      f.facing = 1;
      f.phase += dt * (speed / 26);
      if (f.bubbleT <= 0 && state.rng.chance(0.008)) say(state, state.rng.pick(FARMER_LINES.chase), 2.0);
      if (gap <= FARMER.grabGap && !t.hidden && (t.onGround || t.y > FIELD.groundY - 58)) {
        say(state, 'Gotcha!', 1.6);
        hurt(state, 'farmer');
        if (state.screen === SCREEN_PLAY) sendFarmerAway(true);
      }
    } else if (f.state === 'search') {
      const centre = f.lastSeenX;
      const target = centre + f.wanderDir * 130;
      const toTarget = target - f.worldX;
      if (Math.abs(toTarget) < 12) f.wanderDir *= -1;
      f.worldX += Math.sign(toTarget) * 118 * dt;
      f.facing = toTarget >= 0 ? 1 : -1;
      f.phase += dt * 5;
      if (f.bubbleT <= 0 && state.rng.chance(0.01)) say(state, state.rng.pick(FARMER_LINES.search), 2.2);
      if (!t.hidden && gap < 320 && gap > -80) {
        f.state = 'chase';
        say(state, state.rng.pick(FARMER_LINES.spotted), 1.8);
        sounds.spotted();
      } else if (f.stateT > FARMER.searchSeconds) {
        say(state, state.rng.pick(FARMER_LINES.gaveUp), 2.2);
        sendFarmerAway(false);
      }
    } else if (f.state === 'corner') {
      const anchor = (t.bale ? t.bale.worldX : t.worldX) - 96;
      const toAnchor = anchor - f.worldX;
      if (Math.abs(toAnchor) > 4) {
        f.worldX += Math.sign(toAnchor) * Math.min(Math.abs(toAnchor), 210 * dt);
        f.phase += dt * 7;
      }
      f.facing = 1;
      f.patience -= dt;
      f.glanceT -= dt;
      if (f.glanceT <= 0) {
        f.watching = !f.watching;
        f.glanceT = f.watching ? FARMER.glanceWatch : FARMER.glanceAway;
        say(state, f.watching ? state.rng.pick(FARMER_LINES.cornerWatch) : state.rng.pick(FARMER_LINES.cornerAway), Math.min(2.2, f.glanceT + 0.4));
        if (!f.watching) f.facing = -1;
        else f.facing = 1;
      }
      if (f.patience <= 0 && t.hidden) {
        // He pokes the bale: the turkey bursts out hurt, and he tumbles after it.
        t.hidden = false;
        t.bale = null;
        say(state, 'Gotcha!', 1.6);
        hurt(state, 'farmer');
        if (state.screen === SCREEN_PLAY) sendFarmerAway(true);
      }
    } else if (f.state === 'gone') {
      f.worldX -= 150 * dt;
      f.facing = -1;
      f.phase += dt * 6;
      if (gap > 980) {
        f.state = 'away';
        f.awayT = state.rng.range(FARMER.awaySeconds[0], FARMER.awaySeconds[1]);
      }
    } else if (f.state === 'away') {
      f.awayT -= dt;
      if (f.awayT <= 0) {
        f.worldX = t.worldX - 780;
        f.state = 'chase';
        f.stateT = 0;
        say(state, state.rng.pick(FARMER_LINES.spotted), 1.8);
        sounds.spotted();
      }
    }
  }

  // ---------------------------------------------------------- the simulation

  function step(dt, input) {
    state.time += dt;
    if (state.screen === SCREEN_TITLE) {
      state.cameraX = (state.time * 16) % 500;
      return;
    }
    if (state.screen !== SCREEN_PLAY) return; // end screens: time passes, the world rests
    state.runTime += dt;
    const t = state.turkey;

    if (t.invuln > 0) t.invuln -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.stageBanner > 0) state.stageBanner -= dt;

    // Hiding and unhiding come before movement: down in a bale hides, a move leaves.
    if (t.hidden) {
      if (input.jump || input.up || input.left || input.right) {
        t.hidden = false;
        t.bale = null;
        onTurkeyExited();
      }
    } else if (input.down && t.onGround) {
      const bale = state.entities.bales.find((b) => Math.abs(b.worldX - t.worldX) < 54);
      if (bale) {
        t.hidden = true;
        t.bale = bale;
        t.ducking = false;
        sounds.thud();
        onTurkeyHidden();
      }
    }

    if (!t.hidden) {
      t.pace = input.left ? TURKEY.paceSlow : input.right ? TURKEY.paceFast : TURKEY.paceBase;
      t.worldX += t.pace * dt;
      t.runPhase += dt * t.pace * 0.052;
      t.ducking = Boolean(input.down) && t.onGround;
      if (input.jump && t.onGround) {
        t.vy = TURKEY.jumpVelocity;
        t.onGround = false;
        t.ducking = false;
        sounds.jump();
      }
    } else {
      t.pace = 0;
    }
    if (!t.onGround) {
      t.vy += TURKEY.gravity * dt;
      t.y += t.vy * dt;
      if (t.y >= FIELD.groundY) {
        t.y = FIELD.groundY;
        t.vy = 0;
        t.onGround = true;
      }
    }

    state.distance = Math.max(0, (t.worldX - START_X) / PX_PER_METER);
    if (!t.hidden) state.score += (t.pace * dt * SCORE.perMeter) / PX_PER_METER;
    state.cameraX = t.worldX - TURKEY_SCREEN_X;

    const newStage = stageIndexAt(state.distance);
    if (newStage !== state.stage) {
      state.stage = newStage;
      state.stageBanner = 2.4;
      state.score += SCORE.stageClear;
      sounds.corn();
    }

    spawnAhead(state);
    pruneEntities(state.entities, state.cameraX);
    const events = updateHazards(state, dt);
    for (const event of events) {
      if (event.type === 'nearMiss' && state.screen === SCREEN_PLAY) {
        state.score += SCORE.nearMiss;
        state.nearMisses += 1;
        addPopup(state, event.worldX, FIELD.groundY - 190, 'NEAR MISS! +25', '#ffd678');
        sounds.nearMiss();
      }
    }

    updateFarmer(dt);
    if (state.screen !== SCREEN_PLAY) return;

    // Collisions. A hidden turkey can be neither hit nor fed.
    const box = turkeyBox(t);
    if (!t.hidden) {
      for (const corn of state.entities.corns) {
        if (!corn.taken && boxesOverlap(box, cornBox(corn))) {
          corn.taken = true;
          state.score += SCORE.corn;
          state.cornEaten += 1;
          addPopup(state, corn.worldX, FIELD.groundY - 120 - corn.lift, `+${SCORE.corn}`, '#f2c94c');
          sounds.corn();
        }
      }
      if (t.invuln <= 0) {
        for (const o of state.entities.obstacles) {
          if (boxesOverlap(box, obstacleBox(o))) {
            hurt(state, 'hazards');
            break;
          }
        }
      }
      if (t.invuln <= 0 && state.screen === SCREEN_PLAY) {
        for (const knife of state.entities.knives) {
          if (knife.state === 'falling' && boxesOverlap(box, knifeBox(knife))) {
            knife.state = 'gone';
            hurt(state, 'hazards');
            break;
          }
        }
      }
      if (t.invuln <= 0 && state.screen === SCREEN_PLAY) {
        for (const oven of state.entities.ovens) {
          if (boxesOverlap(box, ovenBox(oven)) || (oven.phase === 'flame' && boxesOverlap(box, flameBox(oven)))) {
            hurt(state, 'hazards');
            break;
          }
        }
      }
    }

    if (state.distance >= ESCAPE_METERS && state.screen === SCREEN_PLAY) endRun(SCREEN_ESCAPED, null);
  }

  // ---------------------------------------------------------- staging helpers

  /** Jump the run to a distance (metres), clearing the world so it refills cleanly. */
  function warpTo(meters) {
    const t = state.turkey;
    t.worldX = START_X + meters * PX_PER_METER;
    t.y = FIELD.groundY;
    t.vy = 0;
    t.onGround = true;
    t.hidden = false;
    t.bale = null;
    state.distance = meters;
    state.stage = stageIndexAt(meters);
    state.cameraX = t.worldX - TURKEY_SCREEN_X;
    state.entities = createEntities();
    state.spawn = createSpawnPlan();
    state.spawn.nextObstacleX = t.worldX + 500;
    state.spawn.nextCornX = t.worldX + 300;
    state.spawn.nextBaleX = t.worldX + 420;
    state.spawn.nextOvenX = t.worldX + 200;
    Object.assign(state.farmer, freshFarmer(), { worldX: t.worldX - 620 });
    spawnAhead(state);
  }

  const api = {
    state,
    ui,
    startRun,
    step,
    warpTo,
    draw() {
      drawGame(ctx, state, ui);
    },
    setScreen(screen) {
      state.screen = screen;
    },
  };
  return { api, state, ui, startRun };
}

// ------------------------------------------------------------------ boot

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(canvas);
const { api, state, ui } = game;

function announce(message) {
  if (status) status.textContent = message;
}

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const bootSeed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

if (shotName) {
  stageShot(shotName, api, bootSeed);
  let painted = 0;
  const paint = () => {
    api.draw();
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    let elapsed = (now - last) / 1000;
    last = now;
    if (elapsed > 0.25) elapsed = 0.25;
    accumulator += elapsed;

    const clicks = input.takeClicks();
    const confirm = input.takePress('confirm');
    const pause = input.takePress('pause');
    const jump = input.takePress('up');
    if (confirm || pause || jump || clicks.length > 0) unlockAudio();

    if (state.screen === SCREEN_TITLE) {
      ui.hover = null;
      for (const click of clicks) {
        if (inside(click, TITLE_BUTTONS.start)) {
          game.startRun(bootSeed);
          announce('Playing. Three lives. Reach 1000 metres.');
        } else if (inside(click, TITLE_BUTTONS.how)) {
          ui.showHow = !ui.showHow;
          sounds.click();
        }
      }
      if (confirm && clicks.length === 0) {
        game.startRun(bootSeed);
        announce('Playing. Three lives. Reach 1000 metres.');
      }
    } else if (state.screen === SCREEN_PLAY) {
      if (pause) state.screen = SCREEN_PAUSED;
    } else if (state.screen === SCREEN_PAUSED) {
      if (pause || confirm) state.screen = SCREEN_PLAY;
    } else if (state.screen === SCREEN_CAUGHT || state.screen === SCREEN_ESCAPED) {
      if (confirm || clicks.length > 0) {
        game.startRun(Math.floor(Math.random() * 4294967296));
        announce('Playing again.');
      } else if (input.held.pause) {
        state.screen = SCREEN_TITLE;
      }
    }

    const held = input.held;
    const stepInput = {
      left: held.left, right: held.right, up: held.up, down: held.down,
      jump,
    };
    let firstStep = true;
    while (accumulator >= STEP) {
      api.step(STEP, firstStep ? stepInput : { ...stepInput, jump: false });
      firstStep = false;
      accumulator -= STEP;
    }
    api.draw();
  }
  requestAnimationFrame(frame);
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

window.__game = api;
