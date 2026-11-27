// The heads-up display: score, distance with a stage progress bar, and the turkey's
// lives, on a translucent band that reads over every stage. Stage changes get a banner
// that sweeps in, holds, and fades.

import { ESCAPE_METERS, FIELD, LIVES, PALETTE, STAGE_ENDS, STAGE_NAMES } from './config.js';
import { drawLifeIcon } from './turkey.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(30,17,10,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
}

export function drawHud(ctx, state) {
  const { width } = FIELD;
  // Score, top left.
  panel(ctx, 14, 12, 218, 46);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SCORE', 28, 35);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = 'bold 24px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(String(Math.floor(state.score)).padStart(6, '0'), 104, 36);

  // Distance and the road to freedom, top centre.
  panel(ctx, width / 2 - 190, 12, 380, 46);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = 'bold 22px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(state.distance)} m`, width / 2 - 108, 36);
  const barX = width / 2 - 30;
  const barW = 196;
  ctx.fillStyle = 'rgba(255,246,224,0.25)';
  ctx.beginPath();
  ctx.roundRect(barX, 27, barW, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.roundRect(barX, 27, Math.max(6, (barW * Math.min(1, state.distance / ESCAPE_METERS))), 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.paper;
  for (const end of STAGE_ENDS.slice(0, 2)) {
    ctx.fillRect(barX + (barW * end) / ESCAPE_METERS - 1, 24, 2, 18);
  }
  ctx.font = 'bold 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('FREEDOM', barX + barW - 24, 50);

  // Lives, top right, as little turkey heads.
  panel(ctx, width - 196, 12, 182, 46);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', width - 182, 35);
  for (let i = 0; i < LIVES; i += 1) {
    drawLifeIcon(ctx, width - 116 + i * 36, 35, i >= state.lives);
  }

  // The stage banner, while a stage change is fresh.
  if (state.stageBanner > 0) {
    const t = state.stageBanner;
    const alpha = Math.min(1, t / 0.4, (2.4 - t) / 0.5 + 0.2);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = 'rgba(30,17,10,0.6)';
    ctx.fillRect(0, 108, width, 64);
    ctx.fillStyle = PALETTE.paper;
    ctx.font = 'bold 34px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(STAGE_NAMES[state.stage], width / 2, 141);
    ctx.restore();
  }
}
