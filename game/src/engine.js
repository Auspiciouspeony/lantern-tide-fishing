// Lantern Tide — pure game engine. No DOM, no canvas: the browser shell and the
// headless bot both drive these exact functions, so balance tested in Node is
// the balance players feel. All randomness flows through a seeded RNG.

import {
  SPOTS, BAITS, WEATHERS, SPECIES, RARITY_STYLE, SHOP,
  DAY_START_HOUR, DAY_END_HOUR, DAY_GOAL_COINS, START_COINS,
  speciesById, spotById,
} from './data.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function gearStats(gear) {
  return {
    tensionCap: [100, 118, 140][gear.rod],
    calm: [1, 0.88, 0.76][gear.rod],
    reelSpeed: [1, 1.3, 1.65][gear.reel],
    tensionRate: [1, 0.75, 0.55][gear.line],
    valueMult: [1, 1.25, 1.55][gear.cooler],
    duskMult: [1, 2, 3][gear.lantern],
  };
}

export function createGame(seed = 1) {
  const rng = makeRng(seed);
  return {
    rng,
    day: 1,
    minutes: DAY_START_HOUR * 60,
    coins: START_COINS,
    dayCoins: 0,
    goal: DAY_GOAL_COINS,
    spotId: 'pier',
    baitId: 'worm',
    baitStock: { worm: 8, shrimp: 2, corn: 3, glow: 1 },
    gear: { rod: 0, reel: 0, line: 0, cooler: 0, lantern: 0 },
    weather: WEATHERS[Math.floor(rng() * WEATHERS.length)],
    caughtToday: [],
    journal: {}, // speciesId -> {count, bestKg}
    records: { biggestKg: 0, biggestName: '—', bestDayCoins: 0, totalCaught: 0, goalsMet: 0 },
    log: ['Day 1 dawns over Dawn Pier. Goal: earn ' + DAY_GOAL_COINS + ' coins before 19:00.'],
    phase: 'idle', // idle | charging | waiting | strike | reeling | caught | summary
  };
}

export function clockLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function dayPart(minutes) {
  const h = minutes / 60;
  if (h < 9) return 'Dawn';
  if (h < 12) return 'Morning';
  if (h < 15) return 'Midday';
  if (h < 17.5) return 'Afternoon';
  return 'Dusk';
}

// Cast quality from the power meter: the sweet band lands the bait in the feeding lane.
export function castQuality(power) {
  if (power >= 0.62 && power <= 0.86) return { label: 'Perfect cast!', lane: 1.35, distance: 18 + power * 22 };
  if (power > 0.86) return { label: 'Overcast — deep splash', lane: 0.9, distance: 18 + power * 26 };
  if (power >= 0.35) return { label: 'Good cast', lane: 1.1, distance: 12 + power * 24 };
  return { label: 'Short cast', lane: 0.75, distance: 6 + power * 16 };
}

export function speciesWeights(game) {
  const spot = spotById(game.spotId);
  const hour = game.minutes / 60;
  const stats = gearStats(game.gear);
  const rows = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(game.spotId)) continue;
    let w = RARITY_STYLE[sp.rarity].weight;
    if (sp.baits.includes(game.baitId)) w *= 2.4; else w *= 0.35;
    const inHours = hour >= sp.hours[0] && hour <= sp.hours[1];
    w *= inHours ? 1.6 : 0.12;
    if (sp.rarity === 'Rare' || sp.rarity === 'Epic' || sp.rarity === 'Legendary') {
      w *= spot.rareBoost * game.weather.rare;
      if (hour >= 17) w *= stats.duskMult;
    }
    if (sp.rarity === 'Junk') w *= 0.7;
    rows.push({ sp, w });
  }
  return rows;
}

export function pickSpecies(game, laneBoost = 1) {
  const rows = speciesWeights(game);
  let total = 0;
  for (const r of rows) {
    if (r.sp.rarity !== 'Common' && r.sp.rarity !== 'Junk') r.w *= laneBoost;
    total += r.w;
  }
  let roll = game.rng() * total;
  for (const r of rows) {
    roll -= r.w;
    if (roll <= 0) return r.sp;
  }
  return rows[rows.length - 1].sp;
}

export function rollFish(game, laneBoost = 1) {
  const sp = pickSpecies(game, laneBoost);
  const t = Math.pow(game.rng(), 1.6); // most fish modest, a few are trophies
  const kg = +(sp.minKg + (sp.maxKg - sp.minKg) * t).toFixed(2);
  const sizeRatio = sp.maxKg > sp.minKg ? (kg - sp.minKg) / (sp.maxKg - sp.minKg) : 0;
  const stats = gearStats(game.gear);
  const value = Math.max(1, Math.round(sp.baseValue * (0.5 + sizeRatio * 1.15) * stats.valueMult));
  return {
    speciesId: sp.id, kg, value,
    strength: sp.strength * (0.75 + sizeRatio * 0.7),
    stamina: 55 + sp.strength * 55 + sizeRatio * 40,
    distance: 26 + sp.strength * 14,
    dir: game.rng() < 0.5 ? -1 : 1,
    mood: 'calm', moodTimer: 0.8 + game.rng() * 1.2, leaps: 0,
  };
}

export function biteDelay(game, laneBoost = 1) {
  const spot = spotById(game.spotId);
  const base = 2.6 + game.rng() * 3.4;
  return base / (spot.biteSpeed * game.weather.bite * laneBoost);
}

// One reeling tick. input: {reeling:boolean, lean:-1|0|1}
// Returns events: 'run' | 'leap' | 'tired' | 'caught' | 'snapped' | 'escaped'
export function reelStep(game, fish, tension, input, dt) {
  const stats = gearStats(game.gear);
  const events = [];
  fish.moodTimer -= dt;
  if (fish.moodTimer <= 0) {
    const tired = fish.stamina <= 0;
    const roll = game.rng();
    if (tired) { fish.mood = 'tired'; fish.moodTimer = 1.4; events.push('tired'); }
    else if (roll < 0.34) { fish.mood = 'run'; fish.dir = game.rng() < 0.5 ? -1 : 1; fish.moodTimer = 0.9 + game.rng() * 0.9; events.push('run'); }
    else if (roll < 0.5 && fish.strength > 0.7) { fish.mood = 'leap'; fish.leaps++; fish.moodTimer = 0.75; events.push('leap'); }
    else { fish.mood = 'calm'; fish.moodTimer = 0.9 + game.rng() * 1.3; }
  }
  const leanMatch = input.lean === -fish.dir; // lean against the run
  let dTension = -26 * dt; // line relaxes when you give slack
  let dDistance = 0;
  if (input.reeling) {
    const fight = fish.mood === 'run' ? 2.1 : fish.mood === 'leap' ? 1.7 : fish.mood === 'tired' ? 0.45 : 1.0;
    dTension = (15 + fish.strength * 20 * fight * stats.calm) * stats.tensionRate * dt;
    if (leanMatch) dTension *= 0.55;
    const gain = (5.2 * stats.reelSpeed) / (0.6 + fish.strength);
    dDistance = -(fish.mood === 'run' ? gain * 0.25 : fish.mood === 'tired' ? gain * 1.5 : gain) * dt;
    fish.stamina -= (fish.mood === 'run' ? 15 : 9) * dt;
  } else {
    dDistance = (fish.mood === 'run' ? 3.4 * fish.strength : 0.7) * dt; // fish takes line back
    fish.stamina = Math.min(120, fish.stamina + 2.2 * dt);
  }
  if (fish.mood === 'leap' && input.reeling && !leanMatch) dTension += 16 * dt;
  tension = Math.max(0, tension + dTension);
  fish.distance = Math.max(0, Math.min(60, fish.distance + dDistance));
  if (tension >= stats.tensionCap) events.push('snapped');
  else if (fish.distance <= 0.5) events.push('caught');
  else if (fish.distance >= 59.5) events.push('escaped');
  return { tension, events };
}

export function landCatch(game, fish) {
  const sp = speciesById(fish.speciesId);
  game.coins += fish.value;
  game.dayCoins += fish.value;
  game.caughtToday.push({ speciesId: sp.id, kg: fish.kg, value: fish.value });
  const j = game.journal[sp.id] || { count: 0, bestKg: 0 };
  const isNew = j.count === 0;
  j.count++; j.bestKg = Math.max(j.bestKg, fish.kg);
  game.journal[sp.id] = j;
  game.records.totalCaught++;
  if (fish.kg > game.records.biggestKg) { game.records.biggestKg = fish.kg; game.records.biggestName = sp.name; }
  game.log.unshift(clockLabel(game.minutes) + ' — ' + sp.name + ' ' + fish.kg.toFixed(2) + ' kg · +' + fish.value + ' coins' + (isNew ? ' · NEW!' : ''));
  return { sp, isNew };
}

export function advanceTime(game, minutes) {
  game.minutes += minutes;
  // Weather drifts as the day wears on.
  if (game.rng() < 0.22) {
    const next = WEATHERS[Math.floor(game.rng() * WEATHERS.length)];
    if (next.id !== game.weather.id) {
      game.weather = next;
      game.log.unshift(clockLabel(game.minutes) + ' — weather turns: ' + next.name + '. ' + next.note);
    }
  }
  return game.minutes >= DAY_END_HOUR * 60;
}

export function endDay(game) {
  const met = game.dayCoins >= game.goal;
  if (met) { game.records.goalsMet++; game.coins += 60; }
  game.records.bestDayCoins = Math.max(game.records.bestDayCoins, game.dayCoins);
  const summary = {
    day: game.day, caught: game.caughtToday.length, coins: game.dayCoins,
    goal: game.goal, met, bonus: met ? 60 : 0,
    best: game.caughtToday.slice().sort((a, b) => b.value - a.value)[0] || null,
  };
  game.day++;
  game.minutes = DAY_START_HOUR * 60;
  game.dayCoins = 0;
  game.caughtToday = [];
  game.goal = Math.round(DAY_GOAL_COINS * (1 + (game.day - 1) * 0.18));
  game.weather = WEATHERS[Math.floor(game.rng() * WEATHERS.length)];
  game.log.unshift('Day ' + game.day + ' dawns. ' + game.weather.name + '. Goal: ' + game.goal + ' coins.');
  return summary;
}

export function buyBait(game, baitId) {
  const bait = BAITS.find((b) => b.id === baitId);
  const cost = bait.price * bait.pack;
  if (game.coins < cost) return { ok: false, why: 'Not enough coins' };
  game.coins -= cost;
  game.baitStock[baitId] += bait.pack;
  return { ok: true, cost };
}

export function buyGear(game, gearId) {
  const item = SHOP.find((s) => s.id === gearId);
  const tier = game.gear[gearId];
  if (tier >= item.tiers.length - 1) return { ok: false, why: 'Already the best' };
  const next = item.tiers[tier + 1];
  if (game.coins < next.price) return { ok: false, why: 'Not enough coins' };
  game.coins -= next.price;
  game.gear[gearId]++;
  game.log.unshift('Bought ' + next.name + ' for ' + next.price + ' coins.');
  return { ok: true, tier: next };
}

export function discoveredCount(game) { return Object.keys(game.journal).length; }
export { SPOTS, BAITS, WEATHERS, SPECIES, SHOP };
