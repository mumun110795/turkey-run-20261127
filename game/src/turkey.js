// The turkey: a round brown bird with a fanned autumn tail, a blue-grey head, a red
// wattle and a scarf that flaps as it runs. Drawn entirely with canvas shapes; the run
// cycle, the duck and the tucked jump pose all come from the same drawing.

const FEATHER_COLORS = ['#8a4b2a', '#c96f2e', '#e8a33c', '#a63d2a', '#d98a3c', '#b5533c', '#8a4b2a'];

/**
 * Draw the turkey with its feet at (x, feetY), facing right.
 * opts: { phase } run-cycle radians, { airborne } legs tucked, { ducking } low pose,
 * { blinkOff } skip this frame (invulnerability flicker), { fanSpread } 0..1 tail fan.
 */
export function drawTurkey(ctx, x, feetY, opts = {}) {
  if (opts.blinkOff) return;
  const phase = opts.phase ?? 0;
  const ducking = opts.ducking === true;
  const airborne = opts.airborne === true;
  const fan = opts.fanSpread ?? 1;

  ctx.save();
  ctx.translate(x, feetY);

  const bodyY = ducking ? -26 : -38;
  const bodyRX = ducking ? 40 : 34;
  const bodyRY = ducking ? 20 : 26;
  const lean = ducking ? 0.1 : 0.04;

  // Legs: two orange sticks working opposite each other; tucked up when airborne.
  ctx.strokeStyle = '#e07b2a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  if (airborne) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 10, -14);
      ctx.lineTo(side * 16, -4);
      ctx.lineTo(side * 24, -5);
      ctx.stroke();
    }
  } else {
    for (const side of [0, 1]) {
      const swing = Math.sin(phase + side * Math.PI) * (ducking ? 8 : 13);
      const lift = Math.max(0, Math.sin(phase + side * Math.PI + 0.6)) * (ducking ? 3 : 7);
      ctx.beginPath();
      ctx.moveTo(side === 0 ? -8 : 10, -16);
      ctx.lineTo(side === 0 ? -8 + swing : 10 + swing, -lift - 1);
      ctx.lineTo(side === 0 ? -4 + swing : 14 + swing, -lift);
      ctx.stroke();
    }
  }

  ctx.rotate(lean);

  // Tail fan: seven feathers fanned behind the body, each with a pale eye spot.
  const fanBase = ducking ? -0.5 : -0.15;
  for (let i = 0; i < FEATHER_COLORS.length; i += 1) {
    const t = FEATHER_COLORS.length === 1 ? 0 : i / (FEATHER_COLORS.length - 1);
    const angle = fanBase - 0.5 + t * 1.15 * fan - (ducking ? 0.25 : 0);
    const length = (ducking ? 40 : 52) * (0.82 + 0.18 * Math.sin(t * Math.PI));
    ctx.save();
    ctx.translate(-bodyRX + 8, bodyY + 4);
    ctx.rotate(angle + Math.PI);
    ctx.fillStyle = FEATHER_COLORS[i];
    ctx.beginPath();
    ctx.ellipse(length / 2, 0, length / 2, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(246,231,200,0.75)';
    ctx.beginPath();
    ctx.ellipse(length * 0.78, 0, 3.6, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body.
  const bodyGrad = ctx.createLinearGradient(0, bodyY - bodyRY, 0, bodyY + bodyRY);
  bodyGrad.addColorStop(0, '#8a5632');
  bodyGrad.addColorStop(1, '#5f3820');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, bodyY, bodyRX, bodyRY, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly sheen.
  ctx.fillStyle = 'rgba(246,231,200,0.16)';
  ctx.beginPath();
  ctx.ellipse(8, bodyY + 6, bodyRX * 0.62, bodyRY * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing, flapping a little when airborne.
  const wingLift = airborne ? Math.sin(phase * 2.2) * 0.35 : Math.sin(phase) * 0.06;
  ctx.save();
  ctx.translate(-2, bodyY + 2);
  ctx.rotate(-0.25 + wingLift);
  ctx.fillStyle = '#6e4525';
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(43,26,18,0.5)';
  ctx.lineWidth = 2;
  for (const dy of [-5, 0, 5]) {
    ctx.beginPath();
    ctx.moveTo(-18, dy);
    ctx.quadraticCurveTo(0, dy + 3, 18, dy);
    ctx.stroke();
  }
  ctx.restore();

  // Neck and head, reaching forward.
  const headX = bodyRX + (ducking ? 16 : 12);
  const headY = bodyY - (ducking ? 8 : 20);
  ctx.strokeStyle = '#9fb2c1';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(bodyRX - 8, bodyY - 6);
  ctx.quadraticCurveTo(bodyRX + 6, bodyY - 14, headX - 4, headY + 6);
  ctx.stroke();
  ctx.fillStyle = '#b8c9d6';
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  // Wattle and snood, the red bits.
  ctx.fillStyle = '#d63c30';
  ctx.beginPath();
  ctx.ellipse(headX + 6, headY + 10, 5, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX + 11, headY - 4, 3, 6, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#f2a03c';
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 3);
  ctx.lineTo(headX + 24, headY + 1);
  ctx.lineTo(headX + 10, headY + 5);
  ctx.closePath();
  ctx.fill();
  // Eye, bright and worried.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(headX + 3, headY - 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#221610';
  ctx.beginPath();
  ctx.arc(headX + 4.5, headY - 4, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // The scarf: a band at the neck and a tail that waves behind with the run.
  ctx.strokeStyle = '#c22f2f';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(bodyRX - 12, bodyY - 12);
  ctx.quadraticCurveTo(bodyRX - 2, bodyY - 6, bodyRX + 4, bodyY - 16);
  ctx.stroke();
  ctx.strokeStyle = '#d63c30';
  ctx.lineWidth = 7;
  ctx.beginPath();
  const wave = Math.sin(phase * 1.4) * 5;
  ctx.moveTo(bodyRX - 12, bodyY - 10);
  ctx.quadraticCurveTo(bodyRX - 26, bodyY - 12 + wave, bodyRX - 40, bodyY - 6 + wave * 1.6);
  ctx.stroke();

  ctx.restore();
}

/** A small turkey-head life icon for the HUD, centred at (x, y). */
export function drawLifeIcon(ctx, x, y, lost) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = lost ? 0.25 : 1;
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.ellipse(-3, 3, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8c9d6';
  ctx.beginPath();
  ctx.arc(9, -3, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a03c';
  ctx.beginPath();
  ctx.moveTo(15, -5);
  ctx.lineTo(24, -2);
  ctx.lineTo(15, 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d63c30';
  ctx.beginPath();
  ctx.ellipse(12, 4, 3, 5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#221610';
  ctx.beginPath();
  ctx.arc(11, -5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
