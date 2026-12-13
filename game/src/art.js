// Lantern Tide — all art is painted in code: layered sky, water, shoreline,
// pier, angler, lanterns and twelve distinct fish silhouettes. No image files.

import { spotById } from './data.js';

export const W = 1280;
export const H = 800;
export const HORIZON = 438;
export const ANGLER = { x: 274, deckY: 512 };
export const ROD_TIP = { x: 428, y: 322 };

function lerp(a, b, t) { return a + (b - a) * t; }
function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(hexA, hexB, t) {
  const a = hexRgb(hexA), b = hexRgb(hexB);
  return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',') + ')';
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { rr };

// Dusk factor 0 (midday) .. 1 (19:00). Drives sky warmth and lantern glow.
export function duskFactor(minutes) {
  const h = minutes / 60;
  if (h < 15) return h < 8 ? 0.35 : 0;
  return Math.min(1, (h - 15) / 4);
}

export function drawSky(ctx, game, t) {
  const spot = spotById(game.spotId);
  const dusk = duskFactor(game.minutes);
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON);
  grad.addColorStop(0, mix(spot.sky[2], '#2b3a6e', dusk * 0.75));
  grad.addColorStop(0.55, mix(spot.sky[1], '#7a4a7e', dusk * 0.6));
  grad.addColorStop(1, mix(spot.sky[0], '#ff9a5c', dusk * 0.55));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 2);

  // Sun travels the sky with the clock; a low moon takes over at dusk.
  const dayT = Math.min(1, Math.max(0, (game.minutes - 360) / (1140 - 360)));
  const sunX = lerp(180, 1080, dayT);
  const sunY = 330 - Math.sin(dayT * Math.PI) * 210;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,236,180,' + (0.85 - dusk * 0.25) + ')');
  glow.addColorStop(0.25, 'rgba(255,205,120,0.45)');
  glow.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = mix('#fff3c4', '#ffab5e', dusk);
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  if (dusk > 0.45) {
    ctx.fillStyle = 'rgba(245,248,255,' + ((dusk - 0.45) * 1.6) + ')';
    ctx.beginPath(); ctx.arc(1120, 110, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mix(spot.sky[2], '#2b3a6e', dusk * 0.75);
    ctx.beginPath(); ctx.arc(1132, 102, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,' + (dusk * 0.8) + ')';
    for (let i = 0; i < 46; i++) {
      const sx = (i * 173) % W, sy = 70 + ((i * 97) % 210);
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Drifting clouds, tinted by weather.
  const cloudAlpha = game.weather.id === 'rain' ? 0.55 : game.weather.id === 'overcast' ? 0.42 : 0.30;
  ctx.fillStyle = game.weather.id === 'rain' ? 'rgba(90,105,135,' + cloudAlpha + ')' : 'rgba(255,255,255,' + cloudAlpha + ')';
  for (let i = 0; i < 6; i++) {
    const cx = 250 + ((i * 263 + t * (4 + i)) % 760);
    const cy = 96 + (i % 3) * 52;
    const s = 0.8 + (i % 3) * 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 42 * s, cy + 6 * s, 46 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 48 * s, cy + 5 * s, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far shore: layered hills + pine silhouettes, shape depends on the spot.
  const hillFar = mix('#5d8f7a', '#33406e', dusk * 0.7);
  const hillNear = mix('#3c6e57', '#26335c', dusk * 0.7);
  ctx.fillStyle = hillFar;
  ctx.beginPath(); ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, HORIZON - 58 - Math.sin(x * 0.006 + 2) * 34 - (spot.silhouette === 'channel' ? 26 : 0));
  ctx.lineTo(W, HORIZON); ctx.closePath(); ctx.fill();
  ctx.fillStyle = hillNear;
  ctx.beginPath(); ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, HORIZON - 26 - Math.sin(x * 0.011 + 5) * 18);
  ctx.lineTo(W, HORIZON); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix('#2c5741', '#1c2748', dusk * 0.7);
  for (let i = 0; i < 30; i++) {
    const tx = (i * 89 + 30) % W;
    const ty = HORIZON - 20 - Math.sin(tx * 0.011 + 5) * 18;
    const th = 26 + (i % 4) * 9;
    ctx.beginPath();
    ctx.moveTo(tx, ty - th); ctx.lineTo(tx - 9, ty); ctx.lineTo(tx + 9, ty); ctx.closePath(); ctx.fill();
    ctx.fillRect(tx - 1.5, ty - 4, 3, 7);
  }
  if (game.weather.id === 'rain') drawRain(ctx, t);
}

function drawRain(ctx, t) {
  ctx.strokeStyle = 'rgba(200,225,255,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = ((i * 149 + t * 260) % (W + 60)) - 30;
    const y = ((i * 211 + t * 620) % H);
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
}

export function drawWater(ctx, game, t) {
  const spot = spotById(game.spotId);
  const dusk = duskFactor(game.minutes);
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, mix(spot.water[0], '#3a4a8f', dusk * 0.45));
  grad.addColorStop(0.45, mix(spot.water[1], '#27356e', dusk * 0.45));
  grad.addColorStop(1, mix(spot.water[2], '#141f4a', dusk * 0.4));
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun glitter path.
  const dayT = Math.min(1, Math.max(0, (game.minutes - 360) / 780));
  const sunX = lerp(180, 1080, dayT);
  ctx.fillStyle = 'rgba(255,220,150,0.13)';
  for (let i = 0; i < 34; i++) {
    const y = HORIZON + 12 + i * 10;
    const spread = 26 + i * 5.5;
    const x = sunX + Math.sin(t * 1.7 + i * 1.9) * spread * 0.5;
    ctx.beginPath(); ctx.ellipse(x, y, spread * (0.35 + 0.3 * Math.abs(Math.sin(i * 2.3 + t))), 2.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Rolling wave lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = HORIZON + 34 + row * 48;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x * 0.02 + t * (1.1 + row * 0.13) + row * 2) * 3.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Underwater shadows drifting — the river is alive even between casts.
  ctx.fillStyle = 'rgba(6,30,55,0.30)';
  for (let i = 0; i < 5; i++) {
    const fx = ((i * 337 + t * (14 + i * 5)) % (W + 220)) - 110;
    const fy = 560 + (i % 3) * 66 + Math.sin(t * 0.9 + i * 2) * 7;
    drawFishShape(ctx, { shape: i % 2 ? 'long' : 'perch', body: 'rgba(6,30,55,0.0)', belly: 'rgba(6,30,55,0.0)', fin: 'rgba(6,30,55,0.0)', stripe: 'rgba(6,30,55,0.0)' }, fx, fy, 56 + (i % 3) * 16, i % 2 ? -1 : 1, Math.sin(t * 6 + i) * 0.25, true);
  }
  drawSpotDressing(ctx, game, t);
}

function drawSpotDressing(ctx, game, t) {
  const spot = spotById(game.spotId);
  const dusk = duskFactor(game.minutes);
  if (spot.silhouette === 'reeds') {
    for (let i = 0; i < 26; i++) {
      const x = 430 + ((i * 67) % 800);
      const baseY = 500 + ((i * 53) % 250);
      const sway = Math.sin(t * 1.3 + i) * 5;
      ctx.strokeStyle = i % 3 ? '#2f7a4e' : '#3f9a5f';
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + sway, baseY - 52, x + sway * 1.7, baseY - 96 - (i % 4) * 14);
      ctx.stroke();
      if (i % 4 === 0) { ctx.fillStyle = '#7a4a2b'; rr(ctx, x + sway * 1.7 - 4, baseY - 122 - (i % 4) * 14, 8, 30, 4); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(63,154,95,0.85)';
    for (let i = 0; i < 9; i++) {
      const x = 500 + ((i * 131) % 700), y = 520 + ((i * 79) % 210);
      ctx.beginPath(); ctx.ellipse(x, y, 30, 8, 0.1, 0, Math.PI * 2); ctx.fill();
      if (i % 3 === 0) { ctx.fillStyle = '#ffb7d5'; ctx.beginPath(); ctx.arc(x + 8, y - 6, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(63,154,95,0.85)'; }
    }
  }
  if (spot.silhouette === 'rocks') {
    ctx.fillStyle = '#3d4460';
    const rocks = [[560, 560, 150, 66], [820, 620, 210, 84], [1080, 545, 170, 60], [680, 716, 260, 70]];
    for (const [x, y, w, h] of rocks) {
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 3, y - h); ctx.lineTo(x + w / 6, y - h * 1.15);
      ctx.lineTo(x + w / 2, y - h * 0.4); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.moveTo(x - w / 3, y - h); ctx.lineTo(x + w / 6, y - h * 1.15); ctx.lineTo(x + w / 5, y - h * 0.55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3d4460';
    }
    // The namesake lanterns on posts among the rocks.
    for (const [x, y] of [[600, 470], [905, 505], [1130, 462]]) drawLantern(ctx, x, y, 1, dusk, t);
  }
  if (spot.silhouette === 'channel') {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const y = 500 + i * 36;
      const x = ((i * 211 + t * 130) % (W + 200)) - 100;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 55, y - 7, x + 115, y); ctx.stroke();
    }
    drawLantern(ctx, 1150, 478, 0.9, dusk, t);
  }
  if (spot.silhouette === 'pier') {
    drawLantern(ctx, 120, 398, 1, dusk, t);
    drawLantern(ctx, 430, 420, 0.85, dusk, t);
  }
}

export function drawLantern(ctx, x, y, scale, dusk, t) {
  const flicker = 0.9 + Math.sin(t * 7 + x) * 0.1;
  const glowR = (46 + dusk * 90) * scale * flicker;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, glowR);
  glow.addColorStop(0, 'rgba(255,196,92,' + (0.35 + dusk * 0.5) + ')');
  glow.addColorStop(1, 'rgba(255,196,92,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - glowR, y - glowR, glowR * 2, glowR * 2);
  ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 5 * scale;
  ctx.beginPath(); ctx.moveTo(x, y + 16 * scale); ctx.lineTo(x, y + 96 * scale); ctx.stroke();
  ctx.fillStyle = '#ffdf9e';
  rr(ctx, x - 13 * scale, y - 17 * scale, 26 * scale, 34 * scale, 9 * scale); ctx.fill();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2.4 * scale;
  rr(ctx, x - 13 * scale, y - 17 * scale, 26 * scale, 34 * scale, 9 * scale); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 13 * scale, y - 6 * scale); ctx.lineTo(x + 13 * scale, y - 6 * scale);
  ctx.moveTo(x - 13 * scale, y + 6 * scale); ctx.lineTo(x + 13 * scale, y + 6 * scale); ctx.stroke();
  ctx.fillStyle = '#5d3d1e';
  ctx.beginPath(); ctx.moveTo(x - 17 * scale, y - 17 * scale); ctx.lineTo(x, y - 30 * scale); ctx.lineTo(x + 17 * scale, y - 17 * scale); ctx.closePath(); ctx.fill();
}

export function drawPierAndAngler(ctx, game, view, t) {
  const { x, deckY } = ANGLER;
  // Pier deck + posts + crates + cooler basket.
  ctx.fillStyle = '#6e4a2f';
  ctx.fillRect(0, deckY, 505, 16);
  ctx.fillStyle = '#7d5738';
  for (let px = 6; px < 505; px += 46) ctx.fillRect(px, deckY + 2, 40, 5);
  ctx.fillStyle = '#54381f';
  for (const px of [36, 170, 320, 440]) ctx.fillRect(px, deckY + 14, 15, 150);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  for (const px of [43, 177, 327, 447]) {
    ctx.beginPath(); ctx.ellipse(px, deckY + 118 + Math.sin(t * 2 + px) * 2, 26, 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#8a6238'; rr(ctx, 58, deckY - 42, 54, 42, 4); ctx.fill();
  ctx.strokeStyle = '#65451f'; ctx.lineWidth = 3; rr(ctx, 58, deckY - 42, 54, 42, 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(58, deckY - 21); ctx.lineTo(112, deckY - 21); ctx.stroke();
  // Cooler basket beside the angler, colour grows with the upgrade.
  const coolerColors = ['#b08a5f', '#e8f2f8', '#ffe3a3'];
  ctx.fillStyle = coolerColors[game.gear.cooler];
  rr(ctx, x + 62, deckY - 34, 58, 34, 6); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x + 62, deckY - 34, 58, 9);
  ctx.strokeStyle = '#65451f'; ctx.lineWidth = 2.6; rr(ctx, x + 62, deckY - 34, 58, 34, 6); ctx.stroke();

  // Angler: straw hat, teal coat, boots — leaning into the fight when reeling.
  const lean = view.anglerLean || 0;
  const bob = Math.sin(t * 1.8) * 1.6;
  ctx.save();
  ctx.translate(x, deckY + bob);
  ctx.rotate(lean * 0.06);
  ctx.fillStyle = '#3d4a5c'; // legs
  ctx.fillRect(-13, -58, 11, 52); ctx.fillRect(5, -58, 11, 52);
  ctx.fillStyle = '#2b2b33'; // boots
  ctx.fillRect(-16, -9, 18, 9); ctx.fillRect(3, -9, 19, 9);
  ctx.fillStyle = '#1f7a7a'; // coat
  rr(ctx, -21, -118, 44, 66, 12); ctx.fill();
  ctx.fillStyle = '#176161'; ctx.fillRect(-21, -66, 44, 10);
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-3, -118, 6, 52); // scarf stripe
  ctx.fillStyle = '#f0b98a'; // head
  ctx.beginPath(); ctx.arc(2, -132, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c96a'; // straw hat
  ctx.beginPath(); ctx.ellipse(2, -143, 30, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, -149, 17, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f38'; ctx.fillRect(-15, -147, 34, 5);
  ctx.fillStyle = '#26303c'; // eye
  ctx.beginPath(); ctx.arc(11, -132, 2.2, 0, Math.PI * 2); ctx.fill();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#1f7a7a'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -106); ctx.lineTo(52, -88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -96); ctx.lineTo(40, -74); ctx.stroke();
  ctx.fillStyle = '#f0b98a';
  ctx.beginPath(); ctx.arc(54, -88, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(42, -73, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod: quadratic curve, tip bends with tension / cast charge.
  const grip = { x: x + 54, y: deckY - 88 + bob };
  const bend = view.rodBend || 0;
  const tip = { x: ROD_TIP.x - bend * 46, y: ROD_TIP.y + bend * 74 };
  ctx.strokeStyle = ['#8a6238', '#6e4a2f', '#a8791f'][game.gear.rod];
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 30, deckY - 62 + bob);
  ctx.quadraticCurveTo(x + 118, deckY - 168 - bend * 18, tip.x, tip.y);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  for (let i = 1; i <= 4; i++) {
    const p = quadPoint({ x: x + 30, y: deckY - 62 + bob }, { x: x + 118, y: deckY - 168 - bend * 18 }, tip, i / 5);
    ctx.beginPath(); ctx.arc(p.x, p.y + 4, 3.4, 0, Math.PI * 2); ctx.stroke();
  }
  // Reel drum.
  ctx.fillStyle = ['#9aa3ad', '#c9973f', '#e8c96a'][game.gear.reel];
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 12, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a3a22'; ctx.lineWidth = 2; ctx.stroke();
  return { grip, tip };
}

export function quadPoint(a, c, b, t) {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

export function drawLine(ctx, tip, target, sag, tension01) {
  const mid = { x: (tip.x + target.x) / 2, y: (tip.y + target.y) / 2 + sag };
  ctx.strokeStyle = tension01 > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(255,255,255,0.85)';
  ctx.lineWidth = tension01 > 0.6 ? 2.4 : 1.7;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(mid.x, mid.y, target.x, target.y);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, t, bite) {
  const dip = bite ? 7 + Math.sin(t * 26) * 3 : Math.sin(t * 2.4) * 2.4;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y + 4, 20 + Math.sin(t * 3) * 4, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y + 4, 34 + Math.sin(t * 2.2) * 6, 7, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e84a3c';
  ctx.beginPath(); ctx.arc(x, y + dip, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff7ea';
  ctx.beginPath(); ctx.arc(x, y + dip, 9, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#7a2b20'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y + dip, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x - 1.6, y + dip - 17, 3.2, 10);
}

// The fish painter. size = body length px. flop bends the tail; dir flips facing.
export function drawFishShape(ctx, sp, x, y, size, dir = 1, flop = 0, silhouette = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(flop * 0.16);
  const L = size, Hh = size * (sp.shape === 'round' ? 0.62 : sp.shape === 'eel' ? 0.24 : sp.shape === 'whisker' ? 0.5 : 0.42);
  const body = silhouette ? 'rgba(6,30,55,0.34)' : sp.body;
  const belly = silhouette ? 'rgba(6,30,55,0.34)' : sp.belly;
  const fin = silhouette ? 'rgba(6,30,55,0.34)' : sp.fin;
  if (sp.shape === 'boot') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-L * 0.16, -Hh * 0.9); ctx.lineTo(L * 0.14, -Hh * 0.9); ctx.lineTo(L * 0.14, Hh * 0.25);
    ctx.quadraticCurveTo(L * 0.52, Hh * 0.35, L * 0.52, Hh * 0.62);
    ctx.lineTo(-L * 0.16, Hh * 0.62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = belly; ctx.fillRect(-L * 0.16, Hh * 0.5, L * 0.68, Hh * 0.14);
    ctx.restore(); return;
  }
  // Tail fin (forked, wagging with flop).
  const wag = flop * L * 0.09;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.36, 0);
  ctx.quadraticCurveTo(-L * 0.54, -Hh * 0.52 + wag, -L * 0.6, -Hh * 0.6 + wag);
  ctx.quadraticCurveTo(-L * 0.5, 0 + wag * 0.5, -L * 0.6, Hh * 0.6 + wag);
  ctx.quadraticCurveTo(-L * 0.54, Hh * 0.52 + wag, -L * 0.36, 0);
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (sp.shape === 'eel') {
    ctx.moveTo(L * 0.5, 0);
    ctx.bezierCurveTo(L * 0.2, -Hh * 0.9, -L * 0.15, Hh * 0.55 + wag, -L * 0.46, wag * 0.7);
    ctx.bezierCurveTo(-L * 0.15, Hh * 0.95 + wag, L * 0.2, Hh * 0.75, L * 0.5, 0);
  } else {
    ctx.moveTo(L * 0.5, 0);
    ctx.bezierCurveTo(L * 0.28, -Hh * 0.62, -L * 0.22, -Hh * 0.58, -L * 0.42, 0);
    ctx.bezierCurveTo(-L * 0.22, Hh * 0.58, L * 0.28, Hh * 0.62, L * 0.5, 0);
  }
  ctx.fill();
  if (!silhouette) {
    // Scale arcs.
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = Math.max(1.2, L * 0.012);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        ctx.arc(L * (0.18 - i * 0.15), -Hh * 0.22 + j * Hh * 0.22, L * 0.075, -0.9, 0.9);
        ctx.stroke();
      }
    }
    // Stripes / markings by shape.
    ctx.fillStyle = sp.stripe;
    if (sp.shape === 'perch' || sp.shape === 'koi') {
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(L * (0.16 - i * 0.2), 0); ctx.rotate(0.22);
        ctx.globalAlpha = sp.shape === 'koi' ? 0.34 : 0.3;
        ctx.beginPath(); ctx.ellipse(0, 0, L * 0.03, Hh * 0.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    if (sp.shape === 'round') {
      ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.ellipse(-L * 0.08, -Hh * 0.12, L * 0.13, Hh * 0.24, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Dorsal + pectoral fins.
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(L * 0.12, -Hh * 0.42);
    ctx.quadraticCurveTo(-L * 0.08, -Hh * (sp.shape === 'koi' ? 0.78 : 0.68), -L * 0.3, -Hh * 0.36);
    ctx.quadraticCurveTo(-L * 0.08, -Hh * 0.5, L * 0.12, -Hh * 0.42);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(L * 0.16, Hh * 0.14);
    ctx.quadraticCurveTo(L * 0.02, Hh * 0.52, -L * 0.12, Hh * 0.5);
    ctx.quadraticCurveTo(L * 0.02, Hh * 0.24, L * 0.16, Hh * 0.14);
    ctx.fill();
    if (sp.shape === 'whisker') {
      ctx.strokeStyle = sp.stripe; ctx.lineWidth = Math.max(1.6, L * 0.016); ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(L * 0.44, Hh * 0.1 * s);
        ctx.quadraticCurveTo(L * 0.62, Hh * 0.34 * s, L * 0.78, Hh * 0.3 * s + wag * 0.4);
        ctx.stroke();
      }
    }
    if (sp.id === 'lantern' || sp.id === 'king') {
      // Glowing lure / crown fin — the legendary tell.
      const gx = L * 0.34, gy = -Hh * 0.78;
      const glow = ctx.createRadialGradient(gx, gy, 1, gx, gy, L * 0.3);
      glow.addColorStop(0, 'rgba(255,220,130,0.9)'); glow.addColorStop(1, 'rgba(255,220,130,0)');
      ctx.fillStyle = glow; ctx.fillRect(gx - L * 0.3, gy - L * 0.3, L * 0.6, L * 0.6);
      ctx.strokeStyle = sp.stripe; ctx.lineWidth = Math.max(1.6, L * 0.014);
      ctx.beginPath(); ctx.moveTo(L * 0.3, -Hh * 0.4); ctx.quadraticCurveTo(L * 0.4, -Hh * 0.72, gx, gy); ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(gx, gy, L * 0.045, 0, Math.PI * 2); ctx.fill();
    }
    // Gill curve, eye, mouth.
    ctx.strokeStyle = 'rgba(30,40,60,0.35)'; ctx.lineWidth = Math.max(1.4, L * 0.014);
    ctx.beginPath(); ctx.arc(L * 0.3, 0, Hh * 0.34, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(L * 0.36, -Hh * 0.14, L * 0.034, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c2733';
    ctx.beginPath(); ctx.arc(L * 0.372, -Hh * 0.14, L * 0.019, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(30,40,60,0.55)';
    ctx.beginPath(); ctx.arc(L * 0.47, Hh * 0.06, L * 0.035, 0.4, 2.4); ctx.stroke();
  }
  ctx.restore();
}

export function drawSplash(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = 'rgba(235,250,255,' + Math.max(0, p.life) + ')';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
}

export function makeSplash(x, y, count, power = 1) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
    const v = (90 + Math.random() * 230) * power;
    out.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2 + Math.random() * 4.2, life: 0.95 });
  }
  return out;
}

export function stepParticles(particles, dt) {
  for (const p of particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 640 * dt; p.life -= dt * 1.15;
  }
  return particles.filter((p) => p.life > 0 && p.y < H + 20);
}
