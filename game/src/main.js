// Lantern Tide — browser shell: state machine (charge → cast → wait → strike →
// reel → catch), keyboard/mouse/touch input, persistence, and deterministic
// ?shot= scenes used for the entry screenshots. Rules live in engine.js.

import { SPOTS, BAITS, speciesById, spotById, baitById } from './data.js';
import {
  createGame, castQuality, biteDelay, rollFish, reelStep, landCatch,
  advanceTime, endDay, buyBait, buyGear, gearStats, clockLabel,
} from './engine.js';
import { W, H, HORIZON, drawSky, drawWater, drawPierAndAngler, drawLine, drawBobber, drawFishShape, drawSplash, makeSplash, stepParticles } from './art.js';
import { drawTopBar, drawSelectors, drawRightRail, drawMeter, drawPrompt, drawBottomBar, drawCatchCard, drawSummary, drawTitleCard, panel, font } from './ui.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10);
const shot = params.get('shot');

const game = createGame(seed);
const view = {
  panel: 'log', showTitle: !shot, prompt: '', subPrompt: '', promptUrgent: false,
  meter: null, power: 0, tension: 0, tensionCap: 100, stamina: 0,
  fishName: '', fishKg: 0, distance: 0, toast: '', toastUntil: 0,
  catchCard: null, summary: null, shopMsg: '', rodBend: 0, anglerLean: 0,
  bobber: null, fishVisual: null, particles: [], buttons: [],
};
let phase = 'idle'; // idle charging casting waiting strike reeling caught summary
let powerDir = 1;
let castAnim = null;
let waitTimer = 0, nibbleTimer = 0, strikeTimer = 0, laneBoost = 1, castInfo = null;
let fish = null, tension = 0, leapT = 0, reelClickT = 0;
const held = { action: false, left: false, right: false };
let pressButton = null;
let elapsed = 0;

function toast(msg, seconds = 2.6) { view.toast = msg; view.toastUntil = elapsed + seconds; }

function save() {
  if (shot) return;
  try {
    localStorage.setItem('lantern-tide-v1', JSON.stringify({
      coins: game.coins, gear: game.gear, journal: game.journal,
      records: game.records, baitStock: game.baitStock, day: game.day,
    }));
  } catch (e) { /* private mode: play on without saving */ }
}
function load() {
  if (shot || params.has('fresh')) return;
  try {
    const raw = localStorage.getItem('lantern-tide-v1');
    if (!raw) return;
    const s = JSON.parse(raw);
    game.coins = s.coins ?? game.coins;
    game.gear = { ...game.gear, ...s.gear };
    game.journal = s.journal || {};
    game.records = { ...game.records, ...s.records };
    game.baitStock = { ...game.baitStock, ...s.baitStock };
    game.day = s.day || 1;
    game.goal = Math.round(320 * (1 + (game.day - 1) * 0.18));
    view.showTitle = false;
  } catch (e) { /* corrupted save: start fresh */ }
}

function setSpot(id) {
  if (phase !== 'idle' && phase !== 'caught') { toast('Finish this cast first!'); return; }
  game.spotId = id;
  const spot = spotById(id);
  toast(spot.name + ' — ' + spot.blurb, 3.2);
  sfx.click();
}
function setBait(id) {
  game.baitId = id;
  toast(baitById(id).name + ' on the hook. ' + baitById(id).blurb, 2.8);
  sfx.click();
}
function cycleBait() {
  const i = BAITS.findIndex((b) => b.id === game.baitId);
  setBait(BAITS[(i + 1) % BAITS.length].id);
}

function startCharge() {
  if (phase === 'caught') { dismissCatch(); return; }
  if (phase === 'summary') return;
  if (phase !== 'idle') return;
  view.showTitle = false;
  if (game.baitStock[game.baitId] <= 0) {
    const stocked = BAITS.find((b) => game.baitStock[b.id] > 0);
    if (stocked) { setBait(stocked.id); toast('Out of that bait — switched to ' + stocked.name + '.', 3); }
    else { view.panel = 'shop'; toast('No bait left! Buy a pack in the shop.', 3.4); sfx.deny(); return; }
  }
  phase = 'charging';
  view.power = 0; powerDir = 1;
  view.meter = 'power';
}

function releaseCast() {
  if (phase !== 'charging') return;
  castInfo = castQuality(view.power);
  laneBoost = castInfo.lane;
  game.baitStock[game.baitId]--;
  const targetX = 520 + castInfo.distance * 9.5;
  castAnim = { t: 0, fromX: 428, fromY: 322, toX: Math.min(930, targetX), toY: 512 + (game.rng() * 40 - 10) };
  phase = 'casting';
  view.meter = null;
  view.prompt = castInfo.label;
  view.subPrompt = castInfo.distance.toFixed(0) + ' m · ' + spotById(game.spotId).name + ' · ' + baitById(game.baitId).name;
  sfx.cast();
}

function beginWait() {
  phase = 'waiting';
  waitTimer = biteDelay(game, laneBoost);
  nibbleTimer = 0.7 + game.rng() * 1.1;
  view.bobber = { x: castAnim.toX, y: castAnim.toY, nibble: 0 };
  view.particles.push(...makeSplash(castAnim.toX, castAnim.toY, 22, 0.8));
  sfx.splash();
  toast('Bait in the water… watch the bobber.', 2.2);
}

function strike() {
  if (phase === 'waiting') {
    phase = 'idle'; view.bobber = null;
    toast('Too soon — you yanked the bait away!', 2.6);
    sfx.splash();
    finishAttempt(10);
    return;
  }
  if (phase !== 'strike') return;
  fish = rollFish(game, laneBoost);
  tension = 14;
  leapT = 0;
  phase = 'reeling';
  view.meter = 'tension';
  view.promptUrgent = false;
  const sp = speciesById(fish.speciesId);
  view.fishName = sp.name; view.fishKg = fish.kg;
  view.prompt = 'HOOKED! Hold to reel — ease off on runs!';
  view.subPrompt = 'Lean A / D against the fish · red tension snaps the line';
  view.particles.push(...makeSplash(view.bobber.x, view.bobber.y, 34, 1.15));
  sfx.strike(); sfx.splash(true);
}

function finishAttempt(minutes) {
  view.bobber = null; view.fishVisual = null; view.meter = null;
  view.prompt = ''; view.subPrompt = ''; view.promptUrgent = false;
  fish = null;
  const dayOver = advanceTime(game, minutes);
  save();
  if (dayOver) {
    view.summary = endDay(game);
    phase = 'summary';
    sfx.dayEnd(view.summary.met);
    save();
  } else {
    phase = 'idle';
  }
}

function landFish() {
  const { sp, isNew } = landCatch(game, fish);
  view.catchCard = { speciesId: sp.id, kg: fish.kg, value: fish.value, isNew, age: 0 };
  phase = 'caught';
  view.meter = null; view.prompt = ''; view.subPrompt = '';
  view.particles.push(...makeSplash(520, 500, 46, 1.3));
  sfx.caught(sp.rarity); sfx.coin();
  save();
}
function dismissCatch() {
  view.catchCard = null;
  finishAttempt(34);
}

function update(dt) {
  elapsed += dt;
  view.particles = stepParticles(view.particles, dt);
  if (shot) { if (view.catchCard) view.catchCard.age += dt; return; }
  if (view.toast && elapsed > view.toastUntil) view.toast = '';
  if (view.catchCard) view.catchCard.age += dt;

  if (phase === 'charging') {
    view.power += powerDir * dt * 0.95;
    if (view.power >= 1) { view.power = 1; powerDir = -1; }
    if (view.power <= 0) { view.power = 0; powerDir = 1; }
    view.rodBend = view.power * 0.55;
    view.prompt = 'Release in the gold band…';
    view.subPrompt = '';
  } else if (phase === 'casting') {
    castAnim.t += dt / 0.72;
    const t = Math.min(1, castAnim.t);
    const x = castAnim.fromX + (castAnim.toX - castAnim.fromX) * t;
    const y = castAnim.fromY + (castAnim.toY - castAnim.fromY) * t - Math.sin(t * Math.PI) * 150;
    view.bobber = { x, y, flying: true };
    view.rodBend = Math.max(0, 0.5 - t * 0.7);
    if (t >= 1) beginWait();
  } else if (phase === 'waiting') {
    view.rodBend = 0.08;
    waitTimer -= dt; nibbleTimer -= dt;
    if (view.bobber) view.bobber.nibble = Math.max(0, (view.bobber.nibble || 0) - dt * 3);
    if (nibbleTimer <= 0 && waitTimer > 0.5) {
      nibbleTimer = 0.8 + game.rng() * 1.4;
      if (view.bobber) view.bobber.nibble = 1;
      view.prompt = '…nibble…';
      view.subPrompt = 'Wait for the plunge!';
      sfx.nibble();
    }
    if (waitTimer <= 0) {
      phase = 'strike';
      strikeTimer = 0.9;
      view.prompt = 'STRIKE!';
      view.subPrompt = 'Press SPACE / click NOW!';
      view.promptUrgent = true;
      if (view.bobber) view.particles.push(...makeSplash(view.bobber.x, view.bobber.y, 26, 1));
      sfx.bite();
    }
  } else if (phase === 'strike') {
    strikeTimer -= dt;
    if (strikeTimer <= 0) {
      toast('It spat the hook… strike faster next time.', 2.8);
      sfx.splash();
      finishAttempt(20);
    }
  } else if (phase === 'reeling' && fish) {
    const lean = held.left ? -1 : held.right ? 1 : 0;
    const before = fish.mood;
    const result = reelStep(game, fish, tension, { reeling: held.action, lean }, dt);
    tension = result.tension;
    const stats = gearStats(game.gear);
    view.tension = tension; view.tensionCap = stats.tensionCap;
    view.stamina = fish.stamina; view.distance = fish.distance;
    view.rodBend = 0.25 + (tension / stats.tensionCap) * 0.85;
    view.anglerLean = lean * 0.7 + (held.action ? -0.35 : 0.15);
    if (held.action) {
      reelClickT -= dt;
      if (reelClickT <= 0) { reelClickT = 0.09; sfx.reelTick(); }
    }
    if (fish.mood !== before) {
      if (fish.mood === 'run') {
        view.prompt = fish.dir < 0 ? '◀◀ IT RUNS LEFT — release & lean D!' : 'IT RUNS RIGHT — release & lean A! ▶▶';
        view.subPrompt = 'Holding now will spike the tension';
      } else if (fish.mood === 'leap') {
        view.prompt = "IT'S LEAPING — ease off!";
        view.subPrompt = 'Lean against the leap · red tension snaps the line';
        leapT = 0;
        sfx.leap();
        const fv = fishVisualPos();
        view.particles.push(...makeSplash(fv.x, 512, 36, 1.25));
      } else if (fish.mood === 'tired') {
        view.prompt = 'It is tiring — reel hard!';
        view.subPrompt = '';
      } else {
        view.prompt = 'Steady… hold to reel';
        view.subPrompt = '';
      }
    }
    if (fish.mood === 'leap') leapT = Math.min(1, leapT + dt / 0.75);
    if (Math.random() < dt * 7) {
      const fv = fishVisualPos();
      view.particles.push(...makeSplash(fv.x, 514, 5, 0.55));
    }
    if (result.events.includes('snapped')) {
      toast('SNAP! The line broke — ease off in the red.', 3.2);
      game.log.unshift(clockLabel(game.minutes) + ' — line snapped on a ' + speciesById(fish.speciesId).name + '.');
      sfx.snap();
      finishAttempt(26);
    } else if (result.events.includes('escaped')) {
      toast('It took all your line and vanished…', 3);
      finishAttempt(26);
    } else if (result.events.includes('caught')) {
      landFish();
    }
  } else {
    view.rodBend *= 0.92;
    view.anglerLean *= 0.92;
    if (phase === 'idle' && !view.showTitle && !view.summary) {
      view.prompt = game.baitStock[game.baitId] > 0
        ? 'Hold SPACE to cast at ' + spotById(game.spotId).name
        : 'No ' + baitById(game.baitId).name + ' left — Q to swap or B for shop';
      view.subPrompt = spotById(game.spotId).blurb;
    }
  }
}

function fishVisualPos() {
  if (!fish) return { x: 700, y: 512 };
  if (view.fishVisual && view.fishVisual.fixed) return view.fishVisual;
  const x = 470 + (fish.distance / 60) * 450 + fish.dir * (fish.mood === 'run' ? 26 : 0);
  let y = 512 + Math.sin(elapsed * 3.1) * 5;
  if (fish.mood === 'leap') y -= Math.sin(leapT * Math.PI) * 168;
  return { x, y };
}

function draw() {
  view.buttons = [];
  drawSky(ctx, game, elapsed);
  drawWater(ctx, game, elapsed);
  const { tip } = drawPierAndAngler(ctx, game, view, elapsed);

  if (phase === 'reeling' && fish) {
    const fv = fishVisualPos();
    const sp = speciesById(fish.speciesId);
    const size = 112 + Math.min(148, fish.kg * 30);
    const flop = fish.mood === 'leap' ? Math.sin(leapT * Math.PI * 2) : Math.sin(elapsed * 9) * 0.6;
    const angle = fish.mood === 'leap' ? Math.cos(leapT * Math.PI) * -0.55 * fish.dir : Math.sin(elapsed * 4) * 0.08;
    ctx.save();
    ctx.translate(fv.x, fv.y);
    ctx.rotate(angle);
    ctx.translate(-fv.x, -fv.y);
    drawFishShape(ctx, sp, fv.x, fv.y, size, fish.dir, flop);
    ctx.restore();
    const mouth = { x: fv.x + fish.dir * size * 0.48, y: fv.y - 4 };
    drawLine(ctx, tip, mouth, Math.max(4, 46 - tension * 0.4), tension / gearStats(game.gear).tensionCap);
    if (fish.mood === 'run') {
      ctx.font = font(30, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd166';
      ctx.fillText(fish.dir < 0 ? '◀ ◀ ◀' : '▶ ▶ ▶', fv.x, fv.y - size * 0.42 - 26);
    }
    // Distance marker.
    panel(ctx, fv.x - 52, 548, 104, 30, 0.75);
    ctx.font = font(14, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(Math.max(0, fish.distance).toFixed(0) + ' m out', fv.x, 564);
  } else if (view.bobber) {
    const b = view.bobber;
    drawLine(ctx, tip, { x: b.x, y: b.y - 8 }, phase === 'casting' ? 26 : 54, 0.15);
    if (!b.flying) drawBobber(ctx, b.x, b.y + (b.nibble ? b.nibble * 6 : 0), elapsed, phase === 'strike');
    else {
      ctx.fillStyle = '#e84a3c';
      ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff7ea';
      ctx.beginPath(); ctx.arc(b.x, b.y + 3, 8, 0, Math.PI); ctx.fill();
    }
    if (phase === 'strike') {
      ctx.font = font(64, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(120,20,10,0.9)';
      ctx.strokeText('!', b.x, b.y - 74 + Math.sin(elapsed * 18) * 5);
      ctx.fillStyle = '#ffd166';
      ctx.fillText('!', b.x, b.y - 74 + Math.sin(elapsed * 18) * 5);
    }
    if (phase === 'waiting' && castInfo) {
      panel(ctx, b.x - 92, b.y + 26, 184, 30, 0.72);
      ctx.font = font(13, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#dceef8';
      ctx.fillText(castInfo.distance.toFixed(0) + ' m · ' + baitById(game.baitId).name, b.x, b.y + 42);
    }
  } else if (phase === 'charging') {
    // Aim arc preview.
    ctx.strokeStyle = 'rgba(255,233,168,0.75)';
    ctx.lineWidth = 2.4; ctx.setLineDash([7, 8]);
    ctx.beginPath();
    const tx = Math.min(930, 520 + castQuality(view.power).distance * 9.5);
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + tx) / 2, 210, tx, 512);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(tx, 514, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
  }

  drawSplash(ctx, view.particles);
  drawSelectors(ctx, game, view.buttons);
  drawRightRail(ctx, game, view, view.buttons);
  drawTopBar(ctx, game);
  drawPrompt(ctx, view, elapsed);
  drawMeter(ctx, view);
  drawTitleCard(ctx, view);
  drawCatchCard(ctx, game, view, elapsed);
  drawSummary(ctx, game, view, view.buttons);
  drawBottomBar(ctx, game, view);
}

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---- input ----
function pressAction() {
  ensureAudio();
  if (phase === 'strike' || phase === 'waiting') strike();
  else if (phase === 'caught') dismissCatch();
  else if (phase === 'summary') { view.summary = null; phase = 'idle'; }
  else startCharge();
  held.action = true;
}
function releaseAction() {
  held.action = false;
  if (phase === 'charging') releaseCast();
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    if (k === 'enter' && phase === 'summary') { view.summary = null; phase = 'idle'; return; }
    pressAction();
  } else if (k === 'a' || k === 'arrowleft') held.left = true;
  else if (k === 'd' || k === 'arrowright') held.right = true;
  else if (['1', '2', '3', '4'].includes(k)) { ensureAudio(); setSpot(SPOTS[Number(k) - 1].id); }
  else if (k === 'q') { ensureAudio(); cycleBait(); }
  else if (k === 'b') view.panel = view.panel === 'shop' ? 'log' : 'shop';
  else if (k === 'j') view.panel = view.panel === 'journal' ? 'log' : 'journal';
  else if (k === 'l') view.panel = 'log';
  else if (k === 'h') view.panel = view.panel === 'help' ? 'log' : 'help';
  else if (k === 'm') toast(toggleMute() ? 'Sound off' : 'Sound on', 1.6);
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === ' ') releaseAction();
  else if (k === 'a' || k === 'arrowleft') held.left = false;
  else if (k === 'd' || k === 'arrowright') held.right = false;
});

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  const cx = (e.touches ? e.touches[0].clientX : e.clientX);
  const cy = (e.touches ? e.touches[0].clientY : e.clientY);
  return { x: (cx - rect.left) * (W / rect.width), y: (cy - rect.top) * (H / rect.height) };
}
function buttonAt(pos) {
  return view.buttons.find((b) => pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h);
}
function handleButton(id) {
  ensureAudio();
  if (id.startsWith('spot:')) setSpot(id.slice(5));
  else if (id.startsWith('bait:')) setBait(id.slice(5));
  else if (id.startsWith('tab:')) { view.panel = id.slice(4); sfx.click(); }
  else if (id.startsWith('buyBait:')) {
    const r = buyBait(game, id.slice(8));
    view.shopMsg = r.ok ? 'Bought ' + baitById(id.slice(8)).name + ' pack for ' + r.cost + ' c.' : r.why + '.';
    if (r.ok) { sfx.buy(); save(); } else sfx.deny();
  } else if (id.startsWith('buyGear:')) {
    const r = buyGear(game, id.slice(8));
    view.shopMsg = r.ok ? 'Now using ' + r.tier.name + '!' : r.why + '.';
    if (r.ok) { sfx.buy(); save(); } else sfx.deny();
  } else if (id === 'nextDay') { view.summary = null; phase = 'idle'; }
}
canvas.addEventListener('mousedown', (e) => {
  const btn = buttonAt(canvasPos(e));
  pressButton = btn ? btn.id : null;
  if (btn) handleButton(btn.id);
  else pressAction();
});
window.addEventListener('mouseup', () => { if (!pressButton) releaseAction(); pressButton = null; });
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const btn = buttonAt(canvasPos(e));
  pressButton = btn ? btn.id : null;
  if (btn) handleButton(btn.id);
  else pressAction();
}, { passive: false });
canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  if (!pressButton) releaseAction();
  pressButton = null;
}, { passive: false });

// ---- deterministic screenshot scenes (?shot=cover|bite|catch|shop) ----
function seedJournal(entries) {
  for (const [id, count, best] of entries) game.journal[id] = { count, bestKg: best };
}
function setupShot(name) {
  view.showTitle = false;
  if (name === 'cover') {
    game.minutes = 17 * 60 + 42;
    game.spotId = 'rocks'; game.baitId = 'glow';
    game.baitStock = { worm: 6, shrimp: 4, corn: 3, glow: 2 };
    game.gear = { rod: 1, reel: 1, line: 1, cooler: 0, lantern: 1 };
    game.coins = 486; game.dayCoins = 274;
    game.weather = { id: 'overcast', name: 'Silver overcast', icon: 'cloud', bite: 1.1, rare: 1.25, note: 'Shy fish feed all day.' };
    game.caughtToday = [
      { speciesId: 'perch', kg: 1.12, value: 16 }, { speciesId: 'bream', kg: 1.84, value: 34 },
      { speciesId: 'catfish', kg: 3.4, value: 41 }, { speciesId: 'koi', kg: 2.26, value: 72 },
      { speciesId: 'sprat', kg: 0.34, value: 6 }, { speciesId: 'eel', kg: 1.18, value: 63 },
      { speciesId: 'perch', kg: 0.92, value: 13 },
    ];
    seedJournal([['sprat', 5, 0.44], ['perch', 4, 1.31], ['dace', 2, 0.71], ['catfish', 2, 3.4], ['bream', 1, 1.84], ['koi', 1, 2.26], ['eel', 1, 1.18]]);
    game.log = [
      '17:18 — Glass Eel 1.18 kg · +63 coins · NEW!',
      '16:41 — Ember Koi 2.26 kg · +72 coins · NEW!',
      '15:52 — Mudwhisker 3.40 kg · +41 coins',
      '14:30 — weather turns: Silver overcast.',
      '13:57 — Moon Bream 1.84 kg · +34 coins',
    ];
    fish = { speciesId: 'king', kg: 4.82, value: 388, strength: 1.5, stamina: 46, distance: 21, dir: 1, mood: 'leap', moodTimer: 99, leaps: 2 };
    tension = 97; leapT = 0.42;
    phase = 'reeling';
    view.meter = 'tension'; view.tension = 97; view.tensionCap = 118;
    view.stamina = 46; view.distance = 21; view.fishName = 'Tide King'; view.fishKg = 4.82;
    view.rodBend = 0.92; view.anglerLean = -0.6;
    view.fishVisual = { x: 672, y: 352, fixed: true };
    view.prompt = "IT'S LEAPING — ease off!";
    view.subPrompt = 'Tide King on a Glow Lure · lean A against the leap';
    view.particles.push(...makeSplash(672, 512, 42, 1.35));
    view.panel = 'log';
  } else if (name === 'bite') {
    game.minutes = 8 * 60 + 24;
    game.spotId = 'reeds'; game.baitId = 'corn';
    game.baitStock = { worm: 7, shrimp: 2, corn: 4, glow: 1 };
    game.coins = 132; game.dayCoins = 58;
    game.weather = { id: 'breeze', name: 'Soft breeze', icon: 'wind', bite: 1.15, rare: 1.05, note: 'Ripples hide your line.' };
    game.caughtToday = [
      { speciesId: 'dace', kg: 0.62, value: 12 }, { speciesId: 'perch', kg: 1.05, value: 15 },
      { speciesId: 'koi', kg: 1.74, value: 48 },
    ];
    seedJournal([['sprat', 3, 0.4], ['perch', 2, 1.05], ['dace', 1, 0.62], ['koi', 1, 1.74]]);
    game.log = ['08:02 — Ember Koi 1.74 kg · +48 coins · NEW!', '07:31 — Amber Perch 1.05 kg · +15 coins', '06:58 — Reed Dace 0.62 kg · +12 coins'];
    castInfo = { label: 'Perfect cast!', lane: 1.35, distance: 31 };
    phase = 'strike'; strikeTimer = 99;
    view.bobber = { x: 812, y: 520, nibble: 1 };
    view.rodBend = 0.34;
    view.prompt = 'STRIKE!';
    view.subPrompt = 'Press SPACE / click NOW!';
    view.promptUrgent = true;
    view.particles.push(...makeSplash(812, 520, 30, 1.05));
    view.panel = 'journal';
  } else if (name === 'catch') {
    game.minutes = 9 * 60 + 6;
    game.spotId = 'pier'; game.baitId = 'worm';
    game.coins = 214; game.dayCoins = 126;
    game.caughtToday = [
      { speciesId: 'sprat', kg: 0.3, value: 6 }, { speciesId: 'perch', kg: 0.88, value: 13 },
      { speciesId: 'bream', kg: 1.4, value: 26 }, { speciesId: 'koi', kg: 2.26, value: 72 },
    ];
    seedJournal([['sprat', 4, 0.44], ['perch', 3, 1.2], ['bream', 1, 1.4], ['koi', 1, 2.26]]);
    game.log = ['09:06 — Ember Koi 2.26 kg · +72 coins · NEW!', '08:22 — Moon Bream 1.40 kg · +26 coins'];
    phase = 'caught';
    view.catchCard = { speciesId: 'koi', kg: 2.26, value: 72, isNew: true, age: 1 };
    view.panel = 'log';
  } else if (name === 'shop') {
    game.minutes = 13 * 60 + 15;
    game.spotId = 'channel'; game.baitId = 'shrimp';
    game.baitStock = { worm: 5, shrimp: 6, corn: 2, glow: 2 };
    game.gear = { rod: 1, reel: 1, line: 0, cooler: 1, lantern: 0 };
    game.coins = 642; game.dayCoins = 338;
    game.caughtToday = [
      { speciesId: 'pike', kg: 3.8, value: 64 }, { speciesId: 'catfish', kg: 2.9, value: 38 },
      { speciesId: 'sturgeon', kg: 6.4, value: 132 },
    ];
    seedJournal([['sprat', 6, 0.44], ['perch', 5, 1.31], ['dace', 2, 0.71], ['catfish', 3, 3.4], ['pike', 2, 3.8], ['sturgeon', 1, 6.4], ['bream', 1, 1.84]]);
    game.log = ['12:48 — Old Sturgeon 6.40 kg · +132 coins · NEW!', '11:20 — Channel Pike 3.80 kg · +64 coins'];
    phase = 'idle';
    view.panel = 'shop';
    view.prompt = 'Goal reached — spend it or keep fishing?';
    view.subPrompt = 'Gear changes tension, reel speed, value and dusk luck';
  }
}

load();
if (shot) setupShot(shot);

// Hooks for the headless playtest (and curious players in devtools).
window.__lantern = {
  game, view,
  phase: () => phase,
  press: pressAction, release: releaseAction,
  setSpot, setBait,
  state: () => ({
    phase, coins: game.coins, dayCoins: game.dayCoins, caught: game.caughtToday.length,
    minutes: game.minutes, spot: game.spotId, bait: game.baitId,
    fish: fish ? { species: fish.speciesId, distance: fish.distance, stamina: fish.stamina, mood: fish.mood } : null,
    tension, prompt: view.prompt, panel: view.panel,
  }),
};

requestAnimationFrame(frame);
