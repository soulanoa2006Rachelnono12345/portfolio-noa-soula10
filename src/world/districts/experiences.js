// Quartier 04 · EXPÉRIENCES PROFESSIONNELLES — quartier d'affaires : banque imposante,
// tours de bureaux, mairie, piscine ; hommes et femmes d'affaires, voitures de luxe.
import * as THREE from 'three';
import { ANIM, FLAG, Walk, Path, Route, ringPt, pick } from './base.js';
import { signTexture, imageTex, canvas, FONT } from '../life/textures.js';

const GOLD = '#d4af5a', GOLD2 = '#b08a3a', BLACK = '#121216', STEEL = '#8a909e';
const DEG = Math.PI / 180;

export function build(D, ctx) {
  const { B, F } = D;
  const R = D.R;

  D.ground((A) => {
    A.circle(0, 0, 78, '#15161c');
    A.rect(0, 12, 70, 52, '#22232b');
    for (let x = -34; x <= 34; x += 6) A.line([[x, -14], [x, 38]], 'rgba(212,175,90,0.12)', 0.25);
    for (let z = -14; z <= 38; z += 6) A.line([[-35, z], [35, z]], 'rgba(212,175,90,0.12)', 0.25);
    A.rect(0, 50, 9, 56, '#2c2d36');
    // allée de dépose (en U)
    A.line([[-46.1, 73.8], [-34, 56], [-24, 28], [-14, 4], [-6, -4.5], [6, -4.5], [14, 4], [24, 28], [34, 56], [46.1, 73.8]], '#0d0e12', 7.5);
    A.line([[-46.1, 73.8], [-34, 56], [-24, 28], [-14, 4], [-6, -4.5], [6, -4.5], [14, 4], [24, 28], [34, 56], [46.1, 73.8]], 'rgba(212,175,90,0.5)', 0.25, [2, 2]);
    A.circle(0, 20, 8, '#2c2d36'); A.circle(0, 20, 8, null, GOLD, 0.3);
    A.rect(-50, 22, 20, 26, '#2a2b33');
    A.rect(48, 22, 18, 34, '#1d2a33');
    A.rect(48, 31, 13, 10, '#0f5d7a');
    A.rect(-28.5, -9, 18, 8, '#0d0e12');
    for (const x of [-34, -28.5, -23]) A.line([[x - 2.75, -13], [x - 2.75, -5]], 'rgba(212,175,90,0.6)', 0.2);
  }, { edge: GOLD });

  // ── La banque : socle de granit noir, colonnade dorée, fronton, coupole
  B.box(0, 0, -30, 50, 2, 34, '#1a1a20');
  B.box(0, 2, -32, 44, 18, 24, '#26262e');
  for (const y of [8, 14]) B.box(0, y, -32, 44.3, 0.4, 24.3, GOLD, { emit: 0.7 });
  F.box(0, 2, -18.6, 40, 16, 3, { frame: GOLD, glass: '#0a0a0e', light: '#ffd38a', cell: [5, 8], lit: 0.85 });
  for (let i = 0; i < 8; i++) {
    const x = -19.25 + i * 5.5;
    B.cyl(x, 2, -15, 0.95, 18, '#c9a24a', { seg: 12, emit: 0.12 });
    B.box(x, 2, -15, 2.4, 0.8, 2.4, GOLD2); B.box(x, 19.2, -15, 2.4, 0.8, 2.4, GOLD2);
  }
  B.box(0, 20, -16, 47, 2.6, 5.2, '#16161b');
  B.box(0, 22.4, -13.45, 47, 0.25, 0.2, GOLD, { emit: 1.2 }); B.box(0, 20.1, -13.45, 47, 0.25, 0.2, GOLD, { emit: 1.2 });
  const ped = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-23.5, 0), new THREE.Vector2(23.5, 0), new THREE.Vector2(0, 7)]), { depth: 5, bevelEnabled: false }).translate(0, 0, -2.5);
  B.geo(ped, 0, 22.6, -16, GOLD2, { emit: 0.15 });
  B.geo(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-19, 0.8), new THREE.Vector2(19, 0.8), new THREE.Vector2(0, 5.6)]), { depth: 0.4, bevelEnabled: false }), 0, 22.6, -13.4, BLACK);
  B.geo(new THREE.SphereGeometry(11, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0, 20, -34, '#1c1c24');
  B.cyl(0, 20, -34, 11.3, 0.6, GOLD, { seg: 20, emit: 0.9 });
  B.cyl(0, 30.6, -34, 0.6, 4, GOLD, { seg: 8, emit: 1.2 });
  for (let k = 0; k < 4; k++) B.box(0, 2 - k * 0.5, -12 + k * 1.3, 42 - k * 1.5, 0.5, 2.6 + 1.3, '#2e2e36');
  B.box(0, 2, -17.15, 6, 8, 0.3, '#3a2a10', { emit: 0.15 });
  const banque = signTexture('BANQUE', { w: 1024, h: 128, fg: '#f6d98a', glow: '#ffcc55', size: 0.72, spacing: 40 });
  D.plane(banque, 0, 21.3, -13.35, 30, 2.4, 0, { gain: 1.15 });
  // plaque de l'agence où j'ai fait mon stage
  B.box(17, 0, -6.5, 7.6, 4.6, 0.6, '#f2f2f4');
  B.box(17, 0, -6.5, 8, 0.5, 0.8, GOLD, { emit: 0.6 });
  D.plane(imageTex('media/img/logo-bpsud.webp'), 17, 2.7, -6.15, 6.8, 2.9, 0, { gain: 1.0, transparent: false });

  // ── Tours de bureaux en verre noir, filets dorés
  const towerGlass = { frame: '#9c7a34', glass: '#07070b', light: '#ffd88a', cell: [6, 7], lit: 0.4 };
  const tower = (x, z, w, d, h, crown) => {
    F.box(x, 0, z, w, h, d, towerGlass);
    B.box(x, h, z, w + 0.6, 1.2, d + 0.6, GOLD2, { emit: 0.5 });
    if (crown === 'spire') { B.box(x, h + 1.2, z, w * 0.6, 8, d * 0.6, BLACK); B.cyl(x, h + 9.2, z, 0.5, 22, GOLD, { seg: 6, emit: 1.4 }); B.box(x, h + 30, z, 1, 1, 1, '#ff2a3a', { emit: 4, blink: 3 }); }
    if (crown === 'step') { F.box(x, h + 1.2, z, w * 0.7, 14, d * 0.7, towerGlass); B.box(x, h + 15.2, z, w * 0.7 + 0.4, 0.8, d * 0.7 + 0.4, GOLD, { emit: 0.8 }); }
    B.box(x, 0, z + d / 2 + 0.02, 6, 6.5, 0.3, '#3a2a10', { emit: 0.2 });
    B.box(x, 6.5, z + d / 2 + 1.6, 9, 0.4, 3.4, GOLD2);
  };
  tower(-46, -26, 20, 20, 104, 'step');
  tower(44, -34, 18, 18, 128, 'spire');
  tower(-22, -60, 16, 13, 80, 'step');
  tower(24, -60, 14, 13, 68, null);
  // bandeau d'information défilant + graphique géant
  const tick = D.screen((g, t, w, h) => {
    g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
    g.font = FONT(700, 40); g.textBaseline = 'middle';
    const items = ['MARCHÉS ▲ 0,8 %', 'DEVISES ▼ 0,3 %', 'TAUX ▲ 0,1 %', 'ÉPARGNE ▲ 1,2 %', 'CRÉDIT ▼ 0,2 %'];
    const line = items.join('   ·   ') + '   ·   ';
    const lw = g.measureText(line).width;
    const off = (t * 120) % lw;
    for (let k = -1; k < 3; k++) {
      let x = k * lw - off;
      for (const it of items) { g.fillStyle = it.includes('▲') ? '#ffd46a' : '#ff6b6b'; g.fillText(it, x, h / 2); x += g.measureText(it + '   ·   ').width; }
    }
  }, 1024, 64, 44, 46, -24.75, 17.6, 1.6, 0, { fps: 12 });
  D.screen((g, t, w, h) => {
    g.fillStyle = '#07070a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(212,175,90,0.25)'; g.lineWidth = 2;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, (i * h) / 6); g.lineTo(w, (i * h) / 6); g.stroke(); }
    g.strokeStyle = '#f2c14e'; g.lineWidth = 7; g.beginPath();
    for (let i = 0; i <= 60; i++) { const x = (i / 60) * w; const y = h * (0.75 - 0.45 * (i / 60) - 0.08 * Math.sin(i * 0.7 + t * 1.5) - 0.05 * Math.sin(i * 1.9 + t)); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    for (let i = 0; i < 12; i++) { const bh = h * (0.12 + 0.1 * (0.5 + 0.5 * Math.sin(i + t * 0.8))); g.fillStyle = 'rgba(242,193,78,0.35)'; g.fillRect(i * (w / 12) + 6, h - bh, w / 12 - 12, bh); }
    g.fillStyle = '#ffffff'; g.font = FONT(800, 34); g.fillText('ÉCONOMIE · FINANCE', 24, 48);
  }, 512, 512, -46, 70, -15.9, 16, 16, 0, { fps: 6 });

  // ── Mairie (Office du commerce et des entreprises)
  B.box(-50, 0, 22, 16, 1.4, 24, '#4a4c56');
  B.box(-51, 1.4, 22, 13, 13, 22, '#7d808c');
  B.box(-51, 14.4, 22, 13.6, 1, 22.6, '#9a9dab');
  for (let i = 0; i < 5; i++) B.cyl(-43.6, 1.4, 14 + i * 4, 0.6, 12, '#c8cbd6', { seg: 8 });
  B.box(-44, 13.4, 22, 2, 1.6, 19, '#c8cbd6');
  B.box(-51, 15.4, 22, 5, 5, 5, '#9a9dab'); B.cyl(-51, 20.4, 22, 2.2, 3, '#2a2b33', { seg: 10, rTop: 0.3 });
  B.box(-44.4, 1.4, 22, 0.3, 6, 4, '#2a2010', { emit: 0.15 });
  const mairie = signTexture('MAIRIE', { w: 512, h: 96, fg: '#ffffff', bg: '#2a2b33', size: 0.62, spacing: 12 });
  D.plane(mairie, -42.9, 13.4 + 0.8, 22, 9, 1.7, Math.PI / 2, { transparent: false });
  const occ = signTexture('OFFICE DU COMMERCE', { w: 1024, h: 96, fg: '#f6d98a', bg: '#121216', size: 0.5, sub: 'ET DES ENTREPRISES', subColor: '#ffffff' });
  D.plane(occ, -43.0, 9.2, 22, 8, 1.6, Math.PI / 2, { transparent: false });
  B.cyl(-40, 0, 10.5, 0.2, 16, '#e7e9ef', { seg: 5 }); B.cyl(-40, 0, 33.5, 0.2, 16, '#e7e9ef', { seg: 5 });
  ctx.flags.push({ code: 'fr', x: D.L.x - 40, y: 0.3 + 14.3, z: D.L.z + 10.5, w: 5, h: 3.3, rot: Math.PI / 2 + 0.2 });
  ctx.flags.push({ code: 'eu', x: D.L.x - 40, y: 0.3 + 14.3, z: D.L.z + 33.5, w: 5, h: 3.3, rot: Math.PI / 2 - 0.2, ph: 1.7 });

  // ── Piscine (mes étés à Neptunia)
  F.box(48, 0, 13, 14, 8, 16, { frame: GOLD, glass: '#06222c', light: '#9ff2ff', cell: [4.5, 8], lit: 0.8 });
  B.box(48, 8, 13, 14.6, 0.6, 16.6, '#1d1d24');
  B.box(48, 0, 31, 15, 0.5, 12, '#c8cbd6');
  B.box(48, 0.2, 31, 12.4, 0.4, 9.2, '#1bb5d8', { emit: 0.8 });
  for (let k = 0; k < 3; k++) B.box(48, 0.45, 27.8 + k * 3.2, 12, 0.08, 0.15, '#e6fbff', { emit: 1 });
  const pis = signTexture('PISCINE', { w: 512, h: 96, fg: '#9ff2ff', bg: '#121216', size: 0.62, spacing: 10 });
  D.plane(pis, 40.9, 6.2, 13, 8, 1.5, -Math.PI / 2, { transparent: false });
  D.plane(pis, 48, 6.2, 21.05, 8, 1.5, 0, { transparent: false });
  for (const [x, z] of [[40, 26], [40, 30.5], [40, 35]]) { B.box(x, 0.3, z, 2.3, 0.3, 4.4, '#f2f2f4', { rot: Math.PI / 2 }); }
  D.person(40.2, 26, -Math.PI / 2, ANIM.lounge, { y: 0.3, wear: { shirt: '#1bb5d8', pants: '#1b1f2a' } });
  D.person(40.2, 35, -Math.PI / 2, ANIM.lounge, { y: 0.3, flags: FLAG.book });
  D.person(55.5, 26.5, -Math.PI / 2, ANIM.idle, { wear: { shirt: '#ffffff', pants: '#1bb5d8' } });

  // ── Place : sculpture dorée, bancs, arbres en bacs
  B.cyl(0, 0, 20, 3.4, 1.4, BLACK, { seg: 16 });
  B.geo(new THREE.TorusGeometry(4.2, 0.55, 8, 32), 0, 6.4, 20, GOLD, { emit: 0.9, rx: 0 });
  B.geo(new THREE.TorusGeometry(3.2, 0.4, 8, 28), 0, 6.4, 20, '#f6d98a', { emit: 1.1, rot: Math.PI / 2 });
  for (const sx of [-1, 1]) {
    for (const z of [14, 26]) { D.planter(sx * 14, z, 4, 4, '#1f5c4a'); D.tree(sx * 14, z, 0.8, 'round', '#2a6b55'); }
    D.bench(sx * 8.5, 33, Math.PI, '#c9a24a');
    D.lamp(sx * 7, 8, '#ffd99a'); D.lamp(sx * 7, 44, '#ffd99a'); D.lamp(sx * 7, 64, '#ffd99a');
  }
  D.person(-8.5, 32.8, Math.PI, ANIM.read, { kind: 'suit', flags: FLAG.book });
  D.person(9.6, 32.8, Math.PI, ANIM.talk, { kind: 'suit' });
  D.person(7.4, 32.8, Math.PI, ANIM.idle, { kind: 'suit' });

  // ── Voitures de luxe garées
  const lux = ['#0b0b0e', '#c9a24a', '#c0c4cc', '#1a1a20', '#f2f2f4', '#5a0f18'];
  [[-34, -9], [-28.5, -9], [-23, -9]].forEach(([x, z], i) => D.car(i === 1 ? 'suv' : 'sport', x, z, 0, lux[i]));

  // ── Groupes d'affaires qui discutent
  const talkers = (x, z, n, r = 1.7) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + R(); const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; D.person(px, pz, Math.atan2(x - px, z - pz), pick(R, [ANIM.talk, ANIM.talk, ANIM.idle, ANIM.point]), { kind: 'suit', rate: 0.8 + R() * 0.4 }); }
  };
  talkers(-20, 14, 3); talkers(22, 10, 4, 1.9); talkers(-12, 40, 2, 1.2); talkers(30, -12, 3); talkers(-36, 2, 2, 1.2);

  // ── Circulation des piétons : tours ↔ banque ↔ mairie, en petits groupes
  const doors = { t1: [-46, -14.5], t2: [44, -23.5], bank: [0, -13], mairie: [-43.6, 22] };
  const inside = { t1: [-46, -18.5], t2: [44, -27.5], bank: [0, -18.6], mairie: [-47, 22] };
  const loop = [
    [inside.t1, doors.t1, [-40, -8.4], [-6, -8.4], doors.bank, inside.bank, 'hide', doors.bank, [6, -8.4], [36, -8.4], doors.t2, inside.t2, 'hide', doors.t2, [38, -9.5], [28, 4], [18, 46], [-18, 46], [-36, 30], [-38.5, 24], doors.mairie, inside.mairie, 'hide', doors.mairie, [-38, 14], [-42, -6], doors.t1, inside.t1],
  ];
  const nG = D.hi ? 5 : 3;
  for (let gI = 0; gI < nG; gI++) {
    const size = 1 + (gI % 3);
    const v = 2.9 + R() * 0.4, off = gI * 37 + R() * 9;
    for (let m = 0; m < size; m++) {
      const lat = (m - (size - 1) / 2) * 1.5;
      const pts = loop[0];
      const w = new Walk([pts[0][0] + lat, pts[0][1], Math.PI], v);
      let seg = [];
      const flush = () => { if (seg.length) { const P = new Path([w.pos, ...seg]).offset(0); w.to(seg.map((p, k) => (k === seg.length - 1 ? p : [p[0] + lat * 0.7, p[1] + lat * 0.7])), { smooth: 0.6 }); seg = []; } };
      for (const p of pts.slice(1)) { if (p === 'hide') { flush(); w.hide(8 + (gI % 3) * 4); } else seg.push(p); }
      flush();
      D.walker(w.route(off + m * 0.15), { kind: 'suit', flags: FLAG.tie });
    }
  }
  // flux depuis l'avenue vers la banque
  for (let i = 0; i < (D.hi ? 4 : 2); i++) {
    const w = new Walk([2.2, 80, Math.PI], 3 + R() * 0.3);
    w.to([[2.2, 30], [9, 20], [2.2, 10], [2, -8], doors.bank, inside.bank], { smooth: 0.7 }).hide(12);
    w.to([[-2, -13], [-2, -8], [-2.2, 10], [-9, 20], [-2.2, 30], [-2.2, 80]], { smooth: 0.7 }).hide(6);
    D.walker(w.route(i * 31), { kind: i % 2 ? 'suit' : 'casual', flags: i % 2 ? FLAG.tie : 0 });
  }

  // ── Voitures de luxe : dépose devant la banque (un client descend, un autre monte)
  const T = D.traffic({ v: 13 });
  const aA = 122 * DEG, aB = 58 * DEG;
  const lane = [ringPt(aA), [-41, 66], [-34, 56], [-24, 28], [-14, 4], [-8, -4.5], [-6, -4.5]];
  const lane2 = [[6, -4.5], [8, -4.5], [14, 4], [24, 28], [34, 56], [41, 66], ringPt(aB)];
  const iAlt = D.links.findIndex(l => Math.abs(l.ang - 160.75 * DEG) < 0.2), iEtu = D.links.findIndex(l => Math.abs(l.ang + 145.07 * DEG) < 0.2);
  [[iAlt, iEtu, 2, '#0b0b0e'], [iEtu, iAlt, 8, '#c9a24a']].forEach(([from, to, slot, col], i) => {
    const legs = [
      { type: 'move', path: new Path(lane, { smooth: 1.2 }), v: 9 },
      { type: 'move', path: new Path([[-6, -4.5], [0, -4.5]]), v: 9, ease: 'out' },
      { type: 'wait', at: [0, -4.5, Math.PI / 2], dur: 0, flex: true, stop: true },
      { type: 'move', path: new Path([[0, -4.5], [6, -4.5]]), v: 9, ease: 'in' },
      { type: 'move', path: new Path(lane2, { smooth: 1.2 }), v: 9 },
    ];
    const route = T.route({ from: Math.max(0, from), to: Math.max(0, to), slot, detour: { aA, aB, legs, minWait: 18 } });
    if (!route) return;
    D.carRoute(i ? 'sedan' : 'sport', route, col);
    let tStop = 0, dStop = 0;
    for (const l of route.legs) { if (l.stop) { dStop = l.dur; break; } tStop += l.dur; }
    // le passager descend et entre dans la banque
    const w = new Walk([1.2, -7.2, Math.PI], 3);
    w.to([[1.2, -10], doors.bank, inside.bank], { smooth: 0.5 });
    w.hide(Math.max(0.5, route.period - w.period()));
    D.walker(w.route(route.offset - (tStop + 1.2)), { kind: 'suit', flags: FLAG.tie });
    // un autre client sort et monte à bord
    const w2 = new Walk([-1, -18.6, 0], 3);
    w2.to([[-1, -13], [-1, -9.5], [-1.4, -7.2]], { smooth: 0.5 });
    const walkT = w2.period();
    w2.wait(Math.max(1, dStop - 4), ANIM.idle, Math.PI);
    w2.hide(Math.max(0.5, route.period - w2.period()));
    D.walker(w2.route(route.offset - (tStop + 2.5 - walkT)), { kind: 'suit', flags: FLAG.tie });
  });
  D.passingCars(D.hi ? 5 : 3, ['sport', 'sport', 'sedan', 'suv'], lux);

  // ── Points d'accès
  D.spot(0, 0, -28, 50, 34, 36, { label: 'Banque Populaire du Sud · stage', key: 'experience|banque populaire' });
  D.spot(17, 0, -6.5, 8, 5, 2, { label: 'Banque Populaire du Sud · stage', key: 'experience|banque populaire' });
  D.spot(-50, 0, 22, 18, 24, 26, { label: 'Office du commerce · Mairie de Pamiers', key: 'experience|office du commerce' });
  D.spot(48, 0, 21, 16, 9, 36, { label: 'Piscine Neptunia · emplois d’été', key: 'experience|neptunia' });

  return { top: 60, focusY: 14, focusZ: -8, viewDist: 182, viewAngle: 64 * DEG, beacon: [0, -34, 34.6] };
}
