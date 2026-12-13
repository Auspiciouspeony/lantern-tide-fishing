// Lantern Tide — HUD, spot/bait selectors, day log, species journal, tackle
// shop, help and catch cards. Everything depth-related is visible on screen:
// spots and baits change odds, the shop changes play, the journal fills up.

import { SPOTS, BAITS, SPECIES, SHOP, RARITY_STYLE, speciesById } from './data.js';
import { clockLabel, dayPart, gearStats, discoveredCount } from './engine.js';
import { rr, drawFishShape, W, H } from './art.js';

const FONT = "'Trebuchet MS','Segoe UI',Verdana,sans-serif";
export function font(size, weight = 700) { return weight + ' ' + size + 'px ' + FONT; }

export function panel(ctx, x, y, w, h, alpha = 0.93) {
  ctx.fillStyle = 'rgba(13,32,52,' + alpha + ')';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.45)'; ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#fff7ea', align = 'left', weight = 700) {
  ctx.font = font(size, weight);
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawIcon(ctx, icon, x, y, s = 1, color = '#ffd166') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  if (icon === 'coin') {
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a86a0d'; ctx.font = font(11, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('c', 0, 1);
  } else if (icon === 'sun') {
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); ctx.stroke();
    }
  } else if (icon === 'cloud') {
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(-6, -2, 8, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(6, -3, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'rain') {
    ctx.beginPath(); ctx.ellipse(0, -4, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(dx, 5); ctx.lineTo(dx - 3, 13); ctx.stroke(); }
  } else if (icon === 'wind') {
    for (const dy of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(-13, dy); ctx.quadraticCurveTo(2, dy - 5, 10, dy);
      ctx.quadraticCurveTo(15, dy + 3, 11, dy + 5); ctx.stroke();
    }
  } else if (icon === 'fish') {
    ctx.beginPath();
    ctx.moveTo(13, 0); ctx.quadraticCurveTo(2, -8, -9, 0); ctx.quadraticCurveTo(2, 8, 13, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-15, -7); ctx.lineTo(-15, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0d2034'; ctx.beginPath(); ctx.arc(7, -2, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'worm') {
    ctx.beginPath(); ctx.moveTo(-12, 4);
    ctx.bezierCurveTo(-6, -7, 0, 7, 6, -4); ctx.quadraticCurveTo(10, -9, 13, -5); ctx.stroke();
  } else if (icon === 'shrimp') {
    ctx.beginPath(); ctx.arc(0, 0, 10, 0.6, 5.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, -6); ctx.lineTo(15, -11); ctx.moveTo(10, -3); ctx.lineTo(16, -5); ctx.stroke();
  } else if (icon === 'corn') {
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 12, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3f9a5f';
    ctx.beginPath(); ctx.moveTo(-3, 10); ctx.quadraticCurveTo(-13, 4, -12, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, 11); ctx.quadraticCurveTo(12, 6, 11, -4); ctx.stroke();
  } else if (icon === 'lure') {
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, -5); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 3, 6, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(0, 1, 3, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'rod') {
    ctx.beginPath(); ctx.moveTo(-12, 13); ctx.quadraticCurveTo(2, -4, 13, -13); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(13, -13); ctx.lineTo(13, 2); ctx.stroke();
    ctx.fillStyle = '#e84a3c'; ctx.beginPath(); ctx.arc(13, 5, 3, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'reel') {
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(7, 7); ctx.lineTo(13, 12); ctx.stroke();
  } else if (icon === 'line') {
    ctx.beginPath(); ctx.moveTo(-12, -10); ctx.bezierCurveTo(-4, 4, 4, -12, 12, 8); ctx.stroke();
    ctx.fillStyle = '#e84a3c'; ctx.beginPath(); ctx.arc(12, 10, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'cooler') {
    rr(ctx, -13, -6, 26, 17, 3); ctx.fill();
    ctx.fillStyle = 'rgba(13,32,52,0.55)'; ctx.fillRect(-13, -6, 26, 5);
  } else if (icon === 'lantern') {
    rr(ctx, -8, -11, 16, 22, 6); ctx.fill();
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(-8, -11); ctx.lineTo(0, -17); ctx.lineTo(8, -11); ctx.stroke();
  } else if (icon === 'target') {
    for (const r of [12, 7.5, 3.4]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  } else if (icon === 'book') {
    rr(ctx, -10, -13, 20, 26, 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, 13); ctx.stroke();
  }
  ctx.restore();
}

export function drawTopBar(ctx, game) {
  ctx.fillStyle = 'rgba(10,26,44,0.88)';
  ctx.fillRect(0, 0, W, 62);
  ctx.fillStyle = 'rgba(255,209,102,0.65)';
  ctx.fillRect(0, 62, W, 2);
  drawLanternMark(ctx, 34, 31);
  text(ctx, 'LANTERN TIDE', 58, 24, 23, '#ffe9a8');
  text(ctx, 'dawn-pier fishing · one good day at a time', 59, 46, 12.5, '#bcd9ea', 'left', 600);

  // Clock + weather centre.
  const cx = 520;
  text(ctx, 'DAY ' + game.day, cx - 128, 22, 15, '#9fd4e8', 'center', 900);
  text(ctx, clockLabel(game.minutes) + '  ' + dayPart(game.minutes), cx - 128, 44, 16, '#fff7ea', 'center');
  drawIcon(ctx, game.weather.icon, cx - 18, 31, 1.05, '#ffd166');
  text(ctx, game.weather.name, cx + 4, 24, 15, '#fff7ea');
  text(ctx, game.weather.note, cx + 4, 44, 12, '#bcd9ea', 'left', 600);

  // Coins / caught / goal right.
  drawIcon(ctx, 'coin', 884, 31, 1.15);
  text(ctx, String(game.coins), 902, 31, 22, '#ffd166');
  drawIcon(ctx, 'fish', 976, 31, 1.05, '#9fd4e8');
  text(ctx, game.caughtToday.length + ' caught', 998, 31, 16, '#fff7ea');
  drawIcon(ctx, 'target', 1122, 22, 0.8, '#ffb27d');
  text(ctx, 'Goal ' + game.dayCoins + ' / ' + game.goal, 1140, 22, 14.5, '#ffe9a8');
  const bw = 150, bx = 1112, by = 40;
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, bx, by, bw, 10, 5); ctx.fill();
  const frac = Math.min(1, game.dayCoins / game.goal);
  ctx.fillStyle = frac >= 1 ? '#7be495' : '#ffb27d';
  if (frac > 0) { rr(ctx, bx, by, Math.max(10, bw * frac), 10, 5); ctx.fill(); }
}

function drawLanternMark(ctx, x, y) {
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 30);
  glow.addColorStop(0, 'rgba(255,209,102,0.75)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - 30, y - 30, 60, 60);
  ctx.fillStyle = '#ffd166'; rr(ctx, x - 10, y - 14, 20, 28, 8); ctx.fill();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2; rr(ctx, x - 10, y - 14, 20, 28, 8); ctx.stroke();
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
}

export function drawSelectors(ctx, game, buttons) {
  const x = 14, w = 204;
  panel(ctx, x, 76, w, 252, 0.92);
  text(ctx, 'FISHING SPOT', x + 14, 94, 13, '#ffd166', 'left', 900);
  text(ctx, 'keys 1–4', x + w - 14, 94, 11.5, '#9fd4e8', 'right', 600);
  SPOTS.forEach((spot, i) => {
    const y = 108 + i * 52;
    const active = game.spotId === spot.id;
    ctx.fillStyle = active ? 'rgba(255,178,125,0.92)' : 'rgba(255,255,255,0.10)';
    rr(ctx, x + 8, y, w - 16, 46, 10); ctx.fill();
    if (active) { ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2; rr(ctx, x + 8, y, w - 16, 46, 10); ctx.stroke(); }
    ctx.fillStyle = active ? '#5d3410' : 'rgba(255,209,102,0.25)';
    rr(ctx, x + 16, y + 10, 26, 26, 7); ctx.fill();
    text(ctx, spot.key, x + 29, y + 24, 15, active ? '#ffe9a8' : '#ffd166', 'center', 900);
    text(ctx, spot.name, x + 50, y + 17, 15.5, active ? '#3d2408' : '#fff7ea');
    text(ctx, spot.depth, x + 50, y + 35, 11.5, active ? '#7a4a1e' : '#bcd9ea', 'left', 600);
    buttons.push({ id: 'spot:' + spot.id, x: x + 8, y, w: w - 16, h: 46 });
  });

  panel(ctx, x, 340, w, 196, 0.92);
  text(ctx, 'BAIT', x + 14, 358, 13, '#ffd166', 'left', 900);
  text(ctx, 'Q to swap', x + w - 14, 358, 11.5, '#9fd4e8', 'right', 600);
  BAITS.forEach((bait, i) => {
    const y = 370 + i * 40;
    const active = game.baitId === bait.id;
    const stock = game.baitStock[bait.id];
    ctx.fillStyle = active ? 'rgba(127,216,196,0.92)' : 'rgba(255,255,255,0.10)';
    rr(ctx, x + 8, y, w - 16, 34, 9); ctx.fill();
    drawIcon(ctx, bait.icon, x + 28, y + 17, 0.85, active ? '#0d4a42' : '#9fe8d8');
    text(ctx, bait.name, x + 48, y + 18, 14, active ? '#08332c' : '#fff7ea');
    text(ctx, '×' + stock, x + w - 18, y + 18, 14, stock === 0 ? '#ff9a8a' : active ? '#08332c' : '#ffd166', 'right', 900);
    buttons.push({ id: 'bait:' + bait.id, x: x + 8, y, w: w - 16, h: 34 });
  });
}

const TABS = [
  { id: 'log', label: 'Day Log' },
  { id: 'journal', label: 'Journal' },
  { id: 'shop', label: 'Shop' },
  { id: 'help', label: 'Help' },
];

export function drawRightRail(ctx, game, view, buttons) {
  const x = 966, w = 300, y = 76;
  const tall = view.panel !== 'log';
  const h = tall ? 588 : 330;
  panel(ctx, x, y, w, h, 0.93);
  TABS.forEach((tab, i) => {
    const tw = (w - 20) / 4;
    const tx = x + 10 + i * tw;
    const active = view.panel === tab.id;
    ctx.fillStyle = active ? '#ffb27d' : 'rgba(255,255,255,0.10)';
    rr(ctx, tx + 2, y + 10, tw - 4, 32, 9); ctx.fill();
    text(ctx, tab.label, tx + tw / 2, y + 27, 13.5, active ? '#3d2408' : '#dceef8', 'center', 900);
    buttons.push({ id: 'tab:' + tab.id, x: tx + 2, y: y + 10, w: tw - 4, h: 32 });
  });
  if (view.panel === 'log') drawLog(ctx, game, x, y + 52, w, h - 62);
  else if (view.panel === 'journal') drawJournal(ctx, game, x, y + 52, w);
  else if (view.panel === 'shop') drawShop(ctx, game, view, x, y + 52, w, buttons);
  else drawHelp(ctx, x, y + 52, w);
}

function wrap(ctx, str, maxW, size, weight = 600) {
  ctx.font = font(size, weight);
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function drawLog(ctx, game, x, y, w, h) {
  text(ctx, 'What the day was worth', x + 16, y + 12, 14, '#ffe9a8');
  // Today's catch tally with mini fish.
  const counts = {};
  for (const c of game.caughtToday) counts[c.speciesId] = (counts[c.speciesId] || 0) + 1;
  const ids = Object.keys(counts);
  if (ids.length === 0) {
    text(ctx, 'Nothing in the basket yet — cast!', x + 16, y + 40, 13, '#bcd9ea', 'left', 600);
  } else {
    ids.slice(0, 4).forEach((id, i) => {
      const sp = speciesById(id);
      const cy = y + 42 + i * 34;
      drawFishShape(ctx, sp, x + 50, cy, 52, 1, 0);
      text(ctx, sp.name, x + 86, cy - 1, 13.5, '#fff7ea');
      text(ctx, '×' + counts[id], x + w - 18, cy - 1, 14, '#ffd166', 'right', 900);
    });
  }
  const listY = y + 42 + Math.max(1, Math.min(4, ids.length)) * 34 + 8;
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x + 14, listY - 12, w - 28, 1.6);
  let ly = listY + 8;
  for (const entry of game.log.slice(0, 7)) {
    const lines = wrap(ctx, entry, w - 32, 12.5);
    for (const line of lines.slice(0, 2)) {
      if (ly > y + h - 8) break;
      text(ctx, line, x + 16, ly, 12.5, '#dceef8', 'left', 600);
      ly += 17;
    }
    ly += 3;
    if (ly > y + h - 8) break;
  }
}

function drawJournal(ctx, game, x, y, w) {
  text(ctx, 'Species journal  ' + discoveredCount(game) + ' / ' + SPECIES.length, x + 16, y + 12, 15, '#ffe9a8');
  SPECIES.forEach((sp, i) => {
    const cy = y + 42 + i * 42;
    const j = game.journal[sp.id];
    ctx.fillStyle = j ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.04)';
    rr(ctx, x + 10, cy - 18, w - 20, 38, 9); ctx.fill();
    if (j) drawFishShape(ctx, sp, x + 50, cy + 1, 56, 1, 0);
    else drawFishShape(ctx, sp, x + 50, cy + 1, 56, 1, 0, true);
    text(ctx, j ? sp.name : '???', x + 88, cy - 7, 14, j ? '#fff7ea' : '#7d94a8');
    text(ctx, j ? sp.rarity + ' · best ' + j.bestKg.toFixed(2) + ' kg' : sp.rarity + ' · undiscovered',
      x + 88, cy + 10, 11.5, RARITY_STYLE[sp.rarity].color, 'left', 600);
    if (j) text(ctx, '×' + j.count, x + w - 20, cy + 1, 14, '#ffd166', 'right', 900);
  });
  text(ctx, 'Right spot + right bait + right hour = rare fish.', x + 16, y + 42 + SPECIES.length * 42 + 8, 12, '#bcd9ea', 'left', 600);
}

function drawShop(ctx, game, view, x, y, w, buttons) {
  text(ctx, 'Tackle shop', x + 16, y + 12, 15, '#ffe9a8');
  drawIcon(ctx, 'coin', x + w - 74, y + 12, 0.9);
  text(ctx, String(game.coins), x + w - 58, y + 12, 15, '#ffd166');
  let cy = y + 34;
  for (const item of SHOP) {
    const tier = game.gear[item.id];
    const current = item.tiers[tier];
    const next = item.tiers[tier + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, x + 10, cy, w - 20, 62, 10); ctx.fill();
    drawIcon(ctx, item.icon, x + 34, cy + 26, 1.05, '#ffd166');
    text(ctx, current.name, x + 56, cy + 17, 14, '#fff7ea');
    const pips = item.tiers.map((_, i) => (i <= tier ? '●' : '○')).join(' ');
    text(ctx, pips, x + w - 20, cy + 17, 12, '#ffd166', 'right');
    const noteLines = wrap(ctx, next ? 'Next: ' + next.name + ' — ' + next.note : current.note, w - 172, 11);
    noteLines.slice(0, 2).forEach((line, li) => text(ctx, line, x + 56, cy + 36 + li * 14, 11, '#bcd9ea', 'left', 600));
    if (next) {
      const afford = game.coins >= next.price;
      ctx.fillStyle = afford ? '#7be495' : 'rgba(255,255,255,0.16)';
      rr(ctx, x + w - 92, cy + 34, 72, 22, 8); ctx.fill();
      text(ctx, next.price + ' c', x + w - 56, cy + 46, 13, afford ? '#0d3a1e' : '#9fb6c6', 'center', 900);
      buttons.push({ id: 'buyGear:' + item.id, x: x + w - 92, y: cy + 34, w: 72, h: 22 });
    } else {
      text(ctx, 'MAX', x + w - 20, cy + 45, 12, '#7be495', 'right', 900);
    }
    cy += 68;
  }
  text(ctx, 'Bait packs', x + 16, cy + 10, 14, '#ffe9a8');
  cy += 24;
  BAITS.forEach((bait, i) => {
    const bx = x + 10 + (i % 2) * ((w - 24) / 2 + 4);
    const by = cy + Math.floor(i / 2) * 52;
    const bw = (w - 24) / 2;
    const cost = bait.price * bait.pack;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, bx, by, bw, 46, 10); ctx.fill();
    drawIcon(ctx, bait.icon, bx + 20, by + 16, 0.8, '#9fe8d8');
    text(ctx, bait.name, bx + 38, by + 15, 12, '#fff7ea');
    text(ctx, '+' + bait.pack + ' · ' + cost + ' c · have ' + game.baitStock[bait.id], bx + 14, by + 35, 11.5, '#ffd166', 'left', 600);
    buttons.push({ id: 'buyBait:' + bait.id, x: bx, y: by, w: bw, h: 46 });
  });
  if (view.shopMsg) text(ctx, view.shopMsg, x + 16, cy + 112, 12.5, '#ffb27d', 'left', 700);
}

function drawHelp(ctx, x, y, w) {
  const rows = [
    ['Hold SPACE / mouse', 'Charge the cast. Release in the gold band for a Perfect cast into the feeding lane.'],
    ['Wait… then STRIKE', 'Nibbles tease you. When the bobber plunges and “!” flashes, press SPACE fast.'],
    ['Hold to reel', 'Wind the fish in. Watch tension: red means the line is about to snap.'],
    ['Release on runs', 'When the fish runs or leaps, let go and lean A / D against its direction.'],
    ['Spots, bait, hours', 'Each species keeps its own water, menu and schedule. Dusk + glow lure = legends.'],
    ['Shop & journal', 'Coins buy gear that truly changes play. Fill all 12 journal pages.'],
    ['Keys', '1–4 spots · Q bait · B shop · J journal · L log · H help · M mute'],
  ];
  let cy = y + 16;
  for (const [head, body] of rows) {
    text(ctx, head, x + 16, cy, 14, '#ffe9a8');
    cy += 19;
    for (const line of wrap(ctx, body, w - 32, 12.5)) {
      text(ctx, line, x + 16, cy, 12.5, '#dceef8', 'left', 600);
      cy += 17;
    }
    cy += 9;
  }
}

export function drawMeter(ctx, view) {
  const cx = 590, w = 520, x = cx - w / 2, y = 688;
  if (view.meter === 'power') {
    panel(ctx, x - 16, y - 34, w + 32, 76, 0.82);
    text(ctx, 'CAST POWER — release in the gold band!', cx, y - 16, 15, '#ffe9a8', 'center', 900);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x, y, w, 22, 11); ctx.fill();
    ctx.fillStyle = 'rgba(255,209,102,0.55)';
    ctx.fillRect(x + w * 0.62, y, w * 0.24, 22);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fd8c4'); grad.addColorStop(0.62, '#ffd166'); grad.addColorStop(1, '#ff7a5c');
    ctx.fillStyle = grad;
    if (view.power > 0.01) { rr(ctx, x, y, Math.max(20, w * view.power), 22, 11); ctx.fill(); }
    text(ctx, Math.round(view.power * 100) + '%', cx, y + 12, 14, '#0d2034', 'center', 900);
  } else if (view.meter === 'tension') {
    panel(ctx, x - 16, y - 40, w + 32, 88, 0.82);
    const cap = view.tensionCap;
    const frac = Math.min(1, view.tension / cap);
    text(ctx, view.fishName + '  ·  ' + view.fishKg.toFixed(2) + ' kg  ·  ' + Math.max(0, view.distance).toFixed(0) + ' m out', cx, y - 22, 15, '#ffe9a8', 'center', 900);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x, y - 6, w, 20, 10); ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7be495'); grad.addColorStop(0.62, '#ffd166'); grad.addColorStop(0.85, '#ff9a5c'); grad.addColorStop(1, '#ff4a3c');
    ctx.fillStyle = grad;
    if (frac > 0.01) { rr(ctx, x, y - 6, Math.max(18, w * frac), 20, 10); ctx.fill(); }
    text(ctx, 'TENSION ' + Math.round(frac * 100) + '%', x + 6, y + 5, 12.5, '#0d2034', 'left', 900);
    // Fish stamina.
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x, y + 22, w, 12, 6); ctx.fill();
    ctx.fillStyle = '#8fc7ff';
    const sf = Math.max(0, Math.min(1, view.stamina / 110));
    if (sf > 0.01) { rr(ctx, x, y + 22, Math.max(12, w * sf), 12, 6); ctx.fill(); }
    text(ctx, view.stamina <= 0 ? 'FISH TIRED — reel hard!' : 'fish stamina', cx, y + 29, 11.5, '#0d2034', 'center', 900);
  }
}

export function drawPrompt(ctx, view, t) {
  if (!view.prompt) return;
  const pulse = view.promptUrgent ? 1 + Math.sin(t * 14) * 0.045 : 1;
  ctx.save();
  ctx.translate(590, 132);
  ctx.scale(pulse, pulse);
  ctx.font = font(view.promptUrgent ? 34 : 21, 900);
  const tw = ctx.measureText(view.prompt).width;
  ctx.fillStyle = view.promptUrgent ? 'rgba(190,40,30,0.92)' : 'rgba(13,32,52,0.85)';
  rr(ctx, -tw / 2 - 22, -26, tw + 44, 52, 16); ctx.fill();
  ctx.strokeStyle = view.promptUrgent ? '#ffd166' : 'rgba(255,209,102,0.6)';
  ctx.lineWidth = 2.2; rr(ctx, -tw / 2 - 22, -26, tw + 44, 52, 16); ctx.stroke();
  text(ctx, view.prompt, 0, 1, view.promptUrgent ? 34 : 21, '#fff7ea', 'center', 900);
  ctx.restore();
  if (view.subPrompt) {
    ctx.font = font(15, 700);
    const tw = ctx.measureText(view.subPrompt).width;
    ctx.fillStyle = 'rgba(13,32,52,0.78)';
    rr(ctx, 590 - tw / 2 - 16, 166, tw + 32, 34, 12); ctx.fill();
    text(ctx, view.subPrompt, 590, 184, 15, '#dceef8', 'center');
  }
}

export function drawBottomBar(ctx, game, view) {
  ctx.fillStyle = 'rgba(10,26,44,0.9)';
  ctx.fillRect(0, H - 38, W, 38);
  ctx.fillStyle = 'rgba(255,209,102,0.5)';
  ctx.fillRect(0, H - 38, W, 2);
  text(ctx, 'HOLD Space/mouse: cast & reel   ·   A/D: lean against runs   ·   1–4: spot   ·   Q: bait   ·   B shop · J journal · H help · M mute',
    W / 2, H - 18, 14.5, '#dceef8', 'center', 600);
  if (view.toast) text(ctx, view.toast, W / 2, H - 58, 16, '#ffe9a8', 'center', 900);
}

export function drawCatchCard(ctx, game, view, t) {
  const card = view.catchCard;
  if (!card) return;
  const sp = speciesById(card.speciesId);
  const pop = Math.min(1, card.age * 3.2);
  const scale = 0.8 + 0.2 * pop;
  ctx.fillStyle = 'rgba(6,18,34,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(590, 392);
  ctx.scale(scale, scale);
  panel(ctx, -300, -196, 600, 392, 0.95);
  text(ctx, card.isNew ? 'NEW SPECIES!' : 'CAUGHT!', 0, -158, 30, '#ffd166', 'center', 900);
  // Rays behind the fish.
  ctx.save();
  ctx.translate(0, -34);
  ctx.rotate(t * 0.35);
  ctx.fillStyle = 'rgba(255,209,102,0.09)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(250, -22); ctx.lineTo(250, 22); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawFishShape(ctx, sp, 0, -34 + Math.sin(t * 5) * 4, 330, 1, Math.sin(t * 7) * 0.7);
  text(ctx, sp.name, 0, 66, 34, '#fff7ea', 'center', 900);
  text(ctx, sp.rarity, -120, 102, 16, RARITY_STYLE[sp.rarity].color, 'center', 900);
  text(ctx, card.kg.toFixed(2) + ' kg', 0, 102, 16, '#dceef8', 'center', 900);
  drawIcon(ctx, 'coin', 92, 102, 0.95);
  text(ctx, '+' + card.value, 112, 102, 17, '#ffd166', 'left', 900);
  const lines = wrap(ctx, sp.blurb, 500, 14.5);
  lines.forEach((line, i) => text(ctx, line, 0, 132 + i * 20, 14.5, '#bcd9ea', 'center', 600));
  text(ctx, 'Basket: ' + game.caughtToday.length + ' fish · Day coins ' + game.dayCoins + ' / ' + game.goal + '   —   press SPACE to cast again',
    0, 172, 13.5, '#9fe8b0', 'center', 700);
  ctx.restore();
}

export function drawSummary(ctx, game, view, buttons) {
  const s = view.summary;
  if (!s) return;
  ctx.fillStyle = 'rgba(6,18,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 150, 500, 470, 0.96);
  text(ctx, 'DAY ' + s.day + ' COMPLETE', 590, 196, 32, '#ffd166', 'center', 900);
  text(ctx, s.met ? 'Goal smashed! Bonus +60 coins.' : 'Goal missed — the river keeps its secrets.', 590, 232, 16, s.met ? '#9fe8b0' : '#ffb27d', 'center');
  const rows = [
    ['Fish caught', String(s.caught)],
    ['Coins earned', s.coins + ' / ' + s.goal],
    ['Best catch', s.best ? speciesById(s.best.speciesId).name + ' · ' + s.best.value + ' c' : '—'],
    ['Journal', discoveredCount(game) + ' / ' + SPECIES.length + ' species'],
    ['Biggest ever', game.records.biggestName + ' · ' + game.records.biggestKg.toFixed(2) + ' kg'],
    ['Goals met', String(game.records.goalsMet)],
    ['Coins in purse', String(game.coins)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 282 + i * 40;
    text(ctx, label, 400, y, 16, '#bcd9ea');
    text(ctx, value, 780, y, 16, '#fff7ea', 'right', 900);
  });
  ctx.fillStyle = '#ffb27d';
  rr(ctx, 470, 556, 240, 48, 14); ctx.fill();
  text(ctx, 'Start Day ' + game.day + '  (Enter)', 590, 581, 17, '#3d2408', 'center', 900);
  buttons.push({ id: 'nextDay', x: 470, y: 556, w: 240, h: 48 });
}

export function drawTitleCard(ctx, view) {
  if (!view.showTitle) return;
  panel(ctx, 330, 196, 520, 300, 0.9);
  text(ctx, 'LANTERN TIDE', 590, 252, 44, '#ffe9a8', 'center', 900);
  text(ctx, 'Cast at dawn. Reel against the runs.', 590, 292, 17, '#dceef8', 'center', 600);
  text(ctx, 'Fill the journal before the lanterns fade.', 590, 318, 17, '#dceef8', 'center', 600);
  const lines = [
    'Hold SPACE to charge a cast, release in the gold.',
    'Strike when the bobber plunges. Reel, but ease off',
    'when the fish runs — tension snaps lines.',
    'Earn ' + '320 coins today · 4 spots · 12 species · 1 legend.',
  ];
  lines.forEach((line, i) => text(ctx, line, 590, 348 + i * 22, 15, '#bcd9ea', 'center', 600));
  ctx.fillStyle = '#ffb27d';
  rr(ctx, 470, 440, 240, 46, 14); ctx.fill();
  text(ctx, 'HOLD SPACE TO CAST', 590, 464, 16, '#3d2408', 'center', 900);
}
