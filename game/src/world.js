// Emberfall Vale — world data. Original names, places and layout.
// A 4800x3600 vale: meadow (south-west), pinewood (north-west),
// sun-scorched flats (south-east) and frostfields (north-east), split by
// Lake Miren in the middle and joined by roads you can walk or drive.

export const WORLD = { w: 4800, h: 3600 };
export const LAKE = { x: 2400, y: 1800, rx: 620, ry: 420 };

export const LANDMARKS = [
  { id: 'lumenford', name: 'Lumenford Village', x: 760, y: 2820, kind: 'village', biome: 'Meadow' },
  { id: 'pinewatch', name: 'Pinewatch Tower', x: 820, y: 640, kind: 'tower', biome: 'Pinewood' },
  { id: 'sunspire', name: 'Sunspire Ruins', x: 3980, y: 2860, kind: 'ruins', biome: 'Sunflats' },
  { id: 'frostgate', name: 'Frostgate Keep', x: 4020, y: 620, kind: 'keep', biome: 'Frostfields' },
  { id: 'miren', name: 'Lake Miren & the Long Bridge', x: 2400, y: 1800, kind: 'lake', biome: 'The Crossing' },
  { id: 'embergrove', name: 'Embergrove', x: 1650, y: 1150, kind: 'grove', biome: 'Pinewood' },
];

// Roads are polylines; the east-west road crosses Lake Miren on the Long Bridge.
export const ROADS = [
  [[760, 2820], [1500, 2520], [2050, 2050], [2400, 1800], [2850, 1620], [3500, 2150], [3980, 2860]],
  [[760, 2820], [700, 2000], [820, 640]],
  [[820, 640], [1650, 1150], [2400, 1350], [3300, 950], [4020, 620]],
  [[3980, 2860], [4050, 1800], [4020, 620]],
  [[2400, 1800], [2400, 1350]],
];

export const NPCS = [
  { id: 'elder', name: 'Elder Maren', role: 'Village elder', x: 820, y: 2760, color: '#8e44ad', home: [820, 2760] },
  { id: 'wren', name: 'Wren the Cartwright', role: 'Buggy keeper', x: 640, y: 2920, color: '#c0392b', home: [640, 2920] },
  { id: 'tomas', name: 'Tomas', role: 'Pinewatch lookout', x: 900, y: 720, color: '#2471a3', home: [900, 720] },
  { id: 'sable', name: 'Sable', role: 'Ruins delver', x: 3900, y: 2780, color: '#b9770e', home: [3900, 2780] },
  { id: 'yuki', name: 'Yuki', role: 'Frostgate warden', x: 3940, y: 700, color: '#148f77', home: [3940, 700] },
  { id: 'pip', name: 'Pip', role: 'Ferry child', x: 2260, y: 1960, color: '#d35400', home: [2260, 1960] },
];

// The quest chain: talk, gather, drive, deliver, gather, light the beacon.
export const QUESTS = [
  { id: 'q1', title: 'A Vale Gone Dim', type: 'talk', npc: 'elder', reward: 20,
    text: 'Speak with Elder Maren in Lumenford Village',
    say: 'The beacon at Frostgate has gone dark, traveller. Gather ember shards from Embergrove, and the vale may shine again.' },
  { id: 'q2', title: 'Embers of the Grove', type: 'collect', item: 'ember', need: 5, reward: 40,
    text: 'Gather 5 ember shards in Embergrove (north-west pinewood)',
    say: 'Warm to the touch, humming faintly. Five should do.' },
  { id: 'q3', title: 'The Long Road North', type: 'reach', landmark: 'pinewatch', reward: 40,
    text: 'Take the buggy (E) and drive to Pinewatch Tower',
    say: 'From Pinewatch you can see the whole vale. Tomas keeps a parcel for the ruins.' },
  { id: 'q4', title: 'Parcel for the Ruins', type: 'talk', npc: 'sable', reward: 60,
    text: 'Cross the Long Bridge; deliver the parcel to Sable at Sunspire',
    say: 'You crossed the whole vale for this? Then take these frost crystals — the beacon wants cold as well as fire.' },
  { id: 'q5', title: 'Cold Fire', type: 'collect', item: 'frost', need: 4, reward: 60,
    text: 'Gather 4 frost crystals in the Frostfields (north-east)',
    say: 'Each crystal rings like a tiny bell.' },
  { id: 'q6', title: 'Light the Beacon', type: 'reach', landmark: 'frostgate', reward: 150,
    text: 'Reach Frostgate Keep and light the beacon (E at the brazier)',
    say: 'Ember and frost together — the beacon wakes!' },
];

export function biomeAt(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  if (dx * dx + dy * dy < 1) return 'lake';
  if (x < 2400) return y < 1800 ? 'pinewood' : 'meadow';
  return y < 1800 ? 'frost' : 'sunflats';
}

export const BIOME_COLORS = {
  meadow: '#79a85b', pinewood: '#4c7a4f', sunflats: '#d9b36c', frost: '#dfe9ee', lake: '#3d7ea6',
};

// Deterministic RNG so every visit (and every screenshot) sees the same vale.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function createWorld(seed = 7) {
  const rand = rng(seed);
  const trees = [], rocks = [], flowers = [], houses = [], pillars = [], collectibles = [], critters = [];
  const nearRoad = (x, y, d) => ROADS.some(line => line.some(([px, py]) => Math.hypot(px - x, py - y) < d));
  const clear = (x, y) => biomeAt(x, y) !== 'lake' && !nearRoad(x, y, 90) &&
    !LANDMARKS.some(l => Math.hypot(l.x - x, l.y - y) < 190);

  for (let i = 0; i < 900; i++) {
    const x = 80 + rand() * (WORLD.w - 160), y = 80 + rand() * (WORLD.h - 160);
    const b = biomeAt(x, y);
    if (b === 'lake' || nearRoad(x, y, 70)) continue;
    const density = { pinewood: 0.92, meadow: 0.34, frost: 0.4, sunflats: 0.1 }[b];
    if (rand() < density && clear(x, y)) trees.push({ x, y, r: 22 + rand() * 18, biome: b, s: rand() });
    else if (rand() < 0.4) rocks.push({ x, y, r: 12 + rand() * 20, s: rand() });
    else flowers.push({ x, y, c: ['#f7dc6f', '#ec7063', '#af7ac5', '#f5f5f5'][i % 4] });
  }
  // Lumenford houses around the village green.
  for (const [x, y, c] of [[600, 2680, '#b03a2e'], [920, 2680, '#2874a6'], [560, 2920, '#b7950b'],
                           [980, 2940, '#6c3483'], [760, 2580, '#1e8449'], [1080, 2800, '#935116']])
    houses.push({ x, y, w: 110, h: 84, roof: c });
  // Sunspire pillars, some fallen.
  for (let i = 0; i < 9; i++) pillars.push({ x: 3800 + (i % 3) * 170, y: 2680 + Math.floor(i / 3) * 170, fallen: i % 4 === 3 });
  // Collectibles: embers in the grove, frost crystals in the north-east, coins everywhere.
  for (let i = 0; i < 9; i++) collectibles.push({ kind: 'ember', x: 1400 + rand() * 520, y: 900 + rand() * 520, taken: false });
  for (let i = 0; i < 8; i++) collectibles.push({ kind: 'frost', x: 3400 + rand() * 1050, y: 260 + rand() * 950, taken: false });
  for (let i = 0; i < 40; i++) {
    const x = 150 + rand() * (WORLD.w - 300), y = 150 + rand() * (WORLD.h - 300);
    if (biomeAt(x, y) !== 'lake') collectibles.push({ kind: 'coin', x, y, taken: false });
  }
  for (let i = 0; i < 26; i++) critters.push({
    x: 200 + rand() * (WORLD.w - 400), y: 200 + rand() * (WORLD.h - 400),
    a: rand() * Math.PI * 2, t: rand() * 4, kind: i % 3 === 0 ? 'fox' : 'rabbit',
  });
  return { trees, rocks, flowers, houses, pillars, collectibles, critters };
}
