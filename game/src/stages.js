// The three stages of the escape — a dawn farmyard, a barn interior and the Thanksgiving
// kitchen — drawn procedurally on the canvas. Scenery is placed from integer hashes of
// world segments, so it is stable as the camera moves and identical on every visit.
// Stage changes happen through doorways standing in the world at each boundary.

import { FIELD, PALETTE, PX_PER_METER, START_X, STAGE_ENDS } from './config.js';
import { hash01 } from './random.js';

export const STAGE_FARMYARD = 0;
export const STAGE_BARN = 1;
export const STAGE_KITCHEN = 2;

/** Which stage a distance in metres is in: 0 farmyard, 1 barn, 2 kitchen. */
export function stageIndexAt(meters) {
  if (meters < STAGE_ENDS[0]) return STAGE_FARMYARD;
  if (meters < STAGE_ENDS[1]) return STAGE_BARN;
  return STAGE_KITCHEN;
}

function segmentX(cameraX, factor, spacing) {
  const offset = cameraX * factor;
  return { first: Math.floor(offset / spacing), start: -((offset % spacing) + spacing) % spacing };
}

/** The farmyard at dawn: gradient sky, a low sun, hill layers, a fence line, dirt ground. */
function drawFarmyard(ctx, cameraX, time, sunset) {
  const { width, height, groundY } = FIELD;
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, sunset ? '#2c2148' : PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, groundY);

  // The sun, low and large, drifting very slowly against the run.
  const sunX = width * 0.78 - (cameraX * 0.02) % 60;
  const sunY = groundY - (sunset ? 150 : 190);
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(0.35, 'rgba(242,166,90,0.35)');
  glow.addColorStop(1, 'rgba(242,166,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunset ? 64 : 52, 0, Math.PI * 2);
  ctx.fill();

  // Two hill layers and a far tree line, all parallaxed.
  ctx.fillStyle = '#6d3b4a';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= width; x += 32) {
    const n = Math.floor((x + cameraX * 0.15) / 32);
    ctx.lineTo(x, groundY - 120 - Math.sin(n * 1.7) * 26 - hash01(n) * 18);
  }
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4c2c3a';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= width; x += 32) {
    const n = Math.floor((x + cameraX * 0.3) / 32);
    ctx.lineTo(x, groundY - 58 - Math.sin(n * 2.3 + 1) * 16 - hash01(n + 900) * 12);
  }
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();

  // A split-rail fence running the whole yard.
  const fence = segmentX(cameraX, 0.55, 92);
  ctx.strokeStyle = '#4a2c1c';
  ctx.lineWidth = 7;
  for (let i = -1; i < 16; i += 1) {
    const x = fence.start + i * 92;
    ctx.beginPath();
    ctx.moveTo(x, groundY - 64);
    ctx.lineTo(x + 4, groundY);
    ctx.stroke();
  }
  ctx.lineWidth = 6;
  for (const railY of [groundY - 52, groundY - 26]) {
    ctx.beginPath();
    ctx.moveTo(0, railY);
    ctx.lineTo(width, railY + 3);
    ctx.stroke();
  }

  // Ground: a dirt track with a grass lip and scattered stones, tufts and pumpkins.
  ctx.fillStyle = PALETTE.dirt;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = PALETTE.moss;
  ctx.fillRect(0, groundY, width, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, groundY + 10, width, 5);
  const decor = segmentX(cameraX, 1, 128);
  for (let i = -1; i < 12; i += 1) {
    const seg = decor.first + i;
    const x = decor.start + i * 128;
    const r = hash01(seg * 7 + 1);
    if (r < 0.4) {
      ctx.strokeStyle = '#617c33';
      ctx.lineWidth = 3;
      for (let b = -2; b <= 2; b += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 30 + b * 5, groundY + 4);
        ctx.quadraticCurveTo(x + 30 + b * 8, groundY - 12, x + 30 + b * 11, groundY - 18 - hash01(seg + b) * 8);
        ctx.stroke();
      }
    } else if (r < 0.55) {
      ctx.fillStyle = '#c96f2e';
      ctx.beginPath();
      ctx.ellipse(x + 84, groundY + 26, 17, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#617c33';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 84, groundY + 15);
      ctx.quadraticCurveTo(x + 88, groundY + 6, x + 94, groundY + 5);
      ctx.stroke();
    } else if (r < 0.75) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.ellipse(x + 60, groundY + 44, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  void time;
}

/** The barn: plank walls, a hay loft, hanging tools and shafts of window light. */
function drawBarn(ctx, cameraX) {
  const { width, height, groundY } = FIELD;
  ctx.fillStyle = PALETTE.barnWall;
  ctx.fillRect(0, 0, width, groundY);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let x = -((cameraX % 86) + 86) % 86; x < width; x += 86) ctx.fillRect(x, 0, 3, groundY);
  // The loft band and its hay.
  ctx.fillStyle = PALETTE.barnDark;
  ctx.fillRect(0, 0, width, 118);
  ctx.fillStyle = '#8a6a35';
  for (let x = -((cameraX * 0.9 % 64) + 64) % 64; x < width; x += 64) {
    ctx.beginPath();
    ctx.ellipse(x + 32, 116, 36, 13, 0, 0, Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = '#2c170e';
  ctx.fillRect(0, 118, width, 10);
  // Window light shafts.
  const win = segmentX(cameraX, 0.8, 430);
  for (let i = -1; i < 5; i += 1) {
    const seg = win.first + i;
    const x = win.start + i * 430 + hash01(seg) * 60;
    ctx.fillStyle = '#d8b06a';
    ctx.fillRect(x, 44, 74, 96);
    ctx.strokeStyle = '#2c170e';
    ctx.lineWidth = 6;
    ctx.strokeRect(x, 44, 74, 96);
    ctx.beginPath();
    ctx.moveTo(x + 37, 44);
    ctx.lineTo(x + 37, 140);
    ctx.moveTo(x, 92);
    ctx.lineTo(x + 74, 92);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,150,0.13)';
    ctx.beginPath();
    ctx.moveTo(x + 6, 140);
    ctx.lineTo(x + 68, 140);
    ctx.lineTo(x + 150, groundY);
    ctx.lineTo(x + 40, groundY);
    ctx.closePath();
    ctx.fill();
  }
  // Hanging tool silhouettes along the wall.
  const tools = segmentX(cameraX, 0.92, 260);
  ctx.strokeStyle = 'rgba(20,10,6,0.55)';
  ctx.fillStyle = 'rgba(20,10,6,0.55)';
  ctx.lineWidth = 5;
  for (let i = -1; i < 7; i += 1) {
    const seg = tools.first + i;
    const x = tools.start + i * 260 + 40 + hash01(seg * 3) * 90;
    const kind = Math.floor(hash01(seg * 11) * 3);
    ctx.beginPath();
    ctx.moveTo(x, 150);
    ctx.lineTo(x, 168);
    ctx.stroke();
    if (kind === 0) {
      ctx.fillRect(x - 4, 168, 8, 62);
      for (let p = -1; p <= 1; p += 1) {
        ctx.beginPath();
        ctx.moveTo(x + p * 9, 230);
        ctx.lineTo(x + p * 9, 252);
        ctx.stroke();
      }
    } else if (kind === 1) {
      ctx.beginPath();
      ctx.arc(x, 196, 24, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(x, 200, 10, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Straw floor.
  ctx.fillStyle = '#77572c';
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = '#8a6a35';
  ctx.fillRect(0, groundY, width, 8);
  ctx.strokeStyle = 'rgba(240,210,130,0.5)';
  ctx.lineWidth = 2;
  const straw = segmentX(cameraX, 1, 46);
  for (let i = -1; i < 30; i += 1) {
    const seg = straw.first + i;
    const x = straw.start + i * 46 + hash01(seg) * 20;
    const y = groundY + 18 + hash01(seg * 5) * 66;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 14 + hash01(seg * 9) * 12, y + 3);
    ctx.stroke();
  }
}

/**
 * The kitchen's dressing, drawn over the tiles: bunting swagged along the ceiling,
 * pendant lamps, a high shelf of preserves and plates, a row of decorative wall
 * plates and a low spice shelf with a herb bundle. Everything is placed from
 * segment hashes, like the rest of the scenery, so it is stable as the camera moves.
 */
function drawKitchenDressing(ctx, cameraX) {
  const { width } = FIELD;
  // Bunting: autumn flags on a swagged string along the very top.
  const bunt = segmentX(cameraX, 0.92, 640);
  const flagColors = [PALETTE.rust, PALETTE.amber, PALETTE.moss, PALETTE.gold];
  ctx.strokeStyle = 'rgba(60,40,25,0.65)';
  ctx.lineWidth = 2.5;
  for (let i = -1; i < 4; i += 1) {
    const x0 = bunt.start + i * 640;
    ctx.beginPath();
    ctx.moveTo(x0, 4);
    ctx.quadraticCurveTo(x0 + 320, 58, x0 + 640, 4);
    ctx.stroke();
    for (let f = 0; f < 8; f += 1) {
      const t = (f + 0.5) / 8;
      const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + 320) + t * t * (x0 + 640);
      const py = 2 * (1 - t) * t * 54 + 4;
      ctx.fillStyle = flagColors[((f + i) % 4 + 4) % 4];
      ctx.beginPath();
      ctx.moveTo(px - 13, py);
      ctx.lineTo(px + 13, py);
      ctx.lineTo(px, py + 30);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Pendant lamps: a cord, a rust shade and a pool of warm light.
  const lamps = segmentX(cameraX, 0.9, 470);
  for (let i = -1; i < 5; i += 1) {
    const x = lamps.start + i * 470 + 120 + hash01(lamps.first + i) * 60;
    const glow = ctx.createRadialGradient(x, 108, 8, x, 108, 120);
    glow.addColorStop(0, 'rgba(255,205,110,0.20)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 120, 0, 240, 228);
    ctx.strokeStyle = 'rgba(43,26,18,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 56);
    ctx.stroke();
    ctx.fillStyle = PALETTE.rust;
    ctx.beginPath();
    ctx.moveTo(x - 34, 84);
    ctx.lineTo(x - 12, 54);
    ctx.lineTo(x + 12, 54);
    ctx.lineTo(x + 34, 84);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd678';
    ctx.beginPath();
    ctx.ellipse(x, 86, 15, 5, 0, 0, Math.PI);
    ctx.fill();
  }
  // A high shelf of preserves, bottles and stacked plates.
  const shelf = segmentX(cameraX, 0.88, 520);
  for (let i = -1; i < 4; i += 1) {
    const seg = shelf.first + i;
    const x = shelf.start + i * 520 + 40 + hash01(seg * 3) * 70;
    // The jars and plates sit on the board at y=178.
    let ix = x + 8;
    const items = Math.floor(hash01(seg * 17) * 3);
    for (let j = 0; j < 4; j += 1) {
      const kind = (items + j) % 4;
      if (kind === 0) {
        // A preserve jar: glass, coloured fruit, a gingham lid.
        const jw = 30;
        const jh = 40 + hash01(seg * 23 + j) * 12;
        ctx.fillStyle = ['#a63d2a', '#7a8c2e', '#d98a2b'][Math.floor(hash01(seg * 29 + j) * 3)];
        ctx.fillRect(ix + 3, 178 - jh + 10, jw - 6, jh - 10);
        ctx.fillStyle = 'rgba(235,240,235,0.45)';
        ctx.fillRect(ix, 178 - jh, jw, jh);
        ctx.fillStyle = '#b5533c';
        ctx.fillRect(ix - 2, 178 - jh - 7, jw + 4, 8);
        ix += jw + 12;
      } else if (kind === 1) {
        // A stack of plates, seen edge-on.
        for (let p = 0; p < 4; p += 1) {
          ctx.fillStyle = p % 2 ? '#fff6e0' : '#e8dcc3';
          ctx.beginPath();
          ctx.ellipse(ix + 22, 172 - p * 6, 22, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ix += 56;
      } else if (kind === 2) {
        // A tall bottle.
        ctx.fillStyle = '#4c5e3a';
        ctx.fillRect(ix + 6, 178 - 52, 16, 52);
        ctx.fillRect(ix + 10, 178 - 62, 8, 12);
        ctx.fillStyle = '#d9c9a3';
        ctx.fillRect(ix + 8, 178 - 40, 12, 16);
        ix += 40;
      } else {
        // A small pumpkin keeping the shelf seasonal.
        ctx.fillStyle = '#c96f2e';
        ctx.beginPath();
        ctx.ellipse(ix + 17, 166, 17, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,60,20,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ix + 17, 155);
        ctx.lineTo(ix + 17, 177);
        ctx.stroke();
        ctx.fillStyle = '#556b2f';
        ctx.fillRect(ix + 15, 150, 4, 7);
        ix += 46;
      }
    }
    ctx.fillStyle = '#8a6844';
    ctx.fillRect(x, 178, 300, 11);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 186, 300, 3);
    ctx.fillStyle = '#6e5136';
    for (const bx of [x + 18, x + 268]) {
      ctx.beginPath();
      ctx.moveTo(bx, 189);
      ctx.lineTo(bx + 14, 189);
      ctx.lineTo(bx, 205);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Decorative plates on the mid wall.
  const plates = segmentX(cameraX, 0.92, 300);
  for (let i = -1; i < 6; i += 1) {
    const seg = plates.first + i;
    const x = plates.start + i * 300 + 60 + hash01(seg * 7) * 90;
    const y = 396 + hash01(seg * 11) * 22;
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    ctx.arc(x, y, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hash01(seg * 13) < 0.5 ? PALETTE.rust : PALETTE.kitchenAccent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // A low spice shelf with small jars, and a herb bundle hanging from it.
  const spice = segmentX(cameraX, 0.9, 610);
  for (let i = -1; i < 4; i += 1) {
    const seg = spice.first + i;
    const x = spice.start + i * 610 + 70 + hash01(seg * 19) * 80;
    const fills = ['#a63d2a', '#d98a2b', '#7a8c2e', '#8a5a30', '#c9a227'];
    for (let j = 0; j < 5; j += 1) {
      const jx = x + j * 34;
      ctx.fillStyle = fills[Math.floor(hash01(seg * 31 + j * 3) * 5)];
      ctx.fillRect(jx + 2, 436, 22, 18);
      ctx.fillStyle = 'rgba(235,240,235,0.5)';
      ctx.fillRect(jx, 430, 26, 24);
      ctx.fillStyle = '#6e5136';
      ctx.fillRect(jx - 1, 424, 28, 7);
    }
    ctx.fillStyle = '#8a6844';
    ctx.fillRect(x - 8, 454, 196, 9);
    if (hash01(seg * 37) < 0.6) {
      // A hanging herb bundle: stems up, leaves down.
      const hx = x + 168;
      ctx.strokeStyle = '#7a6a35';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hx, 463);
      ctx.lineTo(hx, 478);
      ctx.stroke();
      ctx.fillStyle = '#5d7a2e';
      for (const [dx, dy, r] of [[-9, 486, 8], [0, 492, 9], [9, 486, 8], [-4, 498, 7], [5, 499, 7]]) {
        ctx.beginPath();
        ctx.ellipse(hx + dx, dy, r, r * 1.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  void width;
}

/** The kitchen: cream tiles, a dressed wall — bunting, lamps, shelves, plates and a
 * hanging rail of pans — a counter line and a chequered floor. */
function drawKitchen(ctx, cameraX) {
  const { width, height, groundY } = FIELD;
  ctx.fillStyle = PALETTE.kitchenWall;
  ctx.fillRect(0, 0, width, groundY);
  // A faint per-tile tint, so the big tiled wall never reads as one flat sheet.
  const tileX = -((cameraX * 0.85 % 64) + 64) % 64;
  const col0 = Math.floor((cameraX * 0.85) / 64);
  for (let cx = tileX, col = col0; cx < width; cx += 64, col += 1) {
    for (let row = 0; row * 64 < groundY; row += 1) {
      const h = hash01(col * 31 + row * 57 + 5);
      if (h < 0.15) {
        ctx.fillStyle = h < 0.075 ? 'rgba(190,150,90,0.10)' : 'rgba(63,125,116,0.09)';
        ctx.fillRect(cx, row * 64, 64, 64);
      }
    }
  }
  // Tile grid with a teal accent row.
  ctx.strokeStyle = 'rgba(90,70,40,0.18)';
  ctx.lineWidth = 2;
  for (let x = tileX; x < width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, groundY);
    ctx.stroke();
  }
  for (let y = 0; y < groundY; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.kitchenAccent;
  ctx.fillRect(0, 252, width, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, 252, width, 4);
  // The dressed wall: bunting, lamps, shelves and plates over the tiles.
  drawKitchenDressing(ctx, cameraX);
  // A window with the evening outside.
  const win = segmentX(cameraX, 0.85, 560);
  for (let i = -1; i < 4; i += 1) {
    const x = win.start + i * 560 + 90;
    const grad = ctx.createLinearGradient(0, 40, 0, 190);
    grad.addColorStop(0, '#2c3a5e');
    grad.addColorStop(1, '#7a4a6e');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 40, 120, 150);
    ctx.fillStyle = '#f6e7c8';
    ctx.beginPath();
    ctx.arc(x + 88, 74, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6e5136';
    ctx.lineWidth = 7;
    ctx.strokeRect(x, 40, 120, 150);
    ctx.beginPath();
    ctx.moveTo(x + 60, 40);
    ctx.lineTo(x + 60, 190);
    ctx.moveTo(x, 115);
    ctx.lineTo(x + 120, 115);
    ctx.stroke();
  }
  // Hanging pans, a copper pot and ladles on the rail under the accent band.
  const pans = segmentX(cameraX, 0.95, 210);
  for (let i = -1; i < 8; i += 1) {
    const seg = pans.first + i;
    const x = pans.start + i * 210 + 30 + hash01(seg * 13) * 80;
    const kind = Math.floor(hash01(seg * 7) * 3);
    // The hook from the rail.
    ctx.strokeStyle = 'rgba(60,50,40,0.8)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x, 286);
    ctx.lineTo(x, 304);
    ctx.stroke();
    if (kind === 0) {
      // A steel frying pan with a rim highlight and a short handle.
      ctx.fillStyle = '#454a51';
      ctx.fillRect(x - 3, 302, 6, 12);
      ctx.fillStyle = '#5d646d';
      ctx.beginPath();
      ctx.arc(x, 332, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#79828c';
      ctx.beginPath();
      ctx.arc(x, 332, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(x - 6, 326, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 1) {
      // A copper pot with a lid and knob.
      ctx.fillStyle = '#a8662f';
      ctx.fillRect(x - 27, 310, 54, 36);
      ctx.fillStyle = '#c07f3e';
      ctx.fillRect(x - 27, 310, 54, 9);
      ctx.beginPath();
      ctx.ellipse(x, 310, 29, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6e4517';
      ctx.beginPath();
      ctx.arc(x, 304, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a5426';
      ctx.lineWidth = 4;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(x + s * 30, 324, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // A ladle: a long handle and a round steel bowl.
      ctx.fillStyle = '#79828c';
      ctx.fillRect(x - 2, 302, 4, 22);
      ctx.beginPath();
      ctx.ellipse(x, 334, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(x - 4, 328, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The counter band the ovens sit against: paneled cabinet fronts with knobs,
  // and a chequered towel hanging from the counter edge here and there.
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(0, groundY - 96, width, 96);
  ctx.fillStyle = '#a37c50';
  ctx.fillRect(0, groundY - 96, width, 10);
  const cabOff = -((cameraX % 120) + 120) % 120;
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let x = cabOff; x < width; x += 120) ctx.fillRect(x, groundY - 86, 3, 86);
  ctx.strokeStyle = 'rgba(43,26,18,0.35)';
  ctx.lineWidth = 3;
  for (let x = cabOff, n = 0; x < width; x += 120, n += 1) {
    ctx.strokeRect(x + 12, groundY - 74, 96, 58);
    ctx.fillStyle = '#d9c9a3';
    ctx.beginPath();
    ctx.arc(x + 96, groundY - 45, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (hash01(Math.floor(cameraX / 120) + n * 7 + 2) < 0.3) {
      // A hanging towel: white with a rust stripe, over the counter edge.
      ctx.fillStyle = '#f3ead2';
      ctx.fillRect(x + 34, groundY - 96, 30, 44);
      ctx.fillStyle = PALETTE.rust;
      ctx.fillRect(x + 34, groundY - 62, 30, 6);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x + 47, groundY - 96, 3, 44);
    }
  }
  // Chequered floor.
  const sq = 48;
  const off = -((cameraX % (sq * 2)) + sq * 2) % (sq * 2);
  for (let row = 0; row < 2; row += 1) {
    for (let x = off - sq * 2; x < width + sq; x += sq) {
      const dark = ((x - off) / sq + row) % 2 === 0;
      ctx.fillStyle = dark ? '#8c4a3a' : '#e8d3ac';
      ctx.fillRect(x, groundY + row * sq, sq, sq);
    }
  }
}

/** The doorway standing at a stage boundary: walking through it changes the world. */
function drawDoorway(ctx, worldX, cameraX, kind) {
  const x = worldX - cameraX;
  const { groundY } = FIELD;
  if (x < -220 || x > FIELD.width + 60) return;
  ctx.fillStyle = kind === STAGE_BARN ? '#2c170e' : '#4c3a28';
  ctx.fillRect(x - 16, groundY - 300, 150, 300);
  ctx.fillStyle = kind === STAGE_BARN ? '#170b06' : '#241a10';
  ctx.fillRect(x + 2, groundY - 282, 114, 282);
  ctx.fillStyle = '#6e5136';
  ctx.fillRect(x - 24, groundY - 316, 166, 20);
  // A small hanging sign naming what is through the door.
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(x + 8, groundY - 348, 102, 26);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 15px ' + '"Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(kind === STAGE_BARN ? 'THE BARN' : 'KITCHEN', x + 59, groundY - 330);
  ctx.strokeStyle = '#3c2417';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 20, groundY - 316);
  ctx.lineTo(x + 30, groundY - 322);
  ctx.moveTo(x + 98, groundY - 316);
  ctx.lineTo(x + 88, groundY - 322);
  ctx.stroke();
}

/**
 * Draw the whole backdrop for the camera position: the stage the turkey is in, the
 * doorway ahead when a boundary is near, and (in the yard) drifting leaves.
 */
export function drawBackdrop(ctx, cameraX, meters, time, sunset = false) {
  const stage = stageIndexAt(meters);
  if (stage === STAGE_FARMYARD) drawFarmyard(ctx, cameraX, time, sunset);
  else if (stage === STAGE_BARN) drawBarn(ctx, cameraX);
  else drawKitchen(ctx, cameraX);
  drawDoorway(ctx, START_X + STAGE_ENDS[0] * PX_PER_METER, cameraX, STAGE_BARN);
  drawDoorway(ctx, START_X + STAGE_ENDS[1] * PX_PER_METER, cameraX, STAGE_KITCHEN);
  drawAmbient(ctx, stage, time);
}

/** Drifting leaves in the yard, dust motes in the barn, steam wisps in the kitchen. */
function drawAmbient(ctx, stage, time) {
  const { width, height } = FIELD;
  for (let i = 0; i < 16; i += 1) {
    const h1 = hash01(i * 31 + 7);
    const h2 = hash01(i * 57 + 3);
    const h3 = hash01(i * 91 + 11);
    if (stage === STAGE_FARMYARD) {
      const x = ((h1 * (width + 160) - time * (24 + h2 * 30)) % (width + 160) + width + 160) % (width + 160) - 80;
      const y = (h3 * height + time * (16 + h2 * 22)) % height;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * (0.6 + h2) + i);
      ctx.fillStyle = ['#c96f2e', '#e8a33c', '#b5533c'][i % 3];
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (stage === STAGE_BARN) {
      const x = (h1 * width + Math.sin(time * 0.4 + i * 2.1) * 14 + width) % width;
      const y = (h3 * 420 + time * 6) % 460;
      ctx.fillStyle = 'rgba(255,230,170,0.35)';
      ctx.beginPath();
      ctx.arc(x, y, 1.8 + h2 * 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const x = (h1 * width + Math.sin(time * 0.9 + i) * 10 + width) % width;
      const y = 560 - ((h3 * 300 + time * 26) % 320);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.ellipse(x, y, 9 + h2 * 8, 5 + h2 * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
