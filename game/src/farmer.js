// The farmer: overalls, a plaid shirt, a straw hat and a pitchfork, drawn with canvas
// shapes. His pose tells his state at a glance — running flat out in a chase, standing
// and peering about in a search, crouched ready beside a hay bale when he has the turkey
// cornered. His speech bubble carries the comic beat of each state.

export const FARMER_STATES = { CHASE: 'chase', SEARCH: 'search', CORNER: 'corner', GONE: 'gone', AWAY: 'away' };

/** The line the farmer says in each state; searches and corners rotate through a few. */
export const FARMER_LINES = {
  chase: ['Gobble back here!', 'You ARE the dinner!', 'Hold still, bird!'],
  search: ['Where did it go?', 'Hmm... feathers...', 'Come out, come out...'],
  cornerWatch: ['I know you are in there...', 'No rush. I can wait.'],
  cornerAway: ['What was that noise?'],
  spotted: ['There you are!'],
  tripped: ['Oof! My back!'],
  gaveUp: ['Bah. Store-bought it is.'],
};

/** A rounded speech bubble with a tail, drawn above (x, y); returns nothing. */
export function drawSpeechBubble(ctx, x, y, text) {
  ctx.save();
  ctx.font = 'bold 17px "Trebuchet MS", "Segoe UI", sans-serif';
  const w = ctx.measureText(text).width + 26;
  const h = 34;
  const bx = Math.max(8, Math.min(1280 - w - 8, x - w / 2));
  const by = y - h;
  ctx.fillStyle = 'rgba(255,246,224,0.96)';
  ctx.strokeStyle = '#2b1a12';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 7, by + h - 2);
  ctx.lineTo(x + 7, by + h - 2);
  ctx.lineTo(x, by + h + 12);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,246,224,0.96)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 7, by + h - 1);
  ctx.lineTo(x, by + h + 12);
  ctx.lineTo(x + 7, by + h - 1);
  ctx.stroke();
  ctx.fillStyle = '#2b1a12';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w / 2, by + h / 2 + 1);
  ctx.restore();
}

/**
 * Draw the farmer with his feet at (x, feetY). opts: { phase } run cycle, { facing }
 * 1 right / -1 left, { crouched } the corner pose, { tripped } flat on his back,
 * { bubble } text or null.
 */
export function drawFarmer(ctx, x, feetY, opts = {}) {
  const phase = opts.phase ?? 0;
  const facing = opts.facing ?? 1;
  const crouched = opts.crouched === true;
  const tripped = opts.tripped === true;

  ctx.save();
  ctx.translate(x, feetY);
  if (tripped) {
    ctx.rotate(-Math.PI / 2.15);
    ctx.translate(0, 6);
  }
  ctx.scale(facing, 1);

  const hipY = crouched ? -52 : -62;
  const running = !crouched && !tripped;

  // Legs in overalls, boots at the ends; the run cycle swings them opposite.
  ctx.lineCap = 'round';
  for (const side of [0, 1]) {
    const swing = running ? Math.sin(phase + side * Math.PI) * 15 : side === 0 ? -6 : 8;
    const lift = running ? Math.max(0, Math.sin(phase + side * Math.PI + 0.5)) * 8 : 0;
    ctx.strokeStyle = '#33549e';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(side === 0 ? -7 : 7, hipY);
    ctx.lineTo((side === 0 ? -7 : 7) + swing * 0.5, (hipY + 0) / 2 - 6);
    ctx.lineTo((side === 0 ? -7 : 7) + swing, -lift - 8);
    ctx.stroke();
    ctx.strokeStyle = '#26221f';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo((side === 0 ? -7 : 7) + swing, -lift - 6);
    ctx.lineTo((side === 0 ? -7 : 7) + swing + 9, -lift - 2);
    ctx.stroke();
  }

  // Torso: plaid shirt under a blue overall bib.
  const shoulderY = hipY - (crouched ? 34 : 42);
  ctx.fillStyle = '#b03a30';
  ctx.beginPath();
  ctx.roundRect(-19, shoulderY, 38, hipY - shoulderY + 8, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,10,10,0.45)';
  ctx.lineWidth = 3;
  for (const dx of [-9, 0, 9]) {
    ctx.beginPath();
    ctx.moveTo(dx, shoulderY + 2);
    ctx.lineTo(dx, hipY + 6);
    ctx.stroke();
  }
  ctx.fillStyle = '#33549e';
  ctx.beginPath();
  ctx.roundRect(-13, shoulderY + 16, 26, hipY - shoulderY + 8, 4);
  ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.arc(-7, shoulderY + 26, 2.6, 0, Math.PI * 2);
  ctx.arc(7, shoulderY + 26, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Back arm pumps; the front arm holds the pitchfork up.
  ctx.strokeStyle = '#b03a30';
  ctx.lineWidth = 10;
  const pump = running ? Math.sin(phase + Math.PI) * 12 : 4;
  ctx.beginPath();
  ctx.moveTo(-14, shoulderY + 8);
  ctx.lineTo(-24, shoulderY + 26 + pump * 0.3);
  ctx.lineTo(-18, shoulderY + 40 + pump * 0.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, shoulderY + 8);
  ctx.lineTo(28, shoulderY + 22);
  ctx.stroke();
  // Pitchfork: handle and three prongs, tilted forward as he runs.
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(28, shoulderY + 22);
  ctx.lineTo(52, shoulderY - 16);
  ctx.stroke();
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 4;
  for (const off of [-8, 0, 8]) {
    ctx.beginPath();
    ctx.moveTo(52 + off * 0.4, shoulderY - 16 + Math.abs(off) * 0.4);
    ctx.lineTo(58 + off, shoulderY - 34 + Math.abs(off) * 0.4);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(44, shoulderY - 20);
  ctx.lineTo(60, shoulderY - 24);
  ctx.stroke();

  // Head with a straw hat; the brow does the acting.
  const headY = shoulderY - 14;
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.arc(2, headY, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98d5f';
  ctx.beginPath();
  ctx.arc(13, headY + 3, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(2, headY - 10, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, headY - 15, 12, 8, 0, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#2b1a12';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  if (opts.state === 'search') {
    ctx.moveTo(2, headY - 6);
    ctx.lineTo(9, headY - 8);
  } else {
    ctx.moveTo(2, headY - 3);
    ctx.lineTo(10, headY - 6);
  }
  ctx.stroke();
  ctx.fillStyle = '#221610';
  ctx.beginPath();
  ctx.arc(7, headY, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  if (opts.bubble) drawSpeechBubble(ctx, x, feetY - (crouched ? 128 : 148), opts.bubble);
}
