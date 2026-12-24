// Emberfall Vale — game logic: movement, driving, quests, day/night, weather.
import { WORLD, LAKE, LANDMARKS, NPCS, QUESTS, biomeAt, createWorld } from './world.js';
import { draw, objectivePos } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const VW = 1280, VH = 800;
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function fit() {
  const s = Math.min(innerWidth / VW, innerHeight / VH);
  canvas.style.width = `${Math.floor(VW * s)}px`;
  canvas.style.height = `${Math.floor(VH * s)}px`;
}
addEventListener('resize', fit); fit();

let S;
function newGame() {
  S = {
    mode: 'title', t: 0, elapsed: 0, dayT: 0.42, weather: 'Clear', weatherT: 40,
    data: createWorld(7),
    player: { x: 760, y: 2920, angle: -Math.PI / 2, walk: 0, speed: 0 },
    vehicle: { x: 620, y: 3030, angle: -0.4, speed: 0 },
    inVehicle: false,
    npcs: NPCS.map(n => ({ ...n, walk: 0, wanderT: Math.random() * 3, tx: n.x, ty: n.y })),
    cam: { x: 760, y: 2850, zoom: 0.92 },
    questIdx: 0, questCount: 0, coins: 0, embers: 0, frosts: 0, xp: 0, level: 1,
    hp: 100, stamina: 100, discovered: new Set(['lumenford']),
    dialogue: null, toast: '', toastT: 0, prompt: '', showMap: false,
    waypoint: null, beaconLit: false, particles: [],
  };
  for (let i = 0; i < 130; i++) S.particles.push({ x: Math.random() * VW, y: Math.random() * VH, v: 260 + Math.random() * 320 });
  return S;
}
newGame();

function toast(msg) { S.toast = msg; S.toastT = 3.6; }
function gainXp(n) {
  S.xp += n;
  const lvl = 1 + Math.floor(S.xp / 100);
  if (lvl > S.level) { S.level = lvl; S.hp = 100; toast(`Level up! You are now level ${lvl}`); }
}
function completeQuest(say) {
  const q = QUESTS[S.questIdx];
  if (!q) return;
  S.coins += q.reward; gainXp(45);
  S.questIdx++; S.questCount = 0;
  if (S.questIdx >= QUESTS.length) { S.beaconLit = true; S.mode = 'win'; }
  else toast(`Quest complete: ${q.title}  (+${q.reward} coins)`);
  if (say) S.dialogue = { name: q.title, text: say };
}

// Deterministic showcase scenes for screenshots: ?shot=world|map|quest|vehicle
function applyShot(name) {
  S.mode = 'play';
  if (name === 'world') { // village green: character, buggy, elder, houses, lake road beyond
    S.player.x = 760; S.player.y = 2900; S.vehicle.x = 620; S.vehicle.y = 3020;
    S.questIdx = 1; S.questCount = 2; S.coins = 35; S.embers = 2; S.dayT = 0.45;
  } else if (name === 'map') { // full map with route across the vale
    S.player.x = 1500; S.player.y = 2520; S.vehicle.x = 1440; S.vehicle.y = 2580;
    S.questIdx = 3; S.coins = 115; S.embers = 5; S.showMap = true; S.dayT = 0.5;
    S.discovered = new Set(['lumenford', 'pinewatch', 'embergrove', 'miren']);
  } else if (name === 'quest') { // talking to Elder Maren
    S.player.x = 790; S.player.y = 2820; S.questIdx = 0; S.dayT = 0.44;
    S.dialogue = { name: 'Elder Maren — A Vale Gone Dim', text: QUESTS[0].say };
  } else if (name === 'vehicle') { // driving the Long Bridge over Lake Miren
    S.inVehicle = true; S.vehicle.x = 2400; S.vehicle.y = 1800; S.vehicle.angle = -0.32; S.vehicle.speed = 420;
    S.player.x = 2400; S.player.y = 1800; S.questIdx = 3; S.coins = 115; S.embers = 5; S.dayT = 0.68;
    S.discovered = new Set(['lumenford', 'pinewatch', 'embergrove', 'miren']);
    toast('Crossing the Long Bridge over Lake Miren');
  }
  S.cam.x = S.player.x; S.cam.y = S.player.y;
}
if (shot) applyShot(shot);

const keys = new Set();
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (S.mode === 'title' && (k === 'enter' || k === ' ')) { S.mode = 'play'; toast('Find Elder Maren in Lumenford Village'); return; }
  if (S.mode === 'win' && k === 'r') { newGame(); S.mode = 'play'; return; }
  if (k === 'p' || (k === 'escape' && !S.showMap)) {
    if (S.mode === 'play') S.mode = 'pause'; else if (S.mode === 'pause') S.mode = 'play';
    return;
  }
  if (k === 'm' || (k === 'escape' && S.showMap)) { S.showMap = !S.showMap; return; }
  if (k === 'e') interact();
  keys.add(k);
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  S.cam.zoom = Math.max(0.55, Math.min(1.5, S.cam.zoom * (e.deltaY < 0 ? 1.09 : 0.92)));
}, { passive: false });
canvas.addEventListener('click', e => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) / r.width * VW, my = (e.clientY - r.top) / r.height * VH;
  if (S.mode === 'title') { if (mx > VW / 2 - 170 && mx < VW / 2 + 170 && my > 566 && my < 632) { S.mode = 'play'; toast('Find Elder Maren in Lumenford Village'); } return; }
  if (S.mode === 'win') { newGame(); S.mode = 'play'; return; }
  if (S.dialogue) { S.dialogue = null; return; }
  if (S.showMap) { // click the big map to drop a waypoint
    const w = 900, h = 640, x = (VW - w) / 2, y = (VH - h) / 2 + 16;
    if (mx >= x && mx <= x + w && my >= y && my <= y + h) {
      S.waypoint = { x: (mx - x) / w * WORLD.w, y: (my - y) / h * WORLD.h };
      toast('Waypoint set — follow the dashed route');
    }
  }
});

function nearNpc() {
  return S.npcs.find(n => Math.hypot(n.x - S.player.x, n.y - S.player.y) < 95);
}
function interact() {
  if (S.mode !== 'play') return;
  if (S.dialogue) { S.dialogue = null; return; }
  const q = QUESTS[S.questIdx];
  // Light the beacon at Frostgate.
  if (q && q.id === 'q6' && Math.hypot(4020 - S.player.x, 620 - S.player.y) < 260) { completeQuest(q.say); return; }
  const npc = nearNpc();
  if (npc && !S.inVehicle) {
    if (q && q.type === 'talk' && q.npc === npc.id) { completeQuest(q.say); return; }
    const lines = {
      elder: 'Roads first, heroics second. The buggy is Wren\u2019s pride — mind the bridge planks.',
      wren: 'She\u2019ll cross the whole vale, that buggy. Press E beside her, W to go, S to brake, A/D to steer.',
      tomas: 'Clear day I can see Sunspire from here. Parcel\u2019s ready whenever you are.',
      sable: 'The ruins hum at dusk. Mind the fallen pillars, they trip the unwary.',
      yuki: 'Frost crystals ring when the beacon is hungry. Gather them north of here.',
      pip: 'I counted forty fish under the bridge today. Forty-one if you count the big one twice.',
    };
    S.dialogue = { name: `${npc.name} — ${npc.role}`, text: lines[npc.id] || 'Safe roads, traveller.' };
    return;
  }
  // Enter / leave the buggy.
  if (S.inVehicle) {
    S.inVehicle = false;
    S.player.x = S.vehicle.x + Math.cos(S.vehicle.angle + Math.PI / 2) * 64;
    S.player.y = S.vehicle.y + Math.sin(S.vehicle.angle + Math.PI / 2) * 64;
    S.vehicle.speed = 0; toast('You hop out of the buggy');
  } else if (Math.hypot(S.vehicle.x - S.player.x, S.vehicle.y - S.player.y) < 110) {
    S.inVehicle = true; toast('Driving the buggy — W/S throttle, A/D steer, E to hop out');
  }
}

function collide(x, y, r) {
  x = Math.max(50, Math.min(WORLD.w - 50, x));
  y = Math.max(50, Math.min(WORLD.h - 50, y));
  for (const t of S.data.trees) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < r + 14 && d > 0) { x = t.x + (x - t.x) / d * (r + 14); y = t.y + (y - t.y) / d * (r + 14); }
  }
  for (const h of S.data.houses) {
    if (Math.abs(h.x - x) < h.w / 2 + r && Math.abs(h.y - y) < h.h / 2 + r) y = h.y + (y > h.y ? 1 : -1) * (h.h / 2 + r);
  }
  return { x, y };
}
const onBridge = (x, y) => Math.abs((y - LAKE.y) + 0.33 * (x - LAKE.x)) < 70 &&
  Math.hypot(x - LAKE.x, y - LAKE.y) < 700;

function update(dt) {
  S.t += dt;
  if (S.toastT > 0) S.toastT -= dt;
  if (S.mode === 'title') { // slow pan over the vale behind the title
    S.cam.x = 2400 + Math.cos(S.t * 0.05) * 1300;
    S.cam.y = 1800 + Math.sin(S.t * 0.05) * 800;
    S.cam.zoom = 0.62;
    return;
  }
  if (S.mode !== 'play') return;
  S.elapsed += dt;
  S.dayT = (S.dayT + dt / 300) % 1; // a full day every five minutes
  S.weatherT -= dt;
  if (S.weatherT <= 0) {
    S.weatherT = 35 + Math.random() * 40;
    const b = biomeAt(S.player.x, S.player.y);
    S.weather = Math.random() < 0.55 ? 'Clear' : (b === 'frost' ? 'Snow' : 'Rain');
    if (S.weather !== 'Clear') toast(`${S.weather} moves over the vale`);
  }
  for (const p of S.particles) { p.y += p.v * dt; p.x -= 40 * dt; if (p.y > VH) { p.y = -20; p.x = Math.random() * VW; } }

  const up = keys.has('w') || keys.has('arrowup'), down = keys.has('s') || keys.has('arrowdown');
  const left = keys.has('a') || keys.has('arrowleft'), right = keys.has('d') || keys.has('arrowright');

  if (S.inVehicle) {
    const v = S.vehicle;
    if (up) v.speed += 520 * dt;
    if (down) v.speed -= (v.speed > 0 ? 700 : 320) * dt;
    v.speed *= Math.pow(0.35, dt); // rolling friction
    v.speed = Math.max(-260, Math.min(640, v.speed));
    const steer = (left ? -1 : 0) + (right ? 1 : 0);
    v.angle += steer * 2.1 * dt * Math.sign(v.speed || 1) * Math.min(1, Math.abs(v.speed) / 220);
    let nx = v.x + Math.cos(v.angle) * v.speed * dt;
    let ny = v.y + Math.sin(v.angle) * v.speed * dt;
    if (biomeAt(nx, ny) === 'lake' && !onBridge(nx, ny)) { v.speed *= 0.25; toast('Too deep for the buggy — use the Long Bridge'); }
    else { const c = collide(nx, ny, 34); v.x = c.x; v.y = c.y; }
    S.player.x = v.x; S.player.y = v.y; S.player.angle = v.angle;
    if (Math.abs(v.speed) > 60 && Math.random() < dt * 8) gainXp(0); // driving feels good; no free XP
  } else if (!S.dialogue) {
    let dx = (right ? 1 : 0) - (left ? 1 : 0), dy = (down ? 1 : 0) - (up ? 1 : 0);
    const moving = dx !== 0 || dy !== 0;
    const sprint = keys.has('shift') && S.stamina > 1 && moving;
    if (sprint) S.stamina = Math.max(0, S.stamina - 26 * dt);
    else S.stamina = Math.min(100, S.stamina + 16 * dt);
    if (moving) {
      const len = Math.hypot(dx, dy); dx /= len; dy /= len;
      let speed = sprint ? 430 : 265;
      if (biomeAt(S.player.x, S.player.y) === 'lake' && !onBridge(S.player.x, S.player.y)) speed *= 0.45; // wading
      if (biomeAt(S.player.x, S.player.y) === 'frost') speed *= 0.88;
      const c = collide(S.player.x + dx * speed * dt, S.player.y + dy * speed * dt, 20);
      S.player.x = c.x; S.player.y = c.y;
      S.player.angle = Math.atan2(dy, dx);
      S.player.walk += dt * (sprint ? 13 : 9);
    }
  }
  S.hp = Math.min(100, S.hp + dt * 1.2);

  // NPCs amble around their homes; critters wander the wilds.
  for (const n of S.npcs) {
    n.wanderT -= dt;
    if (n.wanderT <= 0) { n.wanderT = 2.5 + Math.random() * 3;
      n.tx = n.home[0] + (Math.random() - 0.5) * 260; n.ty = n.home[1] + (Math.random() - 0.5) * 200; }
    const d = Math.hypot(n.tx - n.x, n.ty - n.y);
    if (d > 8) { n.x += (n.tx - n.x) / d * 55 * dt; n.y += (n.ty - n.y) / d * 55 * dt; n.walk += dt * 7; }
  }
  for (const c of S.data.critters) {
    c.t -= dt; if (c.t <= 0) { c.t = 2 + Math.random() * 3; c.a += (Math.random() - 0.5) * 2.4; }
    c.x += Math.cos(c.a) * 60 * dt; c.y += Math.sin(c.a) * 60 * dt;
    c.x = Math.max(80, Math.min(WORLD.w - 80, c.x)); c.y = Math.max(80, Math.min(WORLD.h - 80, c.y));
  }

  // Pickups.
  for (const c of S.data.collectibles) {
    if (c.taken || Math.hypot(c.x - S.player.x, c.y - S.player.y) > 46) continue;
    c.taken = true;
    const q = QUESTS[S.questIdx];
    if (c.kind === 'coin') { S.coins += 5; toast('+5 coins'); }
    if (c.kind === 'ember') { S.embers++; toast(`Ember shard gathered (${S.embers})`); }
    if (c.kind === 'frost') { S.frosts++; toast(`Frost crystal gathered (${S.frosts})`); }
    gainXp(6);
    if (q && q.type === 'collect' && q.item === c.kind) {
      S.questCount++;
      if (S.questCount >= q.need) completeQuest(q.say);
    }
  }
  // Landmark discovery + reach quests.
  for (const l of LANDMARKS) {
    if (Math.hypot(l.x - S.player.x, l.y - S.player.y) < 330 && !S.discovered.has(l.id)) {
      S.discovered.add(l.id); gainXp(25); toast(`Discovered: ${l.name}  (+25 XP)`);
    }
  }
  const q = QUESTS[S.questIdx];
  if (q && q.type === 'reach' && q.id !== 'q6') {
    const l = LANDMARKS.find(l => l.id === q.landmark);
    if (Math.hypot(l.x - S.player.x, l.y - S.player.y) < 300) completeQuest(q.say);
  }
  if (S.waypoint && Math.hypot(S.waypoint.x - S.player.x, S.waypoint.y - S.player.y) < 90) {
    S.waypoint = null; toast('Waypoint reached');
  }
  // Context prompt.
  const npc = nearNpc();
  if (S.dialogue) S.prompt = '';
  else if (q && q.id === 'q6' && Math.hypot(4020 - S.player.x, 620 - S.player.y) < 260) S.prompt = 'E — Light the beacon';
  else if (npc && !S.inVehicle) S.prompt = `E — Talk to ${npc.name}`;
  else if (S.inVehicle) S.prompt = 'E — Hop out of the buggy';
  else if (Math.hypot(S.vehicle.x - S.player.x, S.vehicle.y - S.player.y) < 110) S.prompt = 'E — Drive the buggy';
  else S.prompt = '';

  // Camera follows, looking a little ahead of travel.
  const look = S.inVehicle ? 130 : 40;
  const tx = S.player.x + Math.cos(S.player.angle) * look;
  const ty = S.player.y + Math.sin(S.player.angle) * look;
  S.cam.x += (tx - S.cam.x) * Math.min(1, dt * 4.5);
  S.cam.y += (ty - S.cam.y) * Math.min(1, dt * 4.5);
  S.cam.x = Math.max(500, Math.min(WORLD.w - 500, S.cam.x));
  S.cam.y = Math.max(360, Math.min(WORLD.h - 360, S.cam.y));
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw(ctx, S, VW, VH);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
