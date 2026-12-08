// Builds clarissa-build.html (the mockup page) and ../docs/hardware-plan.md from data.js.
// Usage: node build.js   Units: drawings in mm (rack, dock) or inches (desk plan).
const fs = require('fs');
const path = require('path');
const D = require('./data');

// ---------- checks ----------
for (const r of D.RACKS) {
  const us = D.UNITS.filter((u) => u.rack === r.id);
  const tot = us.reduce((a, u) => a + u.h, 0);
  if (Math.abs(tot - r.nU) > 1e-9) throw new Error(`${r.short} units add to ${tot}, not ${r.nU}`);
  us.forEach((u, i) => { const prev = i ? us[i - 1].u0 + us[i - 1].h : 0; if (Math.abs(prev - u.u0) > 1e-9) throw new Error(`gap/overlap at ${u.key}`); });
}
if (D.UNITS.some((u) => !D.RACKS.find((r) => r.id === u.rack))) throw new Error('unit on an unknown rack');

const sum = (rows, k) => rows.reduce((a, r) => a + r[k], 0);
const now = D.BOM.filter((b) => b.phase === 'now'), later = D.BOM.filter((b) => b.phase === 'later');
const T = { nowLo: sum(now, 'lo'), nowHi: sum(now, 'hi'), laterLo: sum(later, 'lo'), laterHi: sum(later, 'hi') };
const printsNow = D.PRINTS.filter((p) => p.phase === 'now');
const G = { g: sum(printsNow, 'g'), hr: sum(printsNow, 'hr'), gAll: sum(D.PRINTS, 'g') };
const peakW = D.POWER.filter((p) => p.outlet === 'Battery').reduce((a, p) => a + p.w, 0);

// ---------- svg helpers ----------
const f = (n) => (Math.round(n * 100) / 100).toString();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const at = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => `${k}="${typeof v === 'number' ? f(v) : esc(v)}"`).join(' ');
const R = (x, y, w, h, o = {}) => `<rect ${at({ x, y, width: w, height: h, ...o })}/>`;
const C = (cx, cy, r, o = {}) => `<circle ${at({ cx, cy, r, ...o })}/>`;
const L = (x1, y1, x2, y2, o = {}) => `<line ${at({ x1, y1, x2, y2, ...o })}/>`;
const P = (d, o = {}) => `<path ${at({ d, ...o })}/>`;
const X = (x, y, s, o = {}) => `<text ${at({ x, y, ...o })}>${esc(s)}</text>`;
const Gt = (x, y, inner) => `<g transform="translate(${f(x)} ${f(y)})">${inner}</g>`;

const RB = { green: '#61bb46', yellow: '#fdb827', orange: '#f5821f', red: '#e03a3e', purple: '#963d97', blue: '#009ddc' };
const RBL = Object.values(RB);
const HW = { plat: '#d6d3ce', platD: '#c8c4bf', paper: '#f7f7f5', ink: '#111111', housing: '#1a1a1a', alu: '#dcdfe2', aluD: '#9ea3a9', steel: '#4a4d52', rail: '#cfd2d6', pink: '#ff4fa3', cyan: '#00c2ff', lime: '#a6e22e', yel: '#ffe600', port: '#17181a', wood: '#b88a5a', woodD: '#8a6740' };

const sparkle = (x, y, s, fill) => P(`M${f(x)},${f(y - s)} Q${f(x + s * 0.18)},${f(y - s * 0.18)} ${f(x + s)},${f(y)} Q${f(x + s * 0.18)},${f(y + s * 0.18)} ${f(x)},${f(y + s)} Q${f(x - s * 0.18)},${f(y + s * 0.18)} ${f(x - s)},${f(y)} Q${f(x - s * 0.18)},${f(y - s * 0.18)} ${f(x)},${f(y - s)}Z`, { fill, stroke: HW.ink, 'stroke-width': 0.5 });
const star = (x, y, r, fill) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += `${i ? 'L' : 'M'}${f(x + rr * Math.cos(a))},${f(y + rr * Math.sin(a))}`; } return P(d + 'Z', { fill, stroke: HW.ink, 'stroke-width': 0.5, 'stroke-linejoin': 'round' }); };
const squiggle = (x, y, w, col) => { let d = `M${f(x)},${f(y)}`; for (let i = 0; i < 4; i++) d += ` q${f(w / 8)},${i % 2 ? 3 : -3} ${f(w / 4)},0`; return P(d, { fill: 'none', stroke: col, 'stroke-width': 1.4, 'stroke-linecap': 'round' }); };
const bolt = (x, y, s) => P(`M${f(x + 12 * s)},${f(y)} L${f(x + 2 * s)},${f(y + 22 * s)} H${f(x + 10 * s)} L${f(x + 6 * s)},${f(y + 40 * s)} L${f(x + 20 * s)},${f(y + 15 * s)} H${f(x + 12.5 * s)} L${f(x + 17 * s)},${f(y)}Z`, { fill: 'url(#boltg)', stroke: HW.ink, 'stroke-width': 0.6, 'stroke-linejoin': 'round' });

// ---------- rack geometry (mm) ----------
const U = 44.45, RW = 281, PX = 13.5, PW = 254, HANDLE = D.HANDLE;
const RK = Object.fromEntries(D.RACKS.map((r) => [r.id, r]));
const BASE = D.RACKS[0], TOPR = D.RACKS[D.RACKS.length - 1];
const zU = (rid, u) => { const r = RK[rid]; return r.z0 + (r.hf - r.nU * U) / 2 + u * U; };
const TOTAL_H = TOPR.z0 + TOPR.hf + HANDLE;
const ORDERED = D.UNITS.slice().sort((a, b) => zU(b.rack, b.u0) - zU(a.rack, a.u0));
const unitNo = (u) => ORDERED.indexOf(u) + 1;
const caps = (hp) => R(0, 0, 16, hp, { fill: 'url(#chk)' }) + R(238, 0, 16, hp, { fill: 'url(#chk)' }) + L(16, 0, 16, hp, { stroke: HW.ink, 'stroke-width': 0.6 }) + L(238, 0, 238, hp, { stroke: HW.ink, 'stroke-width': 0.6 });
const band = (y, h = 2.6) => RBL.map((c, i) => R(16 + i * 37, y, 37, h, { fill: c })).join('');
const ears = (hp) => R(0, 0, 21, hp, { fill: HW.rail, stroke: HW.aluD, 'stroke-width': 0.4 }) + R(233, 0, 21, hp, { fill: HW.rail, stroke: HW.aluD, 'stroke-width': 0.4 });
const tab = (x, y, s) => R(x, y, 30, 9, { fill: HW.paper, stroke: HW.ink, 'stroke-width': 0.4 }) + R(x, y, 4, 9, { fill: 'url(#chk)' }) + X(x + 17, y + 6.4, s, { 'font-size': 5, 'text-anchor': 'middle', class: 'mono', fill: HW.ink });
const rj = (x, y, col) => R(x, y, 11.7, 9, { fill: '#2a2b2e', rx: 0.6 }) + R(x + 1.5, y + 1.5, 8.7, 6, { fill: HW.port }) + (col ? R(x + 1, y + 9, 9.7, 7, { fill: col, stroke: HW.ink, 'stroke-width': 0.3, rx: 1 }) : '');

const FRONT = {
  pass: (hp) => R(0, 0, 254, hp, { fill: HW.plat, stroke: HW.ink, 'stroke-width': 0.5 }) + R(40, hp / 2 - 4, 174, 8, { fill: HW.housing, rx: 4 }) + Array.from({ length: 34 }, (_, i) => L(43 + i * 5, hp / 2 - 3.4, 45 + i * 5, hp / 2 + 3.4, { stroke: '#444', 'stroke-width': 0.6 })).join(''),
  nas: (hp) => R(0, 0, 254, hp, { fill: 'none', stroke: '#808080', 'stroke-width': 0.9, 'stroke-dasharray': '5 3' }) + X(127, hp / 2 - 2, '2U NAS', { 'font-size': 11, 'text-anchor': 'middle', class: 'mono b', fill: '#808080' }) + X(127, hp / 2 + 12, 'spring · printed SSD cage', { 'font-size': 7, 'text-anchor': 'middle', class: 'mono', fill: '#808080' }),
  studio: (hp) => {
    const sx = 28.5, top = hp - 3 - 95, wb = top + 87, py = wb - 16.1;
    let s = R(0, hp - 21.4, 21, 21.4, { fill: HW.rail, stroke: HW.aluD, 'stroke-width': 0.4 }) + R(233, hp - 21.4, 21, 21.4, { fill: HW.rail, stroke: HW.aluD, 'stroke-width': 0.4 });
    s += R(sx + 28, wb, 141, 8, { fill: '#2a2b2e' }) + Array.from({ length: 46 }, (_, i) => C(sx + 31 + i * 3, wb + 4, 0.6, { fill: '#666' })).join('');
    s += R(sx, top, 197, 87, { fill: HW.alu, stroke: HW.aluD, 'stroke-width': 0.7, rx: 7 }) + R(sx + 3, top + 2, 191, 3, { fill: '#eef0f2', rx: 1.5 });
    s += [32.1, 46.9].map((x) => R(sx + x - 1.3, py - 4.15, 2.65, 8.3, { fill: HW.port, rx: 1.3 })).join('') + R(sx + 73.9 - 13.4, py - 1.3, 26.8, 2.65, { fill: HW.port, rx: 1.2 }) + C(sx + 164.6, py, 1.2, { fill: '#fff', stroke: '#9aa0a6', 'stroke-width': 0.3 });
    s += R(21, hp - 3, 212, 3, { fill: HW.steel });
    return s;
  },
  edge: (hp) => {
    const b = hp - 3;
    let s = ears(hp) + R(21, b, 212, 3, { fill: HW.plat, stroke: HW.ink, 'stroke-width': 0.3 });
    s += R(25, b - 35, 103, 35, { fill: 'none', stroke: '#808080', 'stroke-width': 0.8, 'stroke-dasharray': '4 2.5' }) + X(76.5, b - 15, 'Jetson · May', { 'font-size': 7, 'text-anchor': 'middle', class: 'mono', fill: '#808080' });
    // Topping DX1 II, 100 × 32 mm face: jacks left, knob right
    const dx = 131, jack = { fill: '#0c0c0d', stroke: '#8a8d92', 'stroke-width': 0.6 };
    s += R(dx, b - 32, 100, 32, { fill: '#232427', stroke: HW.ink, 'stroke-width': 0.5, rx: 3 });
    s += C(dx + 12, b - 12, 2.6, jack) + C(dx + 24, b - 12, 3.2, jack) + C(dx + 36, b - 12, 2.6, jack) + C(dx + 56, b - 12, 1, { fill: RB.blue });
    s += X(dx + 20, b - 22, 'DX1 II', { 'font-size': 5, 'text-anchor': 'middle', class: 'mono', fill: '#b9bcc1' });
    s += C(dx + 83, b - 16, 11, { fill: '#3a3c40', stroke: '#8a8d92', 'stroke-width': 0.8 }) + L(dx + 83, b - 25, dx + 83, b - 20, { stroke: '#e8e8e8', 'stroke-width': 1 });
    return s;
  },
  doodle: (hp) => R(0, 0, 254, hp, { fill: HW.housing }) + R(0, 0, 16, hp, { fill: 'url(#chkd)' }) + R(238, 0, 16, hp, { fill: 'url(#chkd)' }) + star(36, 14, 6, HW.yel) + sparkle(58, 13, 4.5, HW.cyan) + squiggle(28, 32, 34, HW.pink) + bolt(80, 5, 0.85) + C(108, 12, 2.6, { fill: 'none', stroke: HW.lime, 'stroke-width': 1.2 }) + squiggle(112, 20, 40, HW.cyan) + star(160, 22, 8.5, HW.pink) + sparkle(186, 12, 3.6, HW.yel) + squiggle(176, 34, 30, HW.lime) + star(215, 26, 5.5, HW.cyan) + C(200, 36, 1.6, { fill: HW.cyan }),
  switch: (hp) => {
    const x = 27, y = (hp - 27) / 2;
    let s = R(0, 0, 254, hp, { fill: HW.plat, stroke: HW.ink, 'stroke-width': 0.5 }) + R(x - 1.5, y - 1.5, 203, 30, { fill: HW.platD });
    s += R(x, y, 200, 27, { fill: '#3d4045', stroke: '#222', 'stroke-width': 0.4, rx: 1 });
    D.PORTS.slice(0, 8).forEach((p, i) => { s += rj(x + 6 + i * 16, y + 4, null); });
    s += R(x + 140, y + 5, 15, 9, { fill: '#555a60' }) + R(x + 141.5, y + 6.5, 12, 6, { fill: HW.port });
    s += X(x + 147, y + 21, 'SFP+', { 'font-size': 4, 'text-anchor': 'middle', class: 'mono', fill: '#c4c7cb' });
    s += C(x + 188, y + 7, 1, { fill: RB.green }) + tab(x + 160, y + 15, 'switch');
    return s;
  },
  patch: (hp) => {
    let s = R(0, 0, 254, hp, { fill: HW.plat, stroke: HW.ink, 'stroke-width': 0.5 });
    for (let i = 0; i < 10; i++) { const x = 30 + i * 19.6; s += R(x, 13, 14.6, 16.5, { fill: HW.housing, rx: 1 }) + R(x + 2.4, 16, 9.8, 8, { fill: '#333' }) + X(x + 7.3, 9.5, String(i + 1), { 'font-size': 5, 'text-anchor': 'middle', class: 'mono', fill: HW.ink }); }
    return s;
  },
  window: (hp) => {
    let s = R(0, 0, 254, hp, { fill: HW.plat }) + caps(hp) + band(0) + band(hp - 2.6);
    const wx = 30, wy = 9, ww = 194, wh = 70;
    s += R(wx + 1.5, wy + 1.5, ww, wh, { fill: HW.ink }) + R(wx, wy, ww, wh, { fill: HW.paper, stroke: HW.ink, 'stroke-width': 0.8 });
    for (let i = 0; i < 5; i++) s += L(wx + 3, wy + 2 + i * 1.5, wx + ww - 3, wy + 2 + i * 1.5, { stroke: HW.ink, 'stroke-width': 0.35 });
    s += R(wx + 6, wy + 1.6, 6, 6, { fill: HW.paper, stroke: HW.ink, 'stroke-width': 0.5 }) + R(wx + ww / 2 - 26, wy + 0.8, 52, 8, { fill: HW.paper }) + X(wx + ww / 2, wy + 6.6, 'AI HOMELAB', { 'font-size': 6.2, 'text-anchor': 'middle', class: 'mono b', fill: HW.ink });
    s += L(wx, wy + 9.5, wx + ww, wy + 9.5, { stroke: HW.ink, 'stroke-width': 0.6 });
    s += R(wx + 8, wy + 17, 34, 44, { fill: HW.plat, stroke: HW.ink, 'stroke-width': 0.5 }) + bolt(wx + 15, wy + 20, 0.95);
    [0.92, 0.66, 0.8, 0.5, 0.72, 0.58].forEach((w, i) => { s += R(wx + 52, wy + 16 + i * 8, 130 * w, 5.5, { fill: RBL[i], stroke: HW.ink, 'stroke-width': 0.4 }); });
    return s;
  },
  name: (hp) => {
    let s = R(0, 0, 254, hp, { fill: HW.plat }) + caps(hp) + band(0) + L(16, hp - 4, 238, hp - 4, { stroke: '#808080', 'stroke-width': 0.4 });
    const cols = [RB.green, RB.yellow, RB.orange, RB.red, RB.purple, RB.blue, RB.green, RB.yellow];
    'CLARISSA'.split('').forEach((ch, i) => { s += X(127 + (i - 3.5) * 15.5, hp - 9, ch, { 'font-size': 30, 'text-anchor': 'middle', class: 'anton', fill: cols[i], stroke: HW.ink, 'stroke-width': 0.7, 'paint-order': 'stroke' }); });
    return s + sparkle(36, hp / 2 + 1, 6, HW.cyan) + star(218, hp / 2 + 1, 6.5, HW.pink);
  },
};

const DEFS = `<defs><pattern id="chk" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${HW.pink}"/><rect width="4" height="4" fill="#444" opacity=".85"/><rect x="4" y="4" width="4" height="4" fill="#444" opacity=".85"/></pattern><pattern id="chkd" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#9c2c63"/><rect width="4" height="4" fill="#111"/><rect x="4" y="4" width="4" height="4" fill="#111"/></pattern><linearGradient id="boltg" x1="0" y1="0" x2="0" y2="1">${RBL.map((c, i) => `<stop offset="${f(i / 5)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;

function frame(r, rear, handle) {
  const top = -(r.z0 + r.hf), railS = { fill: HW.rail, stroke: HW.aluD, 'stroke-width': 0.5 };
  let s = R(0, -(r.z0 + 16), RW, 16, { fill: HW.steel }) + R(0, top, RW, 16, { fill: HW.steel });
  s += R(0, top + 16, 20, r.hf - 32, railS) + R(261, top + 16, 20, r.hf - 32, railS) + R(20, top + 16, 241, r.hf - 32, { fill: '#2b2c2f' });
  if (!rear) {
    const z0 = zU(r.id, 0), z1 = zU(r.id, r.nU);
    s += R(13.5, -z1, 21, z1 - z0, { fill: '#e2e4e7', stroke: HW.aluD, 'stroke-width': 0.4 }) + R(246.5, -z1, 21, z1 - z0, { fill: '#e2e4e7', stroke: HW.aluD, 'stroke-width': 0.4 });
    for (let u = 0; u < r.nU; u++) for (const o of [6.35, 22.225, 38.1]) { const z = zU(r.id, u) + o; s += C(22.24, -z, 2.4, { fill: '#55595f' }) + C(258.76, -z, 2.4, { fill: '#55595f' }); }
  }
  if (handle) s += R(46, top - HANDLE, 189, 12, { ...railS, rx: 6 }) + R(52, top - HANDLE + 6, 14, HANDLE - 6, { fill: HW.rail }) + R(215, top - HANDLE + 6, 14, HANDLE - 6, { fill: HW.rail });
  if (r.z0 === 0) s += R(8, 0, 22, 5, { fill: '#222' }) + R(251, 0, 22, 5, { fill: '#222' });
  return s;
}
const ghostRack = (r, inner) => r.phase === 'later' ? `<g opacity="0.62">${inner}</g>` + R(-3, -(r.z0 + r.hf + HANDLE + 3), RW + 6, r.hf + HANDLE + 3, { fill: 'none', stroke: 'currentColor', 'stroke-width': 1, 'stroke-dasharray': '7 4' }) : inner;
const SRC_FILL = { buy: RB.blue, print: RB.orange, later: '#9a9a9a' };
function rackFront() {
  let s = DEFS;
  for (const r of D.RACKS) {
    let g = frame(r, false, r === TOPR);
    for (const u of D.UNITS.filter((x) => x.rack === r.id)) g += Gt(PX, -(zU(r.id, u.u0 + u.h) - 0.4), FRONT[u.key](u.h * U - 0.8));
    for (let k = 1; k <= r.nU; k++) g += X(-10, -(zU(r.id, k - 1) + U / 2) + 4.5, String(k), { 'font-size': 13, 'text-anchor': 'end', class: 'mono', fill: 'currentColor' });
    s += ghostRack(r, g);
    if (r.phase === 'later') s += X(-14, -(r.z0 + r.hf + HANDLE + 9), `${r.short} ${r.nU}U · spring`, { 'font-size': 12, class: 'mono b', fill: 'currentColor' });
  }
  for (const u of ORDERED) {
    const zc = -zU(u.rack, u.u0 + u.h / 2);
    s += L(RW + 4, zc, RW + 16, zc, { stroke: 'currentColor', 'stroke-width': 0.6 }) + C(RW + 26, zc, 9, { fill: SRC_FILL[u.src], stroke: HW.ink, 'stroke-width': 0.6 }) + X(RW + 26, zc + 4.6, String(unitNo(u)), { 'font-size': 12, 'text-anchor': 'middle', class: 'mono b', fill: HW.ink });
  }
  return `<svg viewBox="-44 ${-TOTAL_H - 26} ${RW + 92} ${TOTAL_H + 44}" role="img" aria-label="Front view: 8U T1 Plus now, 4U T0 Plus stacked on top later" class="rack" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

// rear wiring: simplified rear elevation, device runs left, power right
function rackRear() {
  let s = DEFS;
  const box = (rid, u0, h, w, label, ghost, fill = '#3a3c40') => { const hp = h * U - 0.8, top = -(zU(rid, u0 + h) - 0.4), x = PX + (254 - w) / 2; return R(x, top + (ghost ? 0 : hp - Math.min(hp, 90)), w, ghost ? hp : Math.min(hp, 90), { fill: ghost ? 'none' : fill, stroke: ghost ? '#9a9a9a' : '#111', 'stroke-width': 0.8, 'stroke-dasharray': ghost ? '5 3' : undefined, rx: 2 }) + X(PX + 127, top + hp / 2 + 4, label, { 'font-size': 11, 'text-anchor': 'middle', class: 'mono', fill: ghost ? '#9a9a9a' : '#e8e8e8' }); };
  let g = frame(BASE, true, false);
  g += R(PX, -(zU('base', 0.5) - 0.4), 254, 0.5 * U - 0.8, { fill: HW.plat });
  g += Gt(PX + 28.5, -(zU('base', 0.5) + 3 + 95), R(0, 0, 197, 87, { fill: HW.alu, stroke: HW.aluD, 'stroke-width': 0.7, rx: 7 }) + R(14, 8, 169, 46, { fill: '#c9ccd0', rx: 3 }) + X(98.5, 34, 'exhaust · keep open', { 'font-size': 10, 'text-anchor': 'middle', class: 'mono', fill: '#444' }));
  g += box('base', 3, 1, 210, 'DX1 · Jetson', false, '#2f3033') + box('base', 4, 1, 200, 'switch rear · 12 V in', false) + box('base', 5, 1, 220, 'coupler backs 1–10', false, '#55585d') + box('base', 6, 1, 230, 'spare', true) + box('base', 7, 1, 230, '', true);
  s += g;
  { const ux = PX + 254 - 181, y1 = -(zU('base', 3) - 0.4), y2 = -(zU('base', 0.5) + 3 + 95); s += L(ux, y1, ux, y2, { stroke: '#b9bcc1', 'stroke-width': 2.4 }) + X(ux + 5, (y1 + y2) / 2 + 3.5, 'USB-C to Studio', { 'font-size': 9, class: 'mono', fill: '#b9bcc1' }); }
  s += ghostRack(TOPR, frame(TOPR, true, true) + box('top', 0, 2, 230, 'NAS · spring', true) + box('top', 2, 2, 230, '', true));
  const jackX = (n) => PX + 254 - (30 + (n - 1) * 19.6 + 7.3), jz = -zU('base', 5.5);
  const runs = [
    { n: 1, col: RB.green, from: [PX + 100, -(zU('base', 0.5) + 3 + 22)] },
    { n: 2, col: RB.yellow, from: [PX + 60, -zU('top', 1)], dash: true },
    { n: 3, col: RB.orange, from: [PX + 190, -zU('base', 3.2)], dash: true },
    { n: 4, col: RB.red, from: [-30, -zU('base', 4.22)], dash: true },
  ];
  runs.forEach((r, i) => { const px = 26 + i * 4.5, jx = jackX(r.n), yy = r.n === 2 ? jz - 12 : jz + 12; s += P(`M${f(r.from[0])},${f(r.from[1])} H${f(px)} V${f(yy)} H${f(jx)} V${f(r.n === 2 ? jz - 5 : jz + 5)}`, { fill: 'none', stroke: r.col, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-dasharray': r.dash ? '6 3' : undefined }); });
  [5, 6, 7].forEach((n, i) => { const jx = jackX(n); s += P(`M${f(jx)},${f(jz + 6)} V${f(-zU('base', 4.8) - i * 4)} H${f(-30)}`, { fill: 'none', stroke: RB.purple, 'stroke-width': 3, 'stroke-linejoin': 'round' }); });
  s += X(-34, -zU('base', 4.22) + 4, 'uplink · later', { 'font-size': 11, 'text-anchor': 'end', class: 'mono', fill: 'currentColor' });
  s += X(-34, -zU('base', 4.8) - 12, 'to laptop dock', { 'font-size': 11, 'text-anchor': 'end', class: 'mono', fill: 'currentColor' });
  [[zU('base', 1.5), 1], [zU('base', 3.5), 0.45], [zU('base', 4.5), 1], [zU('base', 3.3), 1], [zU('top', 1), 0.45]].forEach(([z, op], i) => { const px = 255 - i * 4; s += P(`M${f(PX + 200)},${f(-z)} H${f(px)} V${f(-zU('base', 0.25))} V${f(30 + i * 3)}`, { fill: 'none', stroke: '#111', 'stroke-width': 2.6, 'stroke-linejoin': 'round', opacity: op }); });
  s += X(RW + 8, 48, 'power → UPS below', { 'font-size': 11, class: 'mono', fill: 'currentColor' });
  s += X(RW / 2, -TOTAL_H - 18, 'seen from behind · jack 1 is on the right', { 'font-size': 11, 'text-anchor': 'middle', class: 'mono', fill: 'currentColor' });
  return `<svg viewBox="-150 ${-TOTAL_H - 36} ${RW + 270} ${TOTAL_H + 100}" role="img" aria-label="Rear wiring of the stacked racks" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

// ---------- desk plan (inches; origin = window corner, x along back wall, y into the room) ----------
function deskPlan() {
  const k = 'stroke-width';
  let s = '';
  s += L(0, 0, 124, 0, { stroke: 'currentColor', [k]: 1.2 }) + L(0, 0, 0, 58, { stroke: 'currentColor', [k]: 1.2 }) + X(1.5, -1.6, 'back wall', { 'font-size': 2.4, class: 'mono', fill: 'currentColor' }) + X(-1.4, 30, 'window wall', { 'font-size': 2.4, class: 'mono', fill: 'currentColor', transform: 'rotate(-90 -1.4 30)', 'text-anchor': 'middle' });
  s += P('M0 0 H66.9 V19.7 H19.7 V47.2 H0 Z', { fill: '#c99a66', stroke: '#6d5032', [k]: 0.3 }) + R(66.9, 0, 19.69, 40, { fill: '#2f3033', stroke: '#111', [k]: 0.3 });
  s += R(55.5, 2, 11.4, 17.7, { fill: 'none', stroke: '#6d5032', [k]: 0.3, 'stroke-dasharray': '1 0.8' }) + R(60.8, 3, 3.9, 14, { fill: '#2a2b2e', opacity: 0.35, stroke: '#111', [k]: 0.25, 'stroke-dasharray': '0.8 0.6' });
  // outlets
  [32, 116.9].forEach((x) => { s += R(x - 1.4, -0.2, 2.8, 1.6, { fill: '#fff', stroke: '#111', [k]: 0.3 }); });
  // rack directly above the UPS
  s += R(55.5, 1.6, 11.06, 10.24, { fill: '#2b2c2f', stroke: '#111', [k]: 0.35 }) + R(57.3, 6.3, 7.4, 0.55, { fill: HW.rail }) + RBL.map((c, i) => R(55.9 + i * 1.71, 10.9, 1.71, 0.6, { fill: c })).join('');
  // monitor, riser + Air, keyboard, mouse
  s += R(29, 3, 24.2, 1.2, { fill: '#2a2b2e' }) + R(37.6, 4.2, 7, 4, { fill: '#55585d' }) + R(16, 1.5, 12, 9, { fill: '#9a9da2', stroke: '#555', [k]: 0.2 }) + R(16.4, 1.9, 11.2, 0.5, { fill: '#e6dac3' }) + R(16.6, 2.6, 10.8, 7.4, { fill: '#e6dac3', opacity: 0.9 });
  s += R(33.7, 10.7, 14.8, 5.2, { fill: '#e8e8e4', stroke: '#777', [k]: 0.2 }) + R(50.5, 11.6, 2.6, 4.2, { fill: '#e8e8e4', stroke: '#777', [k]: 0.2, rx: 1.2 });
  // laptop dock in the window corner
  s += R(1.6, 1.6, 6.3, 5.9, { fill: HW.plat, stroke: '#111', [k]: 0.3 }) + [2.4, 4.1, 5.9].map((x, i) => R(x, 1.9, [0.64, 0.73, 0.45][i], 5.3, { fill: i === 2 ? '#e6dac3' : '#8d9096', stroke: '#222', [k]: 0.15 })).join('');
  // bench
  s += R(68.5, 14, 16.5, 24, { fill: '#3e5a46', opacity: 0.9 }) + X(76.7, 34, 'bench', { 'font-size': 2.4, 'text-anchor': 'middle', class: 'mono', fill: '#fff' });
  // under-desk cable clips: rack → dock (data), UPS → outlet (power)
  s += P('M55.5 2.6 H8.6', { fill: 'none', stroke: RB.purple, [k]: 0.55, 'stroke-dasharray': '1.2 0.8' }) + P('M60.8 6 C 52 5, 36 4, 32 1.4', { fill: 'none', stroke: '#111', [k]: 0.5 }) + P('M53.2 4.6 C 54 6, 55 7, 55.5 7.2', { fill: 'none', stroke: '#111', [k]: 0.35, 'stroke-dasharray': '0.8 0.5' });
  // wifi from the other room
  s += [3, 5, 7].map((r) => P(`M${f(122 - r * 0.7)},${f(12 - r)} A ${r} ${r} 0 0 0 ${f(122 - r * 0.7)},${f(12 + r)}`, { fill: 'none', stroke: RB.red, [k]: 0.5 })).join('');
  // chair
  s += C(43, 34, 6, { fill: 'none', stroke: 'currentColor', [k]: 0.35, 'stroke-dasharray': '1 0.7' });
  // labels (leaders kept short; text in open floor)
  const lab = (x, y, t, a = 'start') => X(x, y, t, { 'font-size': 2.5, 'text-anchor': a, class: 'mono', fill: 'currentColor' });
  s += lab(65.6, 27.5, 'rack, with', 'end') + lab(65.6, 30.5, 'UPS below', 'end') + L(61, 25.3, 61, 12.2, { stroke: 'currentColor', [k]: 0.2 });
  s += lab(9.5, 12.5, 'laptop dock') + L(9.4, 11.6, 6, 7.6, { stroke: 'currentColor', [k]: 0.2 });
  s += lab(21, 24, 'flat Cat6 under the desk', 'start') + L(26, 22.2, 26, 3, { stroke: RB.purple, [k]: 0.2 });
  s += lab(22, -1.6, 'outlet 32"') + lab(116.9, -1.6, 'outlet', 'middle') + lab(121, 23, 'Wi-Fi from the', 'end') + lab(121, 26, 'router, other room', 'end');
  s += lab(22.5, 8, 'Air', 'middle') + lab(41, 7.4, 'monitor', 'middle');
  // dims
  s += L(0, 52, 66.9, 52, { stroke: 'currentColor', [k]: 0.2 }) + lab(33.4, 51, '66.9"', 'middle') + L(88.5, 0, 88.5, 40, { stroke: 'currentColor', [k]: 0.2 }) + lab(89.4, 21, '40"');
  return `<svg viewBox="-4 -5 129 61" role="img" aria-label="Desk plan: rack above the UPS, laptop dock in the window corner" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

// ---------- laptop dock, front view (mm) ----------
function dock() {
  const slots = [{ n: 'Intel MBP', t: 16.2, h: 245.9, c: '#8d9096' }, { n: 'Dell 16 Plus', t: 16.99, h: 251, c: '#5d6066' }, { n: 'Air (March)', t: 11.3, h: 215, c: '#e6dac3', ghost: true }];
  const wall = 6, cl = 2, wallH = 60;
  let x = 20, s = R(0, -12, 160, 12, { fill: HW.plat, stroke: HW.ink, 'stroke-width': 0.6 });
  s += R(x - wall, -12 - wallH, wall, wallH, { fill: HW.plat, stroke: HW.ink, 'stroke-width': 0.6 });
  slots.forEach((sl, i) => {
    const w = sl.t + cl;
    s += R(x + cl / 2, -12 - sl.h, sl.t, sl.h, { fill: sl.ghost ? 'none' : sl.c, stroke: sl.ghost ? '#808080' : HW.ink, 'stroke-width': 0.6, 'stroke-dasharray': sl.ghost ? '4 3' : undefined, rx: 2 });
    const tx = x + w / 2 + 2.8, ty = -12 - sl.h / 2 - 20;
    s += X(tx, ty, sl.n, { 'font-size': 8, 'text-anchor': 'middle', class: 'mono b', fill: sl.ghost ? 'currentColor' : (i === 1 ? '#f7f7f5' : '#111'), transform: `rotate(-90 ${f(tx)} ${f(ty)})` });
    s += X(x + w / 2, 10, `${f(w)}`, { 'font-size': 7, 'text-anchor': 'middle', class: 'mono', fill: 'currentColor' });
    x += w;
    s += R(x, -12 - wallH, wall, wallH, { fill: HW.plat, stroke: HW.ink, 'stroke-width': 0.6 });
    x += wall;
  });
  s += R(x + 6, -34, 46, 22, { fill: 'none', stroke: RB.purple, 'stroke-width': 0.8, 'stroke-dasharray': '3 2' }) + X(x + 29, -20, 'cable comb', { 'font-size': 7, 'text-anchor': 'middle', class: 'mono', fill: 'currentColor' });
  s += X(0, 22, 'slot widths in mm · 2 mm clearance · dividers 6 mm, slots 60 mm deep', { 'font-size': 7, class: 'mono', fill: 'currentColor' });
  return `<svg viewBox="-6 -275 176 305" role="img" aria-label="Laptop dock, front view" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

// ---------- network ----------
function network() {
  const node = (x, y, w, t, sub, fill, dashed) => R(x, y, w, 34, { fill, stroke: '#111', 'stroke-width': 1, 'stroke-dasharray': dashed ? '5 3' : undefined }) + X(x + 8, y + 15, t, { 'font-size': 12, class: 'mono b', fill: '#111' }) + X(x + 8, y + 28, sub, { 'font-size': 10, class: 'mono', fill: '#333' });
  let s = '';
  s += node(0, 20, 150, 'router', 'other room', '#f7f7f5') + node(410, 20, 150, 'switch', `${uNo('switch')} · 8 × 2.5G`, '#c8c4bf');
  s += L(150, 37, 410, 37, { stroke: RB.red, 'stroke-width': 3, 'stroke-dasharray': '7 4' }) + X(280, 29, 'cable run · later', { 'font-size': 11, 'text-anchor': 'middle', class: 'mono', fill: 'currentColor' });
  s += [8, 15, 22].map((r) => P(`M${f(75 - r * 0.78)},${f(64 + r * 0.62)} a ${r} ${r} 0 0 0 ${f(r * 1.56)},0`, { fill: 'none', stroke: RB.green, 'stroke-width': 1.5 })).join('');
  const leaves = D.PORTS.slice(0, 8).filter((p) => p.port !== 'P4');
  leaves.forEach((p, i) => {
    const y = 90 + i * 40, x = 410;
    s += P(`M${f(485)},54 V${f(y + 17)} H${f(520)}`, { fill: 'none', stroke: RB[p.colour], 'stroke-width': 3 });
    const short = p.to.replace(/ \(.*\)|, .*$/, '');
    s += R(520, y, 40, 34, { fill: RB[p.colour], stroke: '#111' }) + X(540, y + 21, p.port, { 'font-size': 11, 'text-anchor': 'middle', class: 'mono b', fill: p.colour === 'purple' ? '#f7f7f5' : '#111' }) + X(572, y + 21, short, { 'font-size': 12, class: 'mono', fill: 'currentColor' });
  });
  ['internet now: the Studio uses', 'its own Wi-Fi 7 to the router', '(634 Mbps down, measured).', 'The switch is rack-only until', 'the cable run lands.', '', 'tailscale runs on every node;', 'nothing is exposed to the', 'internet'].forEach((t, i) => { s += X(0, 108 + i * 18, t, { 'font-size': 12, class: 'mono', fill: 'currentColor' }); });
  return `<svg viewBox="-4 10 820 370" role="img" aria-label="Network: the Studio reaches the router over its own Wi-Fi; the switch links every node and gets a house cable later" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

// ---------- page ----------
const money = (lo, hi) => (lo === hi ? `$${lo}` : `$${lo}–${hi}`);
const srcTag = (s) => `<span class="tag t-${s}">${s}</span>`;
const uNo = (k) => uRange(D.UNITS.find((u) => u.key === k)).split(' ').pop();
const uRange = (u) => { const a = Math.floor(u.u0) + 1, b = Math.ceil(u.u0 + u.h); return `${RK[u.rack].short} U${a === b ? a : `${a}–${b}`}`; };
const rackHead = (r) => `<li class="split"><span></span><b>${r.short} ${r.nU}U · ${r.phase === 'now' ? 'now' : 'spring, stacked on top'}</b></li>`;
const unitRows = ORDERED.map((u, i) => `${!i || ORDERED[i - 1].rack !== u.rack ? rackHead(RK[u.rack]) : ''}<li><span class="n n-${u.src}">${i + 1}</span><div><b>${esc(u.name)}</b> <span class="u">${uRange(u)}</span> ${srcTag(u.src)}<br><span class="cap">${esc(u.note)}</span></div></li>`).join('');
const depth = [['9U desktop racks (Tecmojo class)', 200, 'bad'], ['Mac Studio + rear cable bends', 245, 'need'], ['T1 Plus and T0 Plus', 260, 'ok']];
const depthRows = depth.map(([l, mm, c]) => `<div class="drow"><span>${esc(l)}</span><span class="dbar"><i class="d-${c}" style="width:${f(mm / 280 * 100)}%"></i></span><b class="nw">${mm} mm</b></div>`).join('');
const bomRows = (rows) => rows.map((b) => `<tr><td data-l="item">${b.url ? `<a href="${esc(b.url)}">${esc(b.item)}</a>` : esc(b.item)}${b.note ? `<span class="cap"> · ${esc(b.note)}</span>` : ''}</td><td data-l="qty" class="num">${b.qty}</td><td data-l="price" class="num nw">${money(b.lo, b.hi)}</td><td data-l="status">${b.status}</td></tr>`).join('');
const printRows = D.PRINTS.map((p) => `<tr><td data-l="part">${p.url ? `<a href="${esc(p.url)}">${esc(p.part)}</a>` : esc(p.part)}${p.phase === 'later' ? ' <span class="tag t-later">later</span>' : ''}<span class="cap"> · ${esc(p.source)}</span></td><td data-l="material">${esc(p.mat)}</td><td data-l="grams" class="num">${p.g}</td><td data-l="hours" class="num">${p.hr}</td><td data-l="bed">${esc(p.bed)}</td></tr>`).join('');
const portRows = D.PORTS.map((p) => `<tr><td data-l="port" class="nw"><span class="sw" style="background:${RB[p.colour]}"></span>${p.port}</td><td data-l="goes to">${esc(p.to)}</td><td data-l="rear run">${esc(p.rear)}</td></tr>`).join('');
const powerRows = D.POWER.map((p) => `<tr><td data-l="device">${esc(p.dev)}</td><td data-l="outlet">${p.outlet}</td><td data-l="peak" class="num">${p.w ? p.w + ' W' : '·'}</td><td data-l="note">${esc(p.note)}</td></tr>`).join('');
const steps = D.STEPS.map((s) => `<li>${esc(s)}</li>`).join('');

const html = `<title>Clarissa Build</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Anton&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
<style>
/* VOICE work: a build sheet for one homelab, in Clarissa's own Quadra Darling look
   IDEA a System 7 window stack pinned above the bench, like the rack's own window panel
   PICTURE the stacked rack front (8U now, 4U later), drawn to the millimetre with the kit's panel art
   COLOUR platinum ground, paper windows, ink; rainbow only as six-part fills (blue = buy, orange = print)
   TYPE Anton display + JetBrains Mono
   LAYOUT laptop: rack drawing left, unit list + figures right; phone: title, rack, list */
:root{color-scheme:light dark;--plat:light-dark(#d6d3ce,#2b2b2b);--shade:light-dark(#c8c4bf,#3a3a3a);--paper:light-dark(#f7f7f5,#1c1c1c);--ink:light-dark(#111111,#f7f7f5);--mute:light-dark(#444444,#b0b0b0);--rule:light-dark(#808080,#6a6a6a);--shadow:light-dark(#111111,#000000)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--plat);color:var(--ink);font:15px/1.5 "JetBrains Mono","DejaVu Sans Mono",Menlo,monospace;overflow-x:clip}
.wrap{max-width:1240px;margin:0 auto;padding-block:28px 56px;padding-left:max(4vw,16px,env(safe-area-inset-left,0px));padding-right:max(4vw,16px,env(safe-area-inset-right,0px))}
.anton{font-family:Anton,"Arial Narrow",Impact,sans-serif}
.mono{font-family:"JetBrains Mono",Menlo,monospace}.b{font-weight:700}
h1{font:400 clamp(36px,6vw,52px)/1.05 Anton,"Arial Narrow",Impact,sans-serif;text-transform:uppercase;letter-spacing:.02em;margin:0}
h2{font:400 24px/1.1 Anton,"Arial Narrow",Impact,sans-serif;text-transform:uppercase;letter-spacing:.02em;margin:0 0 10px}
.lede{max-width:68ch;margin:10px 0 0}
.bandrow{display:grid;grid-template-columns:repeat(6,1fr);height:8px;margin:18px 0 22px;border:1px solid var(--ink)}
.bandrow i:nth-child(1){background:#61bb46}.bandrow i:nth-child(2){background:#fdb827}.bandrow i:nth-child(3){background:#f5821f}.bandrow i:nth-child(4){background:#e03a3e}.bandrow i:nth-child(5){background:#963d97}.bandrow i:nth-child(6){background:#009ddc}
.win{background:var(--paper);border:1px solid var(--ink);box-shadow:3px 3px 0 var(--shadow);margin-bottom:18px}
.bar{display:flex;align-items:center;gap:8px;height:22px;padding:0 8px;border-bottom:1px solid var(--ink);background:repeating-linear-gradient(var(--paper) 0 2px,var(--rule) 2px 3px)}
.bar b{background:var(--paper);padding:0 8px;margin:0 auto;font-size:13px;letter-spacing:.06em;text-transform:uppercase}
.bar i{width:12px;height:12px;border:1px solid var(--ink);background:var(--paper)}
.pane{padding:16px}
.hero{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:18px;align-items:start}
.rackbox{color:var(--ink)}.rackbox svg{display:block;width:100%;height:auto;max-height:860px}
.figs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--ink);border-left:1px solid var(--ink);margin-bottom:16px}
.figs div{border-right:1px solid var(--ink);border-bottom:1px solid var(--ink);padding:10px 12px}
.figs b{display:block;font-size:clamp(24px,3vw,32px);line-height:1.05;white-space:nowrap}
.cap{color:var(--mute);font-size:13px}
ol.units{list-style:none;margin:0;padding:0}
ol.units li{display:grid;grid-template-columns:30px minmax(0,1fr);gap:10px;padding:8px 0;border-top:1px dashed var(--rule)}
.n{display:inline-grid;place-items:center;width:26px;height:26px;border:1px solid #111;border-radius:50%;font-weight:700;font-size:13px;color:#111}
.n-buy{background:#009ddc}.n-print{background:#f5821f}.n-later{background:#9a9a9a}
.u{font-size:13px;color:var(--mute);white-space:nowrap}
.tag{display:inline-block;font-size:13px;font-weight:700;padding:0 6px;border:1px solid #111;color:#111;border-radius:2px;text-transform:uppercase;letter-spacing:.04em}
.t-buy{background:#009ddc}.t-print{background:#f5821f}.t-later{background:#c8c4bf}
.grow{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px}
.drow{display:grid;grid-template-columns:minmax(0,15em) minmax(0,1fr) auto;gap:10px;align-items:center;margin:8px 0;font-size:14px}
.dbar{height:14px;border:1px solid var(--ink);background:var(--plat)}.dbar i{display:block;height:100%}
.d-bad{background:#e03a3e}.d-need{background:#fdb827}.d-ok{background:#61bb46}
li.split{border-top:1px solid var(--ink)!important;padding-top:10px!important}
.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px}
.draw{overflow-x:auto;color:var(--ink)}.draw svg{display:block;width:100%;height:auto;min-width:520px}
.draw.sm svg{min-width:0;max-height:520px}
table{width:100%;border-collapse:collapse;font-size:14px}
th{text-align:left;font-size:13px;border-bottom:1px solid var(--ink);padding:6px 8px}
td{border-bottom:1px dashed var(--rule);padding:7px 8px;vertical-align:top}
td.num,th.num{text-align:right;font-variant-numeric:tabular-nums}.nw{white-space:nowrap}
tfoot td{border-bottom:0;font-weight:700;border-top:1px solid var(--ink)}
a{color:var(--ink);text-decoration-color:#009ddc;text-decoration-thickness:2px;text-underline-offset:2px}
.sw{display:inline-block;width:12px;height:12px;border:1px solid #111;margin-right:6px;vertical-align:-1px}
.scroll{overflow-x:auto}
ol.steps{margin:0;padding-left:22px}ol.steps li{margin:6px 0}
.legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px;margin-top:8px}
@media(max-width:900px){.hero{grid-template-columns:minmax(0,1fr)}.grow{grid-template-columns:minmax(0,1fr)}.rackbox svg{max-height:640px;margin:0 auto}.two{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){.drow{grid-template-columns:minmax(0,1fr) auto}.dbar{grid-column:1/-1;grid-row:2}table{font-size:13px}th,td{padding:6px 4px}.stack thead{display:none}.stack tr{display:grid;padding-block:8px;border-bottom:1px dashed var(--rule)}.stack td{display:flex;justify-content:space-between;gap:12px;border:0;padding:2px 0;text-align:right}.stack td::before{content:attr(data-l);color:var(--mute);text-align:left}.stack tfoot td::before{content:""}}
</style>
<div class="wrap">
<h1>Clarissa build</h1>
<p class="lede">Every always-on node in an 8U rack on the right end of the L-desk, right above the UPS, with a 4U rack stacked on top when the NAS arrives. The laptops stand in a printed dock in the window corner. About ${money(T.nowLo, T.nowHi)} to buy now, plus ${G.g} g of library prints.</p>
<div class="bandrow"><i></i><i></i><i></i><i></i><i></i><i></i></div>

<div class="hero">
  <div class="win"><div class="bar"><i></i><b>Front · T1 Plus 8U + T0 Plus 4U</b></div><div class="pane rackbox">${rackFront()}</div></div>
  <div>
    <div class="figs">
      <div><b>${money(T.nowLo, T.nowHi)}</b><span class="cap">to buy now</span></div>
      <div><b>${G.g} g</b><span class="cap">to print now · about ${Math.round(G.hr)} h</span></div>
      <div><b>${money(T.laterLo, T.laterHi)}</b><span class="cap">later: NAS, Jetson, fast storage</span></div>
      <div><b>${peakW} W</b><span class="cap">peak on battery, of 880 W</span></div>
    </div>
    <div class="win"><div class="bar"><i></i><b>Rack units, top down</b></div><div class="pane"><ol class="units">${unitRows}</ol>
    <div class="legend"><span>${srcTag('buy')} bought</span><span>${srcTag('print')} library print</span><span>${srcTag('later')} slot kept for later</span></div></div></div>
  </div>
</div>

<div class="win"><div class="bar"><i></i><b>Why 8U + 4U, not 9U</b></div><div class="pane grow">
  <div><h2>Depth decides it</h2>${depthRows}<p class="cap">The 9U desktop racks on sale are about 200 mm deep. The Studio alone is 197 mm, before its power and Ethernet plugs bend out the back. The only deeper 9U racks found are wall cabinets. Even a deep 9U would be full on day one: this layout needs 12U.</p></div>
  <div><h2>Grow upward</h2><ol class="steps"><li><b>Now:</b> T1 Plus 8U, ${BASE.hf + HANDLE} mm tall with its handle, one spare 1U.</li><li><b>Spring:</b> a T0 Plus 4U seats on top for the NAS and the window panel, about ${TOTAL_H} mm overall (the T0 Plus height is an estimate). DeskPi recommends this pairing over stacking two big racks.</li><li><b>Side by side:</b> ruled out here. The monitor is 2.3 in to the left, and the black return to the right sits 21 mm higher, so a second rack would straddle a step and eat the bench.</li></ol></div>
</div></div>

<div class="win"><div class="bar"><i></i><b>Desk plan</b></div><div class="pane"><div class="draw">${deskPlan()}</div>
<p class="cap">The rack sits on the right end of the long leg, 40 mm off the wall, directly above the UPS on the CPU shelf. Every power cord is under 1 m, and they drop behind the desk edge with no drilling. The window corner was dead space; it now holds the laptop dock. Three flat cables run to it along printed clips under the desk.</p></div></div>

<div class="two">
  <div class="win"><div class="bar"><i></i><b>Rear wiring</b></div><div class="pane"><div class="draw">${rackRear()}</div>
  <p class="cap">Devices plug into the backs of the patch-panel couplers. At the front, 0.15 m patches in the same colour run jack n to switch port Pn. Data runs down the left rear post and power down the right one, straight to the UPS. Dashed runs arrive with the NAS and the Jetson.</p></div></div>
  <div class="win"><div class="bar"><i></i><b>Laptop dock</b></div><div class="pane"><div class="draw sm">${dock()}</div>
  <p class="cap">Printed in PETG in one piece (150 × 120 mm) that fits a 220 mm bed; measure the Dell before printing. The Intel MacBook Pro lives here closed and headless; the Dell sits closed, with HDMI to the monitor. The Air's slot waits for nights, once it arrives in March. Each bay has a pass-through at the back for USB-C power and Ethernet.</p></div></div>
</div>

<div class="win"><div class="bar"><i></i><b>Network</b></div><div class="pane"><div class="draw">${network()}</div>
<p class="cap">The router is in another room. A cheap Wi-Fi bridge would be slower than the Studio\'s own Wi-Fi 7 link (634 Mbps down, measured 2026-12-08), so there is none: the Studio stays on Wi-Fi for internet and the switch only links the rack. When a cable run or MoCA becomes possible, it plugs into port P4, the Studio moves to Ethernet and nothing else changes.</p></div></div>

<div class="two">
  <div class="win"><div class="bar"><i></i><b>Port map</b></div><div class="pane scroll"><table class="stack"><thead><tr><th>Port</th><th>Goes to</th><th>Rear run</th></tr></thead><tbody>${portRows}</tbody></table></div></div>
  <div class="win"><div class="bar"><i></i><b>Power · CP1350PFCLCD</b></div><div class="pane scroll"><table class="stack"><thead><tr><th>Device</th><th>Outlet</th><th class="num">Peak</th><th>Note</th></tr></thead><tbody>${powerRows}</tbody></table>
  <p class="cap">${peakW} W is the worst case with everything flat out. At a typical 110 W the campaign model gives about 37 minutes, which the 2026-11-29 pull test agreed with. No power strip goes into the UPS.</p></div></div>
</div>

<div class="win"><div class="bar"><i></i><b>Buy now · ${money(T.nowLo, T.nowHi)}</b></div><div class="pane scroll"><table class="stack"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th>Status</th></tr></thead><tbody>${bomRows(now)}</tbody><tfoot><tr><td>Total</td><td></td><td class="num nw">${money(T.nowLo, T.nowHi)}</td><td></td></tr></tfoot></table>
<p class="cap">"Listed" prices are snapshots from retailer pages found ${D.CHECKED}; "Estimate" is a typical price, not checked. Confirm each one before buying. The switch must be no more than 210 mm wide to sit in the printed mount.</p></div></div>

<div class="win"><div class="bar"><i></i><b>Library prints · ${G.g} g now</b></div><div class="pane scroll"><table class="stack"><thead><tr><th>Part</th><th>Material</th><th class="num">g</th><th class="num">h</th><th>Bed</th></tr></thead><tbody>${printRows}</tbody></table>
<p class="cap">A 10-inch panel is 254 mm wide, so it prints in one piece only on a 256 mm bed (Bambu A1/P1S). On smaller beds, print the split version and screw the halves to the rails. Linked designs belong to their makers: check each listing's licence before sharing. Grams and hours are estimates. Load-bearing parts (the frame and the Studio shelf) are bought, not printed.</p></div></div>

<div class="two">
  <div class="win"><div class="bar"><i></i><b>Later · ${money(T.laterLo, T.laterHi)}</b></div><div class="pane scroll"><table class="stack"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th>Status</th></tr></thead><tbody>${bomRows(later)}</tbody></table></div></div>
  <div class="win"><div class="bar"><i></i><b>Assembly order</b></div><div class="pane"><ol class="steps">${steps}</ol></div></div>
</div>
</div>`;

fs.writeFileSync(path.join(__dirname, 'clarissa-build.html'), html);

// ---------- markdown doc ----------
const mdRow = (cells) => `| ${cells.join(' | ')} |`;
const md = `# Clarissa hardware plan

Generated from \`hardware/data.js\` by \`node hardware/build.js\`; edit the data, not this file. Prices checked ${D.CHECKED}.

**Summary:** an 8U DeskPi RackMate T1 Plus on the right end of the L-desk, directly above the CP1350PFCLCD UPS on the CPU shelf, holds every always-on node; a 4U T0 Plus stacks on top when the NAS arrives (about ${TOTAL_H} mm overall, T0 Plus height estimated). A 9U rack was ruled out: desktop 9U racks are about 200 mm deep, too shallow for the 197 mm Studio plus its rear cables. The laptops (Intel MBP headless, Dell, Air later) stand in a printed 3-slot dock in the window corner. Buy now about ${money(T.nowLo, T.nowHi)}; print about ${G.g} g (${Math.round(G.hr)} h) at the library; later about ${money(T.laterLo, T.laterHi)} (NAS + Jetson).

## Rack units (top down)

${mdRow(['Rack · U', 'Unit', 'Source', 'Note'])}
${mdRow(['---', '---', '---', '---'])}
${ORDERED.map((u) => mdRow([uRange(u), u.name, u.src, u.note])).join('\n')}

## Port map

Patch jack n goes to switch port Pn with a 0.15 m patch of the same colour.

${mdRow(['Port', 'Colour', 'Goes to', 'Rear run'])}
${mdRow(['---', '---', '---', '---'])}
${D.PORTS.map((p) => mdRow([p.port, p.colour, p.to, p.rear])).join('\n')}

## Power (UPS outlets)

${mdRow(['Device', 'Outlet', 'Peak W', 'Note'])}
${mdRow(['---', '---', '---:', '---'])}
${D.POWER.map((p) => mdRow([p.dev, p.outlet, p.w || '', p.note])).join('\n')}

Worst case on battery: ${peakW} W of 880 W. No power strip goes into the UPS.

## Buy now (${money(T.nowLo, T.nowHi)})

${mdRow(['Item', 'Qty', 'Price', 'Status', 'Note'])}
${mdRow(['---', '---:', '---:', '---', '---'])}
${now.map((b) => mdRow([b.url ? `[${b.item}](${b.url})` : b.item, b.qty, money(b.lo, b.hi), b.status, b.note])).join('\n')}

## Later (${money(T.laterLo, T.laterHi)})

${mdRow(['Item', 'Qty', 'Price', 'Status', 'Note'])}
${mdRow(['---', '---:', '---:', '---', '---'])}
${later.map((b) => mdRow([b.url ? `[${b.item}](${b.url})` : b.item, b.qty, money(b.lo, b.hi), b.status, b.note])).join('\n')}

## Prints

See [hardware/prints/README.md](../hardware/prints/README.md) for sources and bed notes.

${mdRow(['Part', 'Material', 'g', 'h', 'Bed', 'Phase'])}
${mdRow(['---', '---', '---:', '---:', '---', '---'])}
${D.PRINTS.map((p) => mdRow([p.url ? `[${p.part}](${p.url})` : p.part, p.mat, p.g, p.hr, p.bed, p.phase])).join('\n')}

## Labels

Every cable gets a write-on tab at both ends: the node name at the device end, the jack number at the rack end. Colours follow the port map: green Studio, yellow NAS, orange Jetson, red uplink, purple laptops, blue spare. Velcro only.

## Assembly order

${D.STEPS.map((s, i) => `${i + 1}. ${s}`).join('\n')}
`;
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'hardware-plan.md'), md);

console.log(`ok · ${D.RACKS.map((r) => r.short + ' ' + r.nU + 'U').join(' + ')} · ${TOTAL_H} mm · now ${money(T.nowLo, T.nowHi)} · later ${money(T.laterLo, T.laterHi)} · prints ${G.g} g / ${G.hr} h · peak ${peakW} W`);
