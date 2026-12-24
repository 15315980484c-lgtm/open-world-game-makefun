// Rendering for Emberfall Vale: terrain, landmarks, characters, HUD and map.
import { WORLD, LAKE, LANDMARKS, ROADS, QUESTS, BIOME_COLORS, biomeAt } from './world.js';

export function objectivePos(S) {
  const q = QUESTS[S.questIdx];
  if (!q) return { x: 4020, y: 620, label: 'Frostgate Keep' };
  if (q.type === 'talk') { const n = S.npcs.find(n => n.id === q.npc); return { x: n.x, y: n.y, label: n.name }; }
  if (q.type === 'reach') { const l = LANDMARKS.find(l => l.id === q.landmark); return { x: l.x, y: l.y, label: l.name }; }
  return q.item === 'ember' ? { x: 1650, y: 1150, label: 'Embergrove' } : { x: 3900, y: 700, label: 'Frostfields' };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(16,24,32,${alpha})`; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(247,220,111,.55)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size = 16, color = '#f8f3e3', align = 'left', bold = false) {
  ctx.fillStyle = color; ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}

function terrain(ctx, S, vw, vh) {
  const { x: cx, y: cy, zoom } = S.cam;
  ctx.save(); ctx.translate(vw / 2, vh / 2); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy);
  const x0 = cx - vw / 2 / zoom - 80, x1 = cx + vw / 2 / zoom + 80;
  const y0 = cy - vh / 2 / zoom - 80, y1 = cy + vh / 2 / zoom + 80;
  // Four biome quadrants.
  ctx.fillStyle = BIOME_COLORS.pinewood; ctx.fillRect(0, 0, 2400, 1800);
  ctx.fillStyle = BIOME_COLORS.frost; ctx.fillRect(2400, 0, 2400, 1800);
  ctx.fillStyle = BIOME_COLORS.meadow; ctx.fillRect(0, 1800, 2400, 1800);
  ctx.fillStyle = BIOME_COLORS.sunflats; ctx.fillRect(2400, 1800, 2400, 1800);
  // Soft biome blending bands + ground texture speckles (deterministic grid hash).
  for (let gx = Math.floor(x0 / 90) * 90; gx < x1; gx += 90)
    for (let gy = Math.floor(y0 / 90) * 90; gy < y1; gy += 90) {
      const h = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1;
      ctx.fillStyle = h > 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.07)';
      ctx.beginPath(); ctx.ellipse(gx + h * 60, gy + (1 - h) * 60, 26 + h * 30, 12 + h * 14, h * 3, 0, 7); ctx.fill();
    }
  // Lake Miren with a sandy shore and moving glints.
  ctx.fillStyle = '#e6d29a'; ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 34, LAKE.ry + 30, 0, 0, 7); ctx.fill();
  const grad = ctx.createRadialGradient(LAKE.x - 150, LAKE.y - 120, 80, LAKE.x, LAKE.y, LAKE.rx);
  grad.addColorStop(0, '#5da3c4'); grad.addColorStop(1, '#2e6b8f');
  ctx.fillStyle = grad; ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const yy = LAKE.y - 260 + i * 85 + Math.sin(S.t * 1.4 + i) * 6;
    ctx.beginPath(); ctx.moveTo(LAKE.x - 380 + (i % 3) * 90, yy); ctx.lineTo(LAKE.x - 180 + (i % 3) * 90, yy); ctx.stroke();
  }
  // Roads, then the Long Bridge planks where the road crosses the lake.
  for (const line of ROADS) {
    ctx.strokeStyle = '#a98a5f'; ctx.lineWidth = 52; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); line.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    ctx.strokeStyle = '#c9ab77'; ctx.lineWidth = 40; ctx.stroke();
    ctx.strokeStyle = 'rgba(90,64,35,.35)'; ctx.lineWidth = 3; ctx.setLineDash([26, 30]); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.save(); ctx.translate(LAKE.x, LAKE.y); ctx.rotate(-0.32);
  ctx.fillStyle = '#8a6844'; ctx.fillRect(-640, -34, 1280, 68);
  ctx.fillStyle = '#a67c52';
  for (let x = -640; x < 640; x += 46) ctx.fillRect(x, -34, 38, 68);
  ctx.fillStyle = '#6e5233'; ctx.fillRect(-640, -44, 1280, 10); ctx.fillRect(-640, 34, 1280, 10);
  ctx.restore();
  // Flowers and rocks (ground layer).
  for (const f of S.data.flowers) if (f.x > x0 && f.x < x1 && f.y > y0 && f.y < y1) {
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff8'; ctx.beginPath(); ctx.arc(f.x, f.y, 2, 0, 7); ctx.fill();
  }
  for (const r of S.data.rocks) if (r.x > x0 && r.x < x1 && r.y > y0 && r.y < y1) {
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(r.x + 4, r.y + r.r * 0.55, r.r, r.r * 0.4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#8d9299'; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.75, r.s, 0, 7); ctx.fill();
    ctx.fillStyle = '#aab0b6'; ctx.beginPath(); ctx.ellipse(r.x - r.r * 0.3, r.y - r.r * 0.3, r.r * 0.5, r.r * 0.35, r.s, 0, 7); ctx.fill();
  }
  ctx.restore();
  return { x0, x1, y0, y1 };
}

function tree(ctx, t) {
  ctx.fillStyle = 'rgba(0,0,0,.20)'; ctx.beginPath(); ctx.ellipse(t.x + 8, t.y + 14, t.r * 1.05, t.r * 0.42, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6e4a2f'; ctx.fillRect(t.x - 5, t.y, 10, 26);
  const cols = { pinewood: ['#2e5d3a', '#3a7349', '#478a57'], meadow: ['#4e7d3a', '#5f9448', '#74ad5a'],
                 frost: ['#3c6e63', '#4d8577', '#e8f2f4'], sunflats: ['#7d8c3a', '#93a34a', '#a9b95e'] }[t.biome];
  if (t.biome === 'pinewood' || t.biome === 'frost') { // conifer triangles
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[i]; const w = t.r * (1.25 - i * 0.3), top = t.y - t.r * 2.1 + i * t.r * 0.62;
      ctx.beginPath(); ctx.moveTo(t.x - w, t.y + 8 - i * t.r * 0.5); ctx.lineTo(t.x + w, t.y + 8 - i * t.r * 0.5);
      ctx.lineTo(t.x, top); ctx.closePath(); ctx.fill();
    }
  } else { // round canopy
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[i];
      ctx.beginPath(); ctx.arc(t.x + (i - 1) * t.r * 0.5, t.y - t.r * 0.7 - (i === 1 ? t.r * 0.45 : 0), t.r * (i === 1 ? 0.95 : 0.72), 0, 7); ctx.fill();
    }
    if (t.biome === 'sunflats') { ctx.fillStyle = '#e67e22'; ctx.beginPath(); ctx.arc(t.x + 8, t.y - t.r, 6, 0, 7); ctx.fill(); }
  }
}

function house(ctx, h) {
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(h.x - h.w / 2 + 8, h.y - h.h / 2 + 12, h.w, h.h);
  ctx.fillStyle = '#f2e3c6'; ctx.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  ctx.fillStyle = h.roof; ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 12, h.y - h.h / 2 + 6); ctx.lineTo(h.x + h.w / 2 + 12, h.y - h.h / 2 + 6);
  ctx.lineTo(h.x, h.y - h.h / 2 - 52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e4a2f'; ctx.fillRect(h.x - 13, h.y + 4, 26, h.h / 2 - 4);
  ctx.fillStyle = '#ffe9a3'; ctx.fillRect(h.x - h.w / 2 + 14, h.y - 8, 20, 20); ctx.fillRect(h.x + h.w / 2 - 34, h.y - 8, 20, 20);
}

function landmark(ctx, l, S) {
  const { x, y } = l;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x + 10, y + 46, 92, 26, 0, 0, 7); ctx.fill();
  if (l.kind === 'tower') {
    ctx.fillStyle = '#9aa0a6'; ctx.fillRect(x - 42, y - 150, 84, 196);
    ctx.fillStyle = '#7e858c'; for (let i = 0; i < 5; i++) ctx.fillRect(x - 42, y - 150 + i * 40, 84, 6);
    ctx.fillStyle = '#5d6d7e'; ctx.beginPath(); ctx.moveTo(x - 58, y - 148); ctx.lineTo(x + 58, y - 148); ctx.lineTo(x, y - 226); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7dc6f'; ctx.fillRect(x - 12, y - 128, 24, 30);
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(x, y - 226); ctx.lineTo(x + 44, y - 212); ctx.lineTo(x, y - 198); ctx.fill();
    ctx.fillStyle = '#4a3728'; ctx.fillRect(x - 16, y + 2, 32, 44);
  } else if (l.kind === 'keep') {
    ctx.fillStyle = '#8d99a6'; ctx.fillRect(x - 110, y - 90, 220, 140);
    for (const dx of [-110, 66]) { ctx.fillStyle = '#7b8894'; ctx.fillRect(x + dx, y - 170, 44, 220);
      ctx.fillStyle = '#4d6a8a'; ctx.beginPath(); ctx.moveTo(x + dx - 8, y - 168); ctx.lineTo(x + dx + 52, y - 168); ctx.lineTo(x + dx + 22, y - 224); ctx.fill(); }
    ctx.fillStyle = '#eef4f7'; ctx.fillRect(x - 110, y - 102, 220, 14);
    ctx.fillStyle = '#33414f'; ctx.beginPath(); ctx.arc(x, y + 50, 34, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 34, y + 16, 68, 34);
    // The beacon brazier above the gate.
    ctx.fillStyle = '#5d4037'; ctx.fillRect(x - 8, y - 150, 16, 34);
    const lit = S.mode === 'win' || S.beaconLit;
    const fl = 1 + Math.sin(S.t * 9) * 0.18;
    ctx.fillStyle = lit ? '#ff9f2e' : '#7f8c8d';
    ctx.beginPath(); ctx.ellipse(x, y - 168, 26 * fl, (lit ? 44 : 16) * fl, 0, 0, 7); ctx.fill();
    if (lit) { ctx.fillStyle = '#ffe082'; ctx.beginPath(); ctx.ellipse(x, y - 160, 13, 24 * fl, 0, 0, 7); ctx.fill(); }
  } else if (l.kind === 'ruins') {
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(x - 130, y + 28, 260, 26);
    ctx.fillStyle = '#d5c49c'; ctx.fillRect(x - 130, y + 28, 260, 8);
    ctx.fillStyle = '#f39c12'; ctx.beginPath(); ctx.arc(x, y - 96, 30, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f39c12'; ctx.lineWidth = 6;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + S.t * 0.1;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 40, y - 96 + Math.sin(a) * 40);
      ctx.lineTo(x + Math.cos(a) * 56, y - 96 + Math.sin(a) * 56); ctx.stroke(); }
  } else if (l.kind === 'grove') {
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2;
      tree(ctx, { x: x + Math.cos(a) * 120, y: y + Math.sin(a) * 90, r: 34, biome: 'pinewood', s: i }); }
    ctx.fillStyle = '#ff8c42'; ctx.beginPath(); ctx.arc(x, y, 16 + Math.sin(S.t * 3) * 3, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
  } else if (l.kind === 'village') {
    ctx.fillStyle = '#c9ab77'; ctx.beginPath(); ctx.ellipse(x, y + 30, 150, 62, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a6844'; ctx.fillRect(x - 6, y - 96, 12, 110);
    ctx.fillStyle = '#f7dc6f'; ctx.beginPath(); ctx.arc(x, y - 112, 20, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(x, y - 112, 11, 0, 7); ctx.fill();
  }
}

function person(ctx, x, y, color, angle, walk, name, isPlayer = false) {
  const bob = Math.abs(Math.sin(walk)) * 4, leg = Math.sin(walk) * 9;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 24, 17, 6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#33414f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + 8 - bob); ctx.lineTo(x - 7 + leg * 0.4, y + 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 8 - bob); ctx.lineTo(x + 7 - leg * 0.4, y + 24); ctx.stroke();
  ctx.fillStyle = color; rr(ctx, x - 13, y - 22 - bob, 26, 34, 9); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x - 12, y - 14 - bob); ctx.lineTo(x - 18, y + 2 - bob + leg * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 12, y - 14 - bob); ctx.lineTo(x + 18, y + 2 - bob - leg * 0.5); ctx.stroke();
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x, y - 34 - bob, 12, 0, 7); ctx.fill();
  ctx.fillStyle = isPlayer ? '#2e6b4f' : '#5d4037';
  ctx.beginPath(); ctx.arc(x, y - 38 - bob, 12.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 15, y - 40 - bob, 30, 5); // hat brim
  if (isPlayer) { ctx.fillStyle = '#f7dc6f'; ctx.beginPath(); ctx.arc(x + 14, y - 18 - bob, 5, 0, 7); ctx.fill(); }
  if (name) { ctx.font = 'bold 15px Georgia, serif'; const w = ctx.measureText(name).width + 16;
    ctx.fillStyle = 'rgba(16,24,32,.72)'; rr(ctx, x - w / 2, y - 78 - bob, w, 24, 8); ctx.fill();
    text(ctx, name, x, y - 66 - bob, 15, '#fff8e1', 'center', true); }
}

function vehicle(ctx, v, S) {
  ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; rr(ctx, -44, -22, 96, 52, 14); ctx.fill();
  ctx.fillStyle = '#1b1b1b';
  for (const [x, y] of [[-30, -30], [28, -30], [-30, 20], [28, 20]]) { rr(ctx, x, y, 24, 13, 5); ctx.fill(); }
  ctx.fillStyle = '#c0392b'; rr(ctx, -48, -26, 96, 52, 14); ctx.fill();
  ctx.fillStyle = '#e74c3c'; rr(ctx, -48, -26, 96, 24, 14); ctx.fill();
  ctx.fillStyle = '#a93226'; rr(ctx, -16, -20, 40, 40, 8); ctx.fill(); // open cab
  ctx.fillStyle = '#f2c79b'; if (S.inVehicle) { ctx.beginPath(); ctx.arc(2, 0, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#2e6b4f'; ctx.beginPath(); ctx.arc(2, -3, 11.5, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = '#f9e79f'; ctx.beginPath(); ctx.arc(48, -16, 6, 0, 7); ctx.arc(48, 16, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#f7dc6f'; ctx.fillRect(-50, -8, 6, 16);
  ctx.restore();
}

function collectible(ctx, c, t) {
  const bob = Math.sin(t * 3 + c.x * 0.01) * 5;
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 12, 12, 4, 0, 0, 7); ctx.fill();
  if (c.kind === 'coin') { ctx.fillStyle = '#f7dc6f'; ctx.beginPath(); ctx.arc(c.x, c.y + bob, 10, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b7950b'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, 'c', c.x, c.y + bob + 1, 12, '#7d6608', 'center', true); }
  else if (c.kind === 'ember') { ctx.fillStyle = '#ff8c42'; ctx.beginPath();
    ctx.moveTo(c.x, c.y - 20 + bob); ctx.lineTo(c.x + 12, c.y + 8 + bob); ctx.lineTo(c.x - 12, c.y + 8 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(c.x, c.y - 2 + bob, 6, 0, 7); ctx.fill(); }
  else { ctx.fillStyle = '#aed6f1'; ctx.beginPath();
    ctx.moveTo(c.x, c.y - 22 + bob); ctx.lineTo(c.x + 11, c.y + bob); ctx.lineTo(c.x, c.y + 16 + bob); ctx.lineTo(c.x - 11, c.y + bob);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#5dade2'; ctx.lineWidth = 2; ctx.stroke(); }
}

function worldLayer(ctx, S, vw, vh, view) {
  const { x: cx, y: cy, zoom } = S.cam;
  ctx.save(); ctx.translate(vw / 2, vh / 2); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy);
  for (const c of S.data.collectibles) if (!c.taken && c.x > view.x0 && c.x < view.x1 && c.y > view.y0 && c.y < view.y1) collectible(ctx, c, S.t);
  // Objective beacon of light, visible across the vale.
  const obj = objectivePos(S);
  const pulse = 26 + Math.sin(S.t * 3) * 7;
  ctx.fillStyle = 'rgba(247,220,111,.28)'; ctx.beginPath(); ctx.arc(obj.x, obj.y, pulse + 22, 0, 7); ctx.fill();
  ctx.strokeStyle = '#f7dc6f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(obj.x, obj.y, pulse, 0, 7); ctx.stroke();
  ctx.fillStyle = '#f7dc6f'; ctx.beginPath();
  ctx.moveTo(obj.x, obj.y - 74 + Math.sin(S.t * 3) * 8); ctx.lineTo(obj.x + 16, obj.y - 46 + Math.sin(S.t * 3) * 8);
  ctx.lineTo(obj.x - 16, obj.y - 46 + Math.sin(S.t * 3) * 8); ctx.closePath(); ctx.fill();
  // Y-sorted entities so characters walk behind trees and houses.
  const ents = [];
  for (const t of S.data.trees) if (t.x > view.x0 && t.x < view.x1 && t.y > view.y0 && t.y < view.y1 + 120) ents.push([t.y, () => tree(ctx, t)]);
  for (const h of S.data.houses) ents.push([h.y + 40, () => house(ctx, h)]);
  for (const p of S.data.pillars) ents.push([p.y, () => {
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(p.x + 6, p.y + 34, 30, 9, 0, 0, 7); ctx.fill();
    if (p.fallen) { ctx.fillStyle = '#d5c49c'; rr(ctx, p.x - 52, p.y + 12, 104, 26, 12); ctx.fill(); }
    else { ctx.fillStyle = '#e8dcc0'; ctx.fillRect(p.x - 17, p.y - 104, 34, 138);
      ctx.fillStyle = '#cbb98f';
      for (let i = 0; i < 4; i++) ctx.fillRect(p.x - 17, p.y - 104 + i * 36, 34, 5);
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(p.x - 24, p.y - 120, 48, 18); ctx.fillRect(p.x - 24, p.y + 30, 48, 14); }
  }]);
  for (const l of LANDMARKS) if (l.kind !== 'lake') ents.push([l.y + 50, () => landmark(ctx, l, S)]);
  for (const c of S.data.critters) if (c.x > view.x0 && c.x < view.x1 && c.y > view.y0 && c.y < view.y1) ents.push([c.y, () => {
    ctx.fillStyle = c.kind === 'fox' ? '#d35400' : '#d5d8dc';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 15, 9, c.a, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(c.x + Math.cos(c.a) * 15, c.y + Math.sin(c.a) * 15, 7, 0, 7); ctx.fill();
  }]);
  for (const n of S.npcs) ents.push([n.y, () => person(ctx, n.x, n.y, n.color, 0, n.walk || 0,
    Math.hypot(n.x - S.player.x, n.y - S.player.y) < 340 ? n.name : null)]);
  ents.push([S.vehicle.y, () => vehicle(ctx, S.vehicle, S)]);
  if (!S.inVehicle) ents.push([S.player.y, () => person(ctx, S.player.x, S.player.y, '#2874a6', S.player.angle, S.player.walk, null, true)]);
  ents.sort((a, b) => a[0] - b[0]).forEach(([, fn]) => fn());
  // Nearby landmark name plates.
  for (const l of LANDMARKS) if (Math.hypot(l.x - S.player.x, l.y - S.player.y) < 620) {
    ctx.font = 'bold 21px Georgia, serif'; const w = ctx.measureText(l.name).width + 28;
    ctx.fillStyle = 'rgba(16,24,32,.66)'; rr(ctx, l.x - w / 2, l.y - 268, w, 34, 9); ctx.fill();
    text(ctx, l.name, l.x, l.y - 250, 21, '#fff8e1', 'center', true);
  }
  ctx.restore();
}

function minimap(ctx, S, vw, vh, big = false) {
  const w = big ? 900 : 252, h = big ? 640 : 189;
  const x = big ? (vw - w) / 2 : vw - w - 18, y = big ? (vh - h) / 2 + 16 : vh - h - 18;
  const sx = w / WORLD.w, sy = h / WORLD.h;
  panel(ctx, x - 8, y - 8, w + 16, h + 16, big ? 0.94 : 0.85);
  ctx.fillStyle = BIOME_COLORS.pinewood; ctx.fillRect(x, y, w / 2, h / 2);
  ctx.fillStyle = BIOME_COLORS.frost; ctx.fillRect(x + w / 2, y, w / 2, h / 2);
  ctx.fillStyle = BIOME_COLORS.meadow; ctx.fillRect(x, y + h / 2, w / 2, h / 2);
  ctx.fillStyle = BIOME_COLORS.sunflats; ctx.fillRect(x + w / 2, y + h / 2, w / 2, h / 2);
  ctx.fillStyle = BIOME_COLORS.lake; ctx.beginPath();
  ctx.ellipse(x + LAKE.x * sx, y + LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9ab77'; ctx.lineWidth = big ? 7 : 3; ctx.lineJoin = 'round';
  for (const line of ROADS) { ctx.beginPath();
    line.forEach(([px, py], i) => i ? ctx.lineTo(x + px * sx, y + py * sy) : ctx.moveTo(x + px * sx, y + py * sy)); ctx.stroke(); }
  // Route to the objective (and to a player-set waypoint, if any).
  const obj = objectivePos(S);
  ctx.strokeStyle = '#f7dc6f'; ctx.lineWidth = big ? 5 : 3; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(x + S.player.x * sx, y + S.player.y * sy);
  if (S.waypoint) ctx.lineTo(x + S.waypoint.x * sx, y + S.waypoint.y * sy);
  ctx.lineTo(x + obj.x * sx, y + obj.y * sy); ctx.stroke(); ctx.setLineDash([]);
  for (const l of LANDMARKS) {
    ctx.fillStyle = S.discovered.has(l.id) ? '#fff8e1' : 'rgba(255,248,225,.45)';
    ctx.beginPath(); ctx.arc(x + l.x * sx, y + l.y * sy, big ? 7 : 4, 0, 7); ctx.fill();
    if (big) text(ctx, l.name, x + l.x * sx, y + l.y * sy - 20, 19, '#10202e', 'center', true);
  }
  ctx.fillStyle = '#f7dc6f'; ctx.beginPath(); ctx.arc(x + obj.x * sx, y + obj.y * sy, big ? 11 : 7, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7d6608'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#e74c3c'; ctx.beginPath(); ctx.arc(x + S.vehicle.x * sx, y + S.vehicle.y * sy, big ? 7 : 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#2874a6'; ctx.beginPath(); ctx.arc(x + S.player.x * sx, y + S.player.y * sy, big ? 10 : 6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, big ? 'EMBERFALL VALE — click to set a waypoint · M / Esc to close' : 'MAP · M',
    x + w / 2, y - 26, big ? 22 : 14, '#f7dc6f', 'center', true);
  if (big) text(ctx, 'Meadow', x + w * 0.25, y + h * 0.78, 20, 'rgba(16,32,46,.75)', 'center', true),
    text(ctx, 'Pinewood', x + w * 0.25, y + h * 0.22, 20, 'rgba(255,248,225,.8)', 'center', true),
    text(ctx, 'Frostfields', x + w * 0.75, y + h * 0.22, 20, 'rgba(16,32,46,.7)', 'center', true),
    text(ctx, 'Sunflats', x + w * 0.75, y + h * 0.78, 20, 'rgba(90,64,35,.8)', 'center', true);
}

function hud(ctx, S, vw, vh) {
  // Character panel.
  panel(ctx, 18, 18, 288, 118);
  text(ctx, 'Wrenna of Lumenford', 36, 42, 20, '#fff8e1', 'left', true);
  text(ctx, `Level ${S.level} · ${S.coins} coins · ${S.embers} embers · ${S.frosts} frost`, 36, 68, 15, '#d6eaf8');
  const bar = (y, frac, color, label) => {
    ctx.fillStyle = 'rgba(255,255,255,.16)'; rr(ctx, 36, y, 252, 15, 7); ctx.fill();
    ctx.fillStyle = color; rr(ctx, 36, y, 252 * clamp(frac, 0, 1), 15, 7); ctx.fill();
    text(ctx, label, 162, y + 8, 12, '#10202e', 'center', true);
  };
  bar(84, S.hp / 100, '#58d68d', `Health ${Math.round(S.hp)}`);
  bar(106, S.stamina / 100, '#f7dc6f', S.inVehicle ? `Buggy speed ${Math.abs(Math.round(S.vehicle.speed))}` : 'Stamina');
  // Quest tracker.
  const q = QUESTS[S.questIdx];
  panel(ctx, vw / 2 - 310, 18, 620, 86);
  if (q) {
    const prog = q.type === 'collect' ? `  (${S.questCount}/${q.need})` : '';
    text(ctx, `✦ ${q.title}${prog}`, vw / 2, 44, 22, '#f7dc6f', 'center', true);
    text(ctx, q.text, vw / 2, 76, 17, '#f8f3e3', 'center');
  } else text(ctx, '✦ The beacon burns again ✦', vw / 2, 60, 24, '#f7dc6f', 'center', true);
  // Clock, weather, biome.
  panel(ctx, vw - 252, 18, 234, 76);
  const hrs = Math.floor(S.dayT * 24), mins = Math.floor((S.dayT * 24 - hrs) * 60);
  text(ctx, `${S.dayT > 0.28 && S.dayT < 0.78 ? '☀' : '☾'} ${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}  ${S.weather}`, vw - 135, 44, 19, '#fff8e1', 'center', true);
  text(ctx, biomeAt(S.player.x, S.player.y).replace('pinewood', 'Pinewood').replace('meadow', 'Meadow')
    .replace('sunflats', 'Sunflats').replace('frost', 'Frostfields').replace('lake', 'Lake Miren'),
    vw - 135, 72, 16, '#d6eaf8', 'center');
  // Controls hint + interact prompt + toast.
  panel(ctx, 18, vh - 58, 560, 42, 0.72);
  text(ctx, 'WASD move · Shift sprint · E talk / buggy · M map · wheel zoom · P pause', 34, vh - 37, 15, '#eaf2f8');
  if (S.prompt) { ctx.font = 'bold 19px Georgia, serif'; const w = ctx.measureText(S.prompt).width + 40;
    panel(ctx, vw / 2 - w / 2, vh - 128, w, 46, 0.92);
    text(ctx, S.prompt, vw / 2, vh - 104, 19, '#f7dc6f', 'center', true); }
  if (S.toastT > 0) { ctx.font = 'bold 21px Georgia, serif'; const w = ctx.measureText(S.toast).width + 44;
    panel(ctx, vw / 2 - w / 2, 122, w, 50, 0.9);
    text(ctx, S.toast, vw / 2, 148, 21, '#fff8e1', 'center', true); }
  if (S.dialogue) {
    panel(ctx, vw / 2 - 470, vh - 238, 780, 118, 0.95);
    text(ctx, S.dialogue.name, vw / 2 - 436, vh - 206, 21, '#f7dc6f', 'left', true);
    wrap(ctx, S.dialogue.text, vw / 2 - 436, vh - 172, 712, 20, 27);
    text(ctx, 'E / click to continue', vw / 2 + 276, vh - 138, 14, '#aebfd0', 'right');
  }
}

function wrap(ctx, s, x, y, maxW, size, lh) {
  ctx.font = `${size}px Georgia, serif`; ctx.fillStyle = '#f8f3e3'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let line = '', yy = y;
  for (const word of s.split(' ')) {
    if (ctx.measureText(line + word).width > maxW) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += word + ' ';
  }
  ctx.fillText(line, x, yy);
}

function overlay(ctx, S, vw, vh) {
  if (S.mode === 'title') {
    const g = ctx.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, 'rgba(10,20,34,.28)'); g.addColorStop(1, 'rgba(10,20,34,.78)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    text(ctx, 'EMBERFALL VALE', vw / 2, 190, 84, '#fff8e1', 'center', true);
    text(ctx, 'An open-world adventure across meadow, pinewood, sunflats and frost', vw / 2, 252, 24, '#f7dc6f', 'center');
    panel(ctx, vw / 2 - 430, 300, 860, 238, 0.86);
    wrap(ctx, 'The beacon at Frostgate Keep has gone dark. Walk or drive the whole vale: gather ember shards in Embergrove, cross Lake Miren on the Long Bridge, carry a parcel to the Sunspire Ruins, and bring cold fire back north to light the beacon again.',
      vw / 2 - 390, 348, 780, 21, 30);
    text(ctx, 'WASD / arrows — move      Shift — sprint      E — talk, gather, drive the buggy', vw / 2, 468, 19, '#d6eaf8', 'center');
    text(ctx, 'M — full map & route      Mouse wheel — zoom      Click map — set waypoint      P — pause', vw / 2, 500, 19, '#d6eaf8', 'center');
    ctx.fillStyle = '#c0392b'; rr(ctx, vw / 2 - 170, 566, 340, 66, 14); ctx.fill();
    ctx.strokeStyle = '#f7dc6f'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, '▶  BEGIN THE JOURNEY', vw / 2, 600, 26, '#fff8e1', 'center', true);
    text(ctx, 'or press Enter', vw / 2, 656, 16, '#d6eaf8', 'center');
  } else if (S.mode === 'pause') {
    ctx.fillStyle = 'rgba(10,18,28,.62)'; ctx.fillRect(0, 0, vw, vh);
    panel(ctx, vw / 2 - 280, vh / 2 - 170, 560, 340, 0.94);
    text(ctx, 'PAUSED', vw / 2, vh / 2 - 112, 44, '#fff8e1', 'center', true);
    text(ctx, 'WASD move · Shift sprint · E interact / buggy', vw / 2, vh / 2 - 40, 19, '#d6eaf8', 'center');
    text(ctx, 'M map & route · wheel zoom · P / Esc resume', vw / 2, vh / 2, 19, '#d6eaf8', 'center');
    text(ctx, `Quests done ${S.questIdx}/6 · coins ${S.coins} · landmarks found ${S.discovered.size}/6`, vw / 2, vh / 2 + 52, 19, '#f7dc6f', 'center');
    text(ctx, 'Press P to keep exploring', vw / 2, vh / 2 + 112, 18, '#aebfd0', 'center');
  } else if (S.mode === 'win') {
    ctx.fillStyle = 'rgba(10,18,28,.55)'; ctx.fillRect(0, 0, vw, vh);
    panel(ctx, vw / 2 - 400, vh / 2 - 220, 800, 440, 0.95);
    text(ctx, '✦ THE BEACON BURNS ✦', vw / 2, vh / 2 - 150, 48, '#f7dc6f', 'center', true);
    wrap(ctx, 'Ember and frost together wake the old light. From Pinewatch to Sunspire, every road in the vale is lit again — and Wrenna of Lumenford is the reason.',
      vw / 2 - 350, vh / 2 - 84, 700, 21, 30);
    text(ctx, `Time ${Math.floor(S.elapsed / 60)}:${String(Math.floor(S.elapsed % 60)).padStart(2, '0')} · Coins ${S.coins} · Level ${S.level}`, vw / 2, vh / 2 + 22, 22, '#fff8e1', 'center', true);
    text(ctx, `Landmarks discovered ${S.discovered.size}/6 · Quests complete 6/6`, vw / 2, vh / 2 + 62, 20, '#d6eaf8', 'center');
    ctx.fillStyle = '#2874a6'; rr(ctx, vw / 2 - 160, vh / 2 + 104, 320, 60, 13); ctx.fill();
    text(ctx, '↻  PLAY AGAIN (R)', vw / 2, vh / 2 + 135, 24, '#fff8e1', 'center', true);
  }
}

export function draw(ctx, S, vw, vh) {
  const view = terrain(ctx, S, vw, vh);
  worldLayer(ctx, S, vw, vh, view);
  // Day / night tint and weather.
  const night = clamp(1 - Math.sin(clamp((S.dayT - 0.25) / 0.55, 0, 1) * Math.PI), 0, 1);
  if (night > 0.03) { ctx.fillStyle = `rgba(8,16,44,${night * 0.42})`; ctx.fillRect(0, 0, vw, vh);
    ctx.fillStyle = 'rgba(255,240,190,.9)';
    for (let i = 0; i < 70; i++) { const x = (i * 173) % vw, y = (i * 97) % (vh * 0.6);
      ctx.globalAlpha = night * (0.4 + (i % 5) / 8); ctx.fillRect(x, y, 2.4, 2.4); }
    ctx.globalAlpha = 1; }
  if (S.weather !== 'Clear') {
    ctx.strokeStyle = S.weather === 'Rain' ? 'rgba(174,214,241,.65)' : 'rgba(255,255,255,.9)';
    ctx.lineWidth = S.weather === 'Rain' ? 2 : 3;
    for (const p of S.particles) { ctx.beginPath(); ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + (S.weather === 'Rain' ? -4 : 2), p.y + (S.weather === 'Rain' ? 16 : 4)); ctx.stroke(); }
  }
  if (S.mode !== 'title') { hud(ctx, S, vw, vh); minimap(ctx, S, vw, vh, S.showMap); }
  overlay(ctx, S, vw, vh);
}
