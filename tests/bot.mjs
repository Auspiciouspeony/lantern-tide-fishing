// Headless balance bot: plays whole days through the real engine with a
// sensible policy (right spot/bait for the hour, ease off on runs, lean
// against the fish, buy gear when affordable). Run: node tests/bot.mjs
import { createGame, rollFish, reelStep, landCatch, advanceTime, endDay, buyBait, buyGear, gearStats } from '../game/src/engine.js';

function playDay(game, stats) {
  let guard = 0;
  while (game.minutes < 19 * 60 && guard++ < 200) {
    const hour = game.minutes / 60;
    // Policy: reeds+corn morning, channel+shrimp midday, rocks+glow at dusk.
    if (hour < 10) { game.spotId = 'reeds'; game.baitId = 'corn'; }
    else if (hour < 16.5) { game.spotId = 'channel'; game.baitId = 'shrimp'; }
    else { game.spotId = 'rocks'; game.baitId = 'glow'; }
    if (game.baitStock[game.baitId] <= 0) {
      const r = buyBait(game, game.baitId);
      if (!r.ok) { game.spotId = 'pier'; game.baitId = 'worm'; if (game.baitStock.worm <= 0) buyBait(game, 'worm'); }
    }
    game.baitStock[game.baitId]--;
    stats.casts++;
    if (game.rng() < 0.08) { stats.missedStrikes++; advanceTime(game, 20); continue; }
    const fish = rollFish(game, 1.35);
    let tension = 14, outcome = null, ticks = 0;
    while (!outcome && ticks++ < 4000) {
      const cap = gearStats(game.gear).tensionCap;
      const reeling = tension < cap * 0.68 && fish.mood !== 'leap' && !(fish.mood === 'run' && tension > cap * 0.4);
      const r = reelStep(game, fish, tension, { reeling, lean: -fish.dir }, 0.05);
      tension = r.tension;
      if (r.events.includes('caught')) outcome = 'caught';
      else if (r.events.includes('snapped')) outcome = 'snapped';
      else if (r.events.includes('escaped')) outcome = 'escaped';
    }
    if (outcome === 'caught') { landCatch(game, fish); stats.landed++; stats.earned += fish.value; }
    else if (outcome === 'snapped') stats.snapped++;
    else stats.escaped++;
    advanceTime(game, 34);
  }
  return endDay(game);
}

const stats = { casts: 0, landed: 0, snapped: 0, escaped: 0, missedStrikes: 0, earned: 0 };
let goalsMet = 0, days = 0;
for (let seed = 1; seed <= 60; seed++) {
  const game = createGame(seed * 7919);
  // start exactly like a new player: 45 coins, starter gear
  for (let d = 0; d < 5; d++) {
    for (const id of ['rod', 'reel', 'line', 'cooler', 'lantern']) buyGear(game, id);
    const summary = playDay(game, stats);
    days++;
    if (summary.met) goalsMet++;
    if (!Number.isFinite(game.coins) || game.coins < 0) throw new Error('economy broke: ' + game.coins);
  }
}
console.log(JSON.stringify({
  days, casts: stats.casts, landed: stats.landed,
  catchRate: +(stats.landed / stats.casts).toFixed(3),
  snapped: stats.snapped, escaped: stats.escaped, missedStrikes: stats.missedStrikes,
  avgCoinsPerDay: Math.round(stats.earned / days),
  goalHitRate: +(goalsMet / days).toFixed(3),
}, null, 1));
if (stats.landed / stats.casts < 0.55) { console.error('FAIL: catch rate too low'); process.exit(1); }
console.log('BOT OK');
