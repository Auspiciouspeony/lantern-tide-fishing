// Lantern Tide — catalogue data: species, fishing spots, baits, weather and the tackle shop.
// Every name, fish and price here is original to this game. The engine reads these tables;
// the renderer reads the colour/shape fields, so a species looks like itself everywhere it appears.

export const SPOTS = [
  {
    id: 'pier', key: '1', name: 'Dawn Pier', depth: 'Shallows · 2 m',
    blurb: 'Friendly water under the boards. Small fish, fast bites, perfect warm-up.',
    sky: ['#ffd9a0', '#ffb27d', '#7ec8e3'], water: ['#2e8fb8', '#1668a0', '#0b4a7d'],
    biteSpeed: 1.25, rareBoost: 0.8, silhouette: 'pier',
  },
  {
    id: 'reeds', key: '2', name: 'Reed Bend', depth: 'Weed beds · 4 m',
    blurb: 'Lily pads and slow current. Patient fish hide in the green shadows.',
    sky: ['#cdeed3', '#9fd8b4', '#6fb7c9'], water: ['#2f9e8f', '#177a72', '#0b5560'],
    biteSpeed: 1.0, rareBoost: 1.0, silhouette: 'reeds',
  },
  {
    id: 'channel', key: '3', name: 'Deep Channel', depth: 'Open water · 11 m',
    blurb: 'The river runs cold and fast here. Big shoulders, bigger tempers.',
    sky: ['#bcd9ff', '#8fb8ec', '#5d8fd0'], water: ['#2563b8', '#174a94', '#0d3370'],
    biteSpeed: 0.85, rareBoost: 1.35, silhouette: 'channel',
  },
  {
    id: 'rocks', key: '4', name: 'Lantern Rocks', depth: 'Rock pools · 6 m',
    blurb: 'Old lanterns glow over black stone. Strange fish rise at dusk.',
    sky: ['#f7c8d8', '#c99bd8', '#5d6fb8'], water: ['#3a5fa8', '#274a8f', '#162c63'],
    biteSpeed: 0.9, rareBoost: 1.6, silhouette: 'rocks',
  },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', icon: 'worm', price: 2, pack: 5, blurb: 'Honest and wriggly. Everything nibbles it.' },
  { id: 'shrimp', name: 'River Shrimp', icon: 'shrimp', price: 5, pack: 5, blurb: 'Channel fish cannot resist the snap.' },
  { id: 'corn', name: 'Golden Corn', icon: 'corn', price: 4, pack: 5, blurb: 'Sweet kernels for reed-bed grazers.' },
  { id: 'glow', name: 'Glow Lure', icon: 'lure', price: 9, pack: 3, blurb: 'A tiny lantern on a hook. Dusk magic.' },
];

export const WEATHERS = [
  { id: 'sunny', name: 'Golden sun', icon: 'sun', bite: 1.0, rare: 1.0, note: 'Calm surface, honest bites.' },
  { id: 'breeze', name: 'Soft breeze', icon: 'wind', bite: 1.15, rare: 1.05, note: 'Ripples hide your line.' },
  { id: 'overcast', name: 'Silver overcast', icon: 'cloud', bite: 1.1, rare: 1.25, note: 'Shy fish feed all day.' },
  { id: 'rain', name: 'Warm rain', icon: 'rain', bite: 1.3, rare: 1.45, note: 'The river wakes up hungry.' },
];

// shape drives the painted silhouette: perch / eel / round / long / flat / whisker / koi / ray
export const SPECIES = [
  { id: 'sprat', name: 'Dawn Sprat', rarity: 'Common', shape: 'perch', body: '#9fd4e8', belly: '#eaf7ff', fin: '#5aa7c9', stripe: '#3d7ea6',
    minKg: 0.1, maxKg: 0.5, baseValue: 6, strength: 0.35, spots: ['pier', 'reeds'], baits: ['worm', 'corn'], hours: [6, 12], blurb: 'Silver commas that school under the pier at first light.' },
  { id: 'perch', name: 'Amber Perch', rarity: 'Common', shape: 'perch', body: '#f2a65a', belly: '#ffe3b3', fin: '#d96f32', stripe: '#9c4a1f',
    minKg: 0.3, maxKg: 1.4, baseValue: 11, strength: 0.5, spots: ['pier', 'reeds', 'channel'], baits: ['worm', 'shrimp'], hours: [6, 19], blurb: 'Striped, spiky and full of opinions.' },
  { id: 'dace', name: 'Reed Dace', rarity: 'Common', shape: 'long', body: '#a8c686', belly: '#f2f7d9', fin: '#6f9a4e', stripe: '#4c7234',
    minKg: 0.2, maxKg: 0.9, baseValue: 9, strength: 0.45, spots: ['reeds'], baits: ['corn', 'worm'], hours: [7, 17], blurb: 'Threads the lily stems like green ribbon.' },
  { id: 'catfish', name: 'Mudwhisker', rarity: 'Uncommon', shape: 'whisker', body: '#7a6a8f', belly: '#cbb8dd', fin: '#57456e', stripe: '#45355c',
    minKg: 1.2, maxKg: 4.5, baseValue: 26, strength: 0.85, spots: ['reeds', 'channel'], baits: ['shrimp', 'worm'], hours: [12, 19], blurb: 'Whiskers first, questions later. Pulls like a wet rug.' },
  { id: 'pike', name: 'Channel Pike', rarity: 'Uncommon', shape: 'long', body: '#5f8f6a', belly: '#dcebc8', fin: '#3c6647', stripe: '#2c4f36',
    minKg: 1.0, maxKg: 5.0, baseValue: 30, strength: 1.0, spots: ['channel', 'reeds'], baits: ['shrimp', 'glow'], hours: [6, 19], blurb: 'A green torpedo with a grin full of needles.' },
  { id: 'bream', name: 'Moon Bream', rarity: 'Uncommon', shape: 'round', body: '#c9b8e8', belly: '#f3ecff', fin: '#9a7fc9', stripe: '#7a5fae',
    minKg: 0.6, maxKg: 2.2, baseValue: 22, strength: 0.6, spots: ['pier', 'rocks'], baits: ['corn', 'glow'], hours: [15, 19], blurb: 'Round as a coin, pale as moonrise.' },
  { id: 'eel', name: 'Glass Eel', rarity: 'Rare', shape: 'eel', body: '#8fe3d4', belly: '#e6fff8', fin: '#4fb8a5', stripe: '#2f8a7a',
    minKg: 0.4, maxKg: 1.6, baseValue: 44, strength: 0.75, spots: ['rocks', 'channel'], baits: ['glow', 'shrimp'], hours: [16, 19], blurb: 'Nearly transparent, entirely uncooperative.' },
  { id: 'koi', name: 'Ember Koi', rarity: 'Rare', shape: 'koi', body: '#ff8a5c', belly: '#fff1e0', fin: '#e85d3d', stripe: '#c23b22',
    minKg: 0.8, maxKg: 3.2, baseValue: 58, strength: 0.8, spots: ['reeds', 'rocks'], baits: ['corn', 'glow'], hours: [6, 10], blurb: 'A slow flame drifting through cool water.' },
  { id: 'sturgeon', name: 'Old Sturgeon', rarity: 'Rare', shape: 'long', body: '#6b7f96', belly: '#d7e2ee', fin: '#46586e', stripe: '#33445a',
    minKg: 3.0, maxKg: 9.0, baseValue: 85, strength: 1.35, spots: ['channel'], baits: ['shrimp'], hours: [6, 19], blurb: 'Older than the pier. Treat it with respect and strong line.' },
  { id: 'lantern', name: 'Lanternfish', rarity: 'Epic', shape: 'round', body: '#ffd166', belly: '#fff3cf', fin: '#f0a832', stripe: '#c47b14',
    minKg: 0.5, maxKg: 1.8, baseValue: 120, strength: 0.9, spots: ['rocks'], baits: ['glow'], hours: [17, 19], blurb: 'Carries its own light. The rocks answer with theirs.' },
  { id: 'king', name: 'Tide King', rarity: 'Legendary', shape: 'koi', body: '#f6c453', belly: '#fff7dd', fin: '#d98e1f', stripe: '#a86a0d',
    minKg: 2.5, maxKg: 6.5, baseValue: 240, strength: 1.5, spots: ['rocks', 'channel'], baits: ['glow', 'shrimp'], hours: [17, 19], blurb: 'Gold scales, crown fin. One per season, if the river allows.' },
  { id: 'boot', name: 'Old Boot', rarity: 'Junk', shape: 'boot', body: '#8a6a4a', belly: '#b08a5f', fin: '#6b4f33', stripe: '#543d27',
    minKg: 0.7, maxKg: 0.9, baseValue: 1, strength: 0.25, spots: ['pier', 'reeds', 'channel', 'rocks'], baits: ['worm', 'shrimp', 'corn', 'glow'], hours: [6, 19], blurb: 'Left foot. The river keeps the right one as a deposit.' },
];

export const RARITY_STYLE = {
  Common: { color: '#bfe3f2', weight: 100 },
  Uncommon: { color: '#9fe8b0', weight: 30 },
  Rare: { color: '#8fc7ff', weight: 9 },
  Epic: { color: '#d8a7ff', weight: 3 },
  Legendary: { color: '#ffd166', weight: 1.1 },
  Junk: { color: '#c9b8a3', weight: 7 },
};

// Tackle upgrades: each tier visibly changes play (tension headroom, reel speed, value, dusk reach).
export const SHOP = [
  { id: 'rod', name: 'Rod', icon: 'rod', tiers: [
    { name: 'Bamboo Rod', price: 0, note: 'Tension cap 100.' },
    { name: 'Cedar Rod', price: 90, note: 'Tension cap 118.' },
    { name: 'Lanternwood Rod', price: 240, note: 'Tension cap 140.' },
  ] },
  { id: 'reel', name: 'Reel', icon: 'reel', tiers: [
    { name: 'Tin Reel', price: 0, note: 'Reel speed 1.0x.' },
    { name: 'Brass Reel', price: 80, note: 'Reel speed 1.3x.' },
    { name: 'Clockwork Reel', price: 220, note: 'Reel speed 1.65x.' },
  ] },
  { id: 'line', name: 'Line', icon: 'line', tiers: [
    { name: 'Hemp Line', price: 0, note: 'Snaps at max tension.' },
    { name: 'Silk Line', price: 70, note: 'Tension 25% slower.' },
    { name: 'Moonthread Line', price: 200, note: 'Tension 45% slower.' },
  ] },
  { id: 'cooler', name: 'Cooler', icon: 'cooler', tiers: [
    { name: 'Wicker Basket', price: 0, note: 'Face-value sales.' },
    { name: 'Ice Cooler', price: 110, note: '+25% sale value.' },
    { name: 'Lantern Cooler', price: 280, note: '+55% sale value.' },
  ] },
  { id: 'lantern', name: 'Lantern', icon: 'lantern', tiers: [
    { name: 'No Lantern', price: 0, note: 'Dusk is just dark.' },
    { name: 'Paper Lantern', price: 100, note: 'Dusk rares x2.' },
    { name: 'Tide Lantern', price: 260, note: 'Dusk rares x3.' },
  ] },
];

export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 19;
export const DAY_GOAL_COINS = 320;
export const START_COINS = 45;

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function spotById(id) { return SPOTS.find((s) => s.id === id); }
export function baitById(id) { return BAITS.find((b) => b.id === id); }
