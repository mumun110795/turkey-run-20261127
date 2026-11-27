// Screen composition: the title, the run itself, the pause veil, and the two endings.
// The world drawing lives in stages.js, hazards.js, turkey.js and farmer.js; this file
// arranges them and draws the words — big autumn lettering for titles, panels for stats.

import { FIELD, PALETTE } from './config.js';
import { drawBackdrop } from './stages.js';
import { drawEntities } from './hazards.js';
import { drawTurkey } from './turkey.js';
import { drawFarmer } from './farmer.js';
import { drawHud } from './hud.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

/** Clickable menu areas on the title screen, in logical coordinates. */
export const TITLE_BUTTONS = {
  start: { x: 470, y: 452, w: 340, h: 58 },
  how: { x: 470, y: 524, w: 340, h: 58 },
};

function bigWord(ctx, text, x, y, size, fill, stroke = '#2b1a12') {
  ctx.font = `900 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = size / 7;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function button(ctx, rect, label, hot) {
  ctx.fillStyle = hot ? '#e8a33c' : 'rgba(30,17,10,0.72)';
  ctx.strokeStyle = PALETTE.paper;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hot ? '#2b1a12' : PALETTE.paper;
  ctx.font = 'bold 24px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
}

function statsPanel(ctx, state, cx, y) {
  const rows = [
    ['Distance', `${Math.floor(state.distance)} m`],
    ['Score', `${Math.floor(state.score)}`],
    ['Corn eaten', `${state.cornEaten}`],
    ['Near misses', `${state.nearMisses}`],
    ['Best score', `${Math.floor(state.best)}`],
  ];
  ctx.fillStyle = 'rgba(30,17,10,0.66)';
  ctx.beginPath();
  ctx.roundRect(cx - 170, y, 340, rows.length * 34 + 22, 12);
  ctx.fill();
  ctx.font = 'bold 20px "Trebuchet MS", "Segoe UI", sans-serif';
  rows.forEach(([label, value], i) => {
    const ry = y + 28 + i * 34;
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'left';
    ctx.fillText(label, cx - 148, ry);
    ctx.fillStyle = PALETTE.paper;
    ctx.textAlign = 'right';
    ctx.fillText(value, cx + 148, ry);
  });
  ctx.textAlign = 'center';
}

function drawTitle(ctx, state, ui) {
  drawBackdrop(ctx, state.cameraX, 0, state.time);
  // The two stars of the show, posed on the yard.
  drawFarmer(ctx, 300, FIELD.groundY, { phase: 0, bubble: 'Dinner time, bird!' });
  drawTurkey(ctx, 925, FIELD.groundY, { phase: state.time * 2, fanSpread: 1 });
  // A bale and a corn trail dress the scene.
  ctx.fillStyle = 'rgba(20,10,5,0.15)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  bigWord(ctx, 'THE GREAT GOBBLE', FIELD.width / 2, 148, 84, PALETTE.gold);
  bigWord(ctx, 'GETAWAY', FIELD.width / 2, 232, 84, PALETTE.amber);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = 'bold 24px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('One turkey. One farmer. One thousand metres to freedom.', FIELD.width / 2, 300);
  ctx.font = '20px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('Outrun the farmer through the farmyard, the barn and the kitchen —', FIELD.width / 2, 356);
  ctx.fillText('dodge the ovens and the carving knives, and do not get caught.', FIELD.width / 2, 384);

  if (ui.showHow) {
    ctx.fillStyle = 'rgba(30,17,10,0.88)';
    ctx.beginPath();
    ctx.roundRect(340, 428, 600, 208, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.paper;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.paper;
    ctx.font = 'bold 20px "Trebuchet MS", "Segoe UI", sans-serif';
    const lines = [
      '← →  set your pace      ↑ / SPACE  jump',
      '↓  duck — or hide in a hay bale',
      'If he sees you dive in, he waits you out:',
      'slip away while he glances aside!',
      'P  pause        Reach 1000 m to escape.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 466 + i * 36));
  } else {
    button(ctx, TITLE_BUTTONS.start, 'START THE RUN', ui.hover === 'start');
    button(ctx, TITLE_BUTTONS.how, 'HOW TO PLAY', ui.hover === 'how');
  }
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 18px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(
    state.best > 0 ? `Best score so far: ${Math.floor(state.best)}` : 'A Thanksgiving escape in three stages',
    FIELD.width / 2,
    664,
  );
}

function drawWorld(ctx, state) {
  drawBackdrop(ctx, state.cameraX, state.distance, state.time);
  drawEntities(ctx, state, state.cameraX);
  const f = state.farmer;
  if (f.state !== 'away') {
    const fx = f.worldX - state.cameraX;
    if (fx > -160 && fx < FIELD.width + 160) {
      drawFarmer(ctx, fx, FIELD.groundY, {
        phase: f.phase,
        facing: f.facing,
        crouched: f.state === 'corner',
        tripped: f.trippedT > 0,
        state: f.state,
        bubble: f.bubbleT > 0 ? f.bubbleText : null,
      });
    }
  }
  const t = state.turkey;
  if (!t.hidden) {
    drawTurkey(ctx, t.worldX - state.cameraX, t.y, {
      phase: t.runPhase,
      airborne: !t.onGround,
      ducking: t.ducking,
      blinkOff: t.invuln > 0 && Math.floor(state.time * 14) % 2 === 0,
    });
  }
  drawHud(ctx, state);
}

function drawCaught(ctx, state) {
  drawBackdrop(ctx, state.cameraX, state.distance, state.time);
  ctx.fillStyle = 'rgba(24,8,6,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // The farmer, triumphant, with the turkey held by its feet.
  drawFarmer(ctx, 430, FIELD.groundY, { phase: 0, bubble: 'Gotcha!' });
  ctx.save();
  ctx.translate(505, FIELD.groundY - 96);
  ctx.rotate(Math.PI * 0.94);
  drawTurkey(ctx, 0, 0, { phase: 0, fanSpread: 0.7 });
  ctx.restore();

  bigWord(ctx, 'CAUGHT!', FIELD.width / 2 + 90, 128, 88, '#e85d26');
  ctx.fillStyle = PALETTE.paper;
  ctx.font = 'bold 23px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    state.caughtBy === 'farmer' ? 'The farmer finally caught up.' : 'Too many close calls out there.',
    FIELD.width / 2 + 90,
    196,
  );
  ctx.font = '20px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('The table was set, the oven was warm...', FIELD.width / 2 + 90, 232);
  statsPanel(ctx, state, FIELD.width / 2 + 90, 268);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 22px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('ENTER — run again      ESC — back to the yard', FIELD.width / 2 + 90, 520);
}

function drawEscaped(ctx, state) {
  drawBackdrop(ctx, state.cameraX, 40, state.time, true);
  // The farmer, tiny and far behind, shakes a fist at the sunset.
  drawFarmer(ctx, 150, FIELD.groundY, { phase: 0, bubble: 'Bah!' });
  drawTurkey(ctx, 700, FIELD.groundY, { phase: state.time * 11, fanSpread: 1 });
  ctx.fillStyle = 'rgba(30,14,8,0.30)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  bigWord(ctx, 'YOU ESCAPED!', FIELD.width / 2, 128, 88, PALETTE.gold);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = 'bold 23px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A thousand metres, and the gate is open.', FIELD.width / 2, 196);
  ctx.font = '20px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('This year, the turkey eats the corn — all of it.', FIELD.width / 2, 232);
  statsPanel(ctx, state, FIELD.width / 2, 268);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 22px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('ENTER — run again      ESC — back to the yard', FIELD.width / 2, 520);
}

/** Draw the current screen of the game. */
export function drawGame(ctx, state, ui) {
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 14;
    ctx.translate((Math.sin(state.time * 61) * s) / 2, (Math.cos(state.time * 53) * s) / 2);
  }
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state, ui);
  else if (state.screen === SCREEN_CAUGHT) drawCaught(ctx, state);
  else if (state.screen === SCREEN_ESCAPED) drawEscaped(ctx, state);
  else {
    drawWorld(ctx, state);
    if (state.screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(24,12,8,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      bigWord(ctx, 'PAUSED', FIELD.width / 2, 320, 64, PALETTE.paper);
      ctx.fillStyle = PALETTE.cream;
      ctx.font = 'bold 21px "Trebuchet MS", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('P or ENTER — back to the run', FIELD.width / 2, 380);
    }
  }
  ctx.restore();
}
