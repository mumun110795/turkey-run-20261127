// Everything in the world that helps or hurts: ground obstacles to jump or duck,
// falling carving knives, flaming ovens, corn to grab, hay bales to hide in, and the
// floating score popups. Spawning is driven by distance ahead of the camera and by the
// stage's own table, so the farmyard, the barn and the kitchen each threaten differently.

import { FIELD, PX_PER_METER, START_X } from './config.js';
import { STAGE_BARN, STAGE_FARMYARD, STAGE_KITCHEN, stageIndexAt } from './stages.js';
import { sounds } from './audio.js';

export function createEntities() {
  return { obstacles: [], knives: [], ovens: [], corns: [], bales: [], popups: [] };
}

export function createSpawnPlan() {
  return {
    nextObstacleX: 900,
    nextCornX: 620,
    nextBaleX: 1500,
    nextOvenX: 0,
    knifeTimer: 2.2,
  };
}

/** Forget everything behind the camera and everything past a world position (on warp). */
export function pruneEntities(entities, cameraX) {
  const keep = (e) => e.worldX > cameraX - 260;
  entities.obstacles = entities.obstacles.filter(keep);
  entities.ovens = entities.ovens.filter(keep);
  entities.corns = entities.corns.filter((c) => keep(c) && !c.taken);
  entities.bales = entities.bales.filter(keep);
  entities.knives = entities.knives.filter((k) => k.state !== 'gone' && keep(k));
}

const OBSTACLE_KINDS = {
  fence: { w: 66, h: 52 },
  crate: { w: 56, h: 56 },
  pitchfork: { w: 46, h: 66 },
  lowbeam: { w: 118, h: 30 },
  panrack: { w: 118, h: 30 },
};

const STAGE_OBSTACLES = [
  ['fence', 'crate', 'pitchfork', 'fence'],
  ['crate', 'pitchfork', 'lowbeam', 'crate'],
  ['panrack', 'crate', 'panrack', 'pitchfork'],
];

/** Fill the world ahead of the camera: obstacles, corn trails, bales and kitchen ovens. */
export function spawnAhead(state) {
  const { entities, spawn, rng } = state;
  const aheadX = state.turkey.worldX + 1500;
  const stage = stageIndexAt(state.distance);

  while (spawn.nextObstacleX < aheadX) {
    const x = spawn.nextObstacleX;
    const atStage = stageIndexAt((x - START_X) / PX_PER_METER);
    if (atStage === STAGE_KITCHEN && x >= spawn.nextOvenX) {
      entities.ovens.push({ worldX: x + 60, phase: 'idle', t: rng.range(0, 1.6) });
      spawn.nextOvenX = x + rng.range(760, 1150);
      spawn.nextObstacleX = x + rng.range(300, 430);
      continue;
    }
    const kind = rng.pick(STAGE_OBSTACLES[atStage]);
    entities.obstacles.push({ kind, worldX: x, ...OBSTACLE_KINDS[kind] });
    spawn.nextObstacleX = x + rng.range(290, 470) - (stage === STAGE_KITCHEN ? 40 : 0);
  }
  while (spawn.nextCornX < aheadX) {
    const base = spawn.nextCornX;
    const n = rng.int(3, 5);
    const arc = rng.chance(0.5);
    for (let i = 0; i < n; i += 1) {
      entities.corns.push({
        worldX: base + i * 44,
        lift: arc ? Math.sin((i / (n - 1)) * Math.PI) * 74 : 0,
        taken: false,
        bobSeed: rng.range(0, Math.PI * 2),
      });
    }
    spawn.nextCornX = base + n * 44 + rng.range(300, 560);
  }
  while (spawn.nextBaleX < aheadX) {
    entities.bales.push({ worldX: spawn.nextBaleX });
    spawn.nextBaleX += stage === STAGE_KITCHEN ? rng.range(900, 1400) : rng.range(520, 920);
  }
  void stage;
}

/** Falling knives (and, in the barn, the odd falling cleaver) on their own timer. */
function updateKnifeSpawning(state, dt) {
  const stage = stageIndexAt(state.distance);
  if (stage === STAGE_FARMYARD || state.turkey.hidden) return;
  state.spawn.knifeTimer -= dt;
  if (state.spawn.knifeTimer > 0) return;
  state.spawn.knifeTimer = stage === STAGE_KITCHEN ? state.rng.range(0.85, 1.5) : state.rng.range(2.6, 4.2);
  const lead = state.rng.range(120, 640);
  state.entities.knives.push({
    worldX: state.turkey.worldX + lead,
    y: -70,
    vy: 240,
    state: 'falling',
    stuckT: 0,
    nearMissed: false,
  });
  sounds.knifeWhistle();
}

/**
 * Advance knives, ovens and popups. Returns events for the game to score:
 * { type: 'nearMiss' | 'knifeLand', worldX }.
 */
export function updateHazards(state, dt) {
  const events = [];
  const { entities, turkey } = state;
  updateKnifeSpawning(state, dt);

  for (const knife of entities.knives) {
    if (knife.state === 'falling') {
      knife.vy = Math.min(980, knife.vy + 1500 * dt);
      knife.y += knife.vy * dt;
      if (knife.y >= FIELD.groundY) {
        knife.y = FIELD.groundY;
        knife.state = 'stuck';
        knife.stuckT = 0;
        events.push({ type: 'knifeLand', worldX: knife.worldX });
        if (!knife.nearMissed && Math.abs(knife.worldX - turkey.worldX) < 118 && !turkey.hidden) {
          knife.nearMissed = true;
          events.push({ type: 'nearMiss', worldX: knife.worldX });
        }
      }
    } else if (knife.state === 'stuck') {
      knife.stuckT += dt;
      if (knife.stuckT > 0.7) knife.state = 'gone';
    }
  }
  for (const oven of entities.ovens) {
    oven.t += dt;
    if (oven.phase === 'idle' && oven.t > 2.3) {
      oven.phase = 'warn';
      oven.t = 0;
    } else if (oven.phase === 'warn' && oven.t > 0.6) {
      oven.phase = 'flame';
      oven.t = 0;
      if (Math.abs(oven.worldX - turkey.worldX) < 700) sounds.flame();
    } else if (oven.phase === 'flame' && oven.t > 0.9) {
      oven.phase = 'idle';
      oven.t = 0;
    }
  }
  for (const popup of entities.popups) popup.t += dt;
  entities.popups = entities.popups.filter((p) => p.t < p.life);
  return events;
}

export function addPopup(state, worldX, y, text, color = '#f2c94c') {
  state.entities.popups.push({ worldX, y, text, color, t: 0, life: 1.1 });
}

// ------------------------------------------------------------------ hit boxes

export function turkeyBox(turkey) {
  const h = turkey.ducking ? 42 : 66;
  return { x0: turkey.worldX - 34, x1: turkey.worldX + 36, y0: turkey.y - h, y1: turkey.y };
}

export function obstacleBox(o) {
  if (o.kind === 'lowbeam' || o.kind === 'panrack') {
    return { x0: o.worldX - o.w / 2, x1: o.worldX + o.w / 2, y0: FIELD.groundY - 85, y1: FIELD.groundY - 55 };
  }
  return { x0: o.worldX - o.w / 2 + 5, x1: o.worldX + o.w / 2 - 5, y0: FIELD.groundY - o.h, y1: FIELD.groundY };
}

export function knifeBox(k) {
  return { x0: k.worldX - 12, x1: k.worldX + 12, y0: k.y - 56, y1: k.y };
}

export function ovenBox(o) {
  return { x0: o.worldX - 46, x1: o.worldX + 46, y0: FIELD.groundY - 96, y1: FIELD.groundY };
}

export function flameBox(o) {
  return { x0: o.worldX - 34, x1: o.worldX + 34, y0: FIELD.groundY - 180, y1: FIELD.groundY - 92 };
}

export function cornBox(c) {
  return { x0: c.worldX - 15, x1: c.worldX + 15, y0: FIELD.groundY - 62 - c.lift, y1: FIELD.groundY - 22 - c.lift };
}

export function boxesOverlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

// ------------------------------------------------------------------ drawing

function drawFence(ctx, x) {
  const { groundY } = FIELD;
  ctx.strokeStyle = '#6e5136';
  ctx.lineWidth = 8;
  for (const dx of [-26, 24]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, groundY);
    ctx.lineTo(x + dx + 3, groundY - 54);
    ctx.stroke();
  }
  ctx.lineWidth = 7;
  for (const dy of [-40, -16]) {
    ctx.beginPath();
    ctx.moveTo(x - 34, groundY + dy + 3);
    ctx.lineTo(x + 34, groundY + dy - 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(43,26,18,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 30, groundY - 28);
  ctx.lineTo(x + 30, groundY - 30);
  ctx.stroke();
}

function drawCrate(ctx, x) {
  const { groundY } = FIELD;
  ctx.fillStyle = '#9a6b3a';
  ctx.fillRect(x - 28, groundY - 56, 56, 56);
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = 5;
  ctx.strokeRect(x - 28, groundY - 56, 56, 56);
  ctx.beginPath();
  ctx.moveTo(x - 28, groundY - 56);
  ctx.lineTo(x + 28, groundY);
  ctx.moveTo(x + 28, groundY - 56);
  ctx.lineTo(x - 28, groundY);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x - 28, groundY - 56, 56, 8);
}

function drawPitchforkObstacle(ctx, x) {
  const { groundY } = FIELD;
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 16, groundY);
  ctx.lineTo(x + 8, groundY - 52);
  ctx.stroke();
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 4;
  for (const off of [-9, 0, 9]) {
    ctx.beginPath();
    ctx.moveTo(x + 8 + off * 0.5, groundY - 50);
    ctx.lineTo(x + 10 + off, groundY - 68);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x + 1, groundY - 54);
  ctx.lineTo(x + 17, groundY - 56);
  ctx.stroke();
}

function drawLowbar(ctx, x, kind) {
  const { groundY } = FIELD;
  const top = groundY - 85;
  if (kind === 'lowbeam') {
    ctx.fillStyle = '#3c1e15';
    ctx.fillRect(x - 59, top, 118, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x - 59, top, 118, 4);
    ctx.strokeStyle = 'rgba(20,10,6,0.7)';
    ctx.lineWidth = 3;
    for (const dx of [-40, 0, 40]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, top);
      ctx.lineTo(x + dx - 6, top - 26);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#4a4f57';
    ctx.fillRect(x - 59, top, 118, 12);
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.arc(x + i * 22, top + 24, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + i * 22 - 2, top + 10, 4, 8);
    }
  }
}

function drawOven(ctx, oven, sx, time) {
  const { groundY } = FIELD;
  const x = sx;
  // Flame first, behind the oven's top edge.
  if (oven.phase === 'flame') {
    const flick = Math.sin(time * 34 + oven.worldX) * 6;
    const layers = [
      ['#e85d26', 84, 36],
      ['#f28c3c', 62, 27],
      ['#ffd678', 40, 18],
    ];
    for (const [color, h, w] of layers) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - w, groundY - 92);
      ctx.quadraticCurveTo(x - w * 0.4, groundY - 92 - h * 0.6, x + flick * 0.4, groundY - 92 - h);
      ctx.quadraticCurveTo(x + w * 0.4, groundY - 92 - h * 0.6, x + w, groundY - 92);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = '#3a3f46';
  ctx.fillRect(x - 46, groundY - 96, 92, 96);
  ctx.fillStyle = '#4a4f57';
  ctx.fillRect(x - 46, groundY - 96, 92, 12);
  ctx.fillRect(x - 8, groundY - 122, 16, 28);
  // Door with a window; the glow telegraphs the flame.
  const glow = oven.phase === 'flame' ? 1 : oven.phase === 'warn' ? 0.55 + Math.sin(time * 26) * 0.25 : 0.22;
  ctx.fillStyle = '#26262a';
  ctx.fillRect(x - 32, groundY - 74, 64, 52);
  ctx.fillStyle = `rgba(255,${Math.floor(120 + glow * 110)},40,${0.35 + glow * 0.6})`;
  ctx.fillRect(x - 25, groundY - 67, 50, 38);
  ctx.fillStyle = '#1c1c20';
  for (let i = -1; i <= 1; i += 1) ctx.fillRect(x + i * 16 - 2, groundY - 67, 4, 38);
  ctx.fillStyle = '#c9ced6';
  ctx.beginPath();
  ctx.arc(x + 38, groundY - 48, 4, 0, Math.PI * 2);
  ctx.fill();
  if (oven.phase === 'warn') {
    ctx.fillStyle = '#ffd678';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x, groundY - 132);
  }
}

function drawKnife(ctx, knife, sx, time) {
  const { groundY } = FIELD;
  if (knife.state === 'falling') {
    // Ground shadow that grows as the knife nears: the dodge telegraph.
    const closeness = Math.max(0, Math.min(1, knife.y / groundY));
    ctx.fillStyle = `rgba(20,10,5,${0.12 + closeness * 0.25})`;
    ctx.beginPath();
    ctx.ellipse(sx, groundY + 8, 8 + closeness * 18, 4 + closeness * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(sx, knife.y);
  ctx.scale(1.22, 1.22);
  if (knife.state === 'stuck') ctx.rotate(Math.sin(knife.stuckT * 40) * 0.06 * (1 - knife.stuckT));
  // Blade pointing down, handle above.
  ctx.fillStyle = '#d7dce3';
  ctx.beginPath();
  ctx.moveTo(-9, -34);
  ctx.lineTo(9, -34);
  ctx.lineTo(2, -4);
  ctx.lineTo(0, 0);
  ctx.lineTo(-2, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(-6, -32, 4, 24);
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.roundRect(-6, -56, 12, 22, 4);
  ctx.fill();
  ctx.restore();
  void time;
}

function drawCorn(ctx, corn, sx, time) {
  const y = FIELD.groundY - 40 - corn.lift + Math.sin(time * 2.4 + corn.bobSeed) * 4;
  ctx.save();
  ctx.translate(sx, y);
  ctx.fillStyle = '#5d7a2e';
  ctx.beginPath();
  ctx.ellipse(-9, 10, 5, 13, -0.5, 0, Math.PI * 2);
  ctx.ellipse(9, 10, 5, 13, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(176,116,20,0.55)';
  for (let row = -2; row <= 2; row += 1) {
    for (let col = -1; col <= 1; col += 1) {
      ctx.beginPath();
      ctx.arc(col * 6, row * 6.4, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBale(ctx, bale, sx, rustling) {
  const { groundY } = FIELD;
  ctx.save();
  ctx.translate(sx, groundY);
  if (rustling) ctx.rotate(Math.sin(rustling * 30) * 0.01);
  ctx.fillStyle = '#d9a84e';
  ctx.beginPath();
  ctx.roundRect(-48, -64, 96, 64, 12);
  ctx.fill();
  ctx.strokeStyle = '#b5853a';
  ctx.lineWidth = 3;
  for (const dx of [-30, -10, 12, 32]) {
    ctx.beginPath();
    ctx.moveTo(dx, -62);
    ctx.quadraticCurveTo(dx + 5, -32, dx, -3);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8a6a35';
  ctx.beginPath();
  ctx.arc(-18, -32, 12, 0.4, Math.PI * 1.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(20, -30, 10, Math.PI * 0.9, Math.PI * 2.4);
  ctx.stroke();
  ctx.strokeStyle = '#a63d2a';
  ctx.lineWidth = 5;
  for (const dx of [-24, 22]) {
    ctx.beginPath();
    ctx.moveTo(dx, -64);
    ctx.lineTo(dx, 0);
    ctx.stroke();
  }
  ctx.restore();
  if (rustling) {
    // A fan of banded tail feathers pokes out of the bale top: the giveaway.
    const sway = Math.sin(rustling * 30) * 0.045;
    ctx.save();
    ctx.translate(sx + 14, groundY - 54);
    const halfW = (t) => 6.2 * Math.sin(Math.PI * (0.22 + 0.78 * t)) * (1 - 0.18 * t);
    const bands = [
      [0, 0.52, '#96622c'],
      [0.52, 0.72, '#e8cf9f'],
      [0.72, 1, '#3a2415'],
    ];
    [-0.58, -0.29, 0, 0.29, 0.58].forEach((angle, i) => {
      const len = 40 - Math.abs(i - 2) * 5;
      ctx.save();
      ctx.rotate(angle + sway * (i - 2));
      for (const [t0, t1, color] of bands) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-halfW(t0), -len * t0);
        ctx.lineTo(-halfW(t1), -len * t1);
        ctx.lineTo(halfW(t1), -len * t1);
        ctx.lineTo(halfW(t0), -len * t0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(58,36,21,0.7)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -len);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
    // Straw wisps kicked up around the fan.
    ctx.strokeStyle = '#e8c56a';
    ctx.lineWidth = 2.4;
    for (const [dx, tilt] of [[-16, -0.5], [34, 0.4], [44, 0.8]]) {
      ctx.beginPath();
      ctx.moveTo(sx + dx, groundY - 60);
      ctx.quadraticCurveTo(sx + dx + tilt * 8, groundY - 74, sx + dx + tilt * 16, groundY - 84);
      ctx.stroke();
    }
  }
}

/** Draw every entity in view: bales, ovens, obstacles, corn, knives, then popups. */
export function drawEntities(ctx, state, cameraX) {
  const { entities, time } = state;
  const inView = (worldX, pad = 120) => worldX - cameraX > -pad && worldX - cameraX < FIELD.width + pad;
  for (const bale of entities.bales) if (inView(bale.worldX)) drawBale(ctx, bale, bale.worldX - cameraX, state.turkey.hidden && state.turkey.bale === bale ? time : 0);
  for (const oven of entities.ovens) if (inView(oven.worldX)) drawOven(ctx, oven, oven.worldX - cameraX, time);
  for (const o of entities.obstacles) {
    if (!inView(o.worldX)) continue;
    const x = o.worldX - cameraX;
    if (o.kind === 'fence') drawFence(ctx, x);
    else if (o.kind === 'crate') drawCrate(ctx, x);
    else if (o.kind === 'pitchfork') drawPitchforkObstacle(ctx, x);
    else drawLowbar(ctx, x, o.kind);
  }
  for (const corn of entities.corns) if (!corn.taken && inView(corn.worldX, 60)) drawCorn(ctx, corn, corn.worldX - cameraX, time);
  for (const knife of entities.knives) if (knife.state !== 'gone' && inView(knife.worldX, 60)) drawKnife(ctx, knife, knife.worldX - cameraX, time);
  // Popups last, floating up and fading.
  ctx.textAlign = 'center';
  for (const p of entities.popups) {
    if (!inView(p.worldX, 60)) continue;
    const rise = p.t * 44;
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.font = 'bold 21px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(43,26,18,0.85)';
    const x = p.worldX - cameraX;
    const y = p.y - rise;
    ctx.strokeText(p.text, x, y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, x, y);
    ctx.globalAlpha = 1;
  }
}
