// Quartier 02 · ÉTUDES — université monumentale : façades vitrées, grande entrée,
// cour d'honneur, bibliothèque, amphithéâtre en plein air, navette d'étudiants.
import * as THREE from 'three';
import { ANIM, FLAG, Walk, Path, ringPt, pick } from './base.js';
import { signTexture, imageTex, canvas, tex, FONT } from '../life/textures.js';

const CYAN = '#5fe9ff', WHITE = '#e6f4ff', NIGHT = '#0b1c3d';
const DEG = Math.PI / 180;

export function build(D) {
  const { B, F } = D;
  const R = D.R;
  const AM = [38, 23];   // amphithéâtre (scène)
  const LIB = [-42, 31]; // bibliothèque

  D.ground((A) => {
    A.rect(0, 30, 13, 100, '#43516f');                        // esplanade
    for (let z = -16; z < 78; z += 4) A.line([[-6.5, z], [6.5, z]], 'rgba(255,255,255,0.05)', 0.4);
    A.rect(-21, -1, 26, 28, '#134034'); A.rect(21, -1, 26, 28, '#134034');
    A.rect(-21, -1, 26, 28, null, 0, 'rgba(95,233,255,0.45)', 0.3); A.rect(21, -1, 26, 28, null, 0, 'rgba(95,233,255,0.45)', 0.3);
    A.circle(0, 24, 9, '#43516f');
    A.rect(0, -28, 66, 20, '#2b3854');                         // cour intérieure
    A.circle(LIB[0], LIB[1], 19, '#22304a');
    A.circle(AM[0], AM[1] + 4, 20, '#22304a');
    A.line([[6, 40], [22, 40], [30, 46]], '#43516f', 4);
    A.line([[-6, 40], [-24, 40], [-30, 36]], '#43516f', 4);
    A.line([[6, 66], [26, 70]], '#43516f', 4.5);
    A.rect(31, 72, 14, 3, '#43516f', -26 * DEG);
    A.rect(-50, 62, 30, 18, '#134034', 0.5);
  });

  // ── Bâtiment principal : bloc vitré, ailes en U, atrium d'entrée, portique
  const glass = { frame: '#cfeeff', glass: '#06304a', light: '#a8e6ff', cell: [7, 7.5], lit: 0.72 };
  F.box(0, 0, -48, 64, 30, 24, glass);
  F.box(-40, 0, -38, 16, 22.5, 36, { ...glass, lit: 0.62 });
  F.box(40, 0, -38, 16, 22.5, 36, { ...glass, lit: 0.62 });
  F.box(0, 0, -30, 22, 37.5, 12, { frame: '#ffffff', glass: '#0a4a6a', light: '#e8fbff', cell: [5.5, 7.5], lit: 0.9 });
  // couronnes lumineuses
  B.box(0, 30, -48, 65, 0.6, 25, '#7fe9ff', { emit: 0.6 });
  B.box(0, 37.5, -30, 23, 1.2, 13, '#ffffff', { emit: 0.9 });
  for (const sx of [-1, 1]) B.box(sx * 40, 22.5, -38, 17, 0.6, 37, '#7fe9ff', { emit: 0.5 });
  for (const [x, z] of [[-20, -52], [18, -54], [-6, -56]]) B.box(x, 30, z, 6, 2.4, 4, '#5b6a86');
  // portique et marches
  B.box(0, 12.4, -20.5, 28, 1.4, 8, WHITE);
  B.box(0, 12.2, -16.6, 28, 0.35, 0.4, CYAN, { emit: 2 });
  for (let i = 0; i < 6; i++) B.cyl(-11 + i * 4.4, 0, -17.8, 0.75, 12.4, WHITE, { seg: 10 });
  for (let k = 0; k < 3; k++) B.box(0, k * 0.25, -15.5 + k * 0.9 - 2.7, 30 - k * 2, 0.25, 5.4 - k * 1.8, '#9fb1cc');
  B.box(0, 0, -23.85, 8, 7.2, 0.3, '#0a1a30');
  B.box(0, 7.2, -23.7, 8.6, 0.3, 0.3, '#ffffff', { emit: 1.4 });
  const uni = signTexture('UNIVERSITÉ', { w: 1024, h: 128, fg: '#ffffff', glow: CYAN, size: 0.7, spacing: 18 });
  D.plane(uni, 0, 13.1, -16.45, 24, 3, 0, { gain: 1.2 });
  const iut = imageTex('media/img/logo-iut.webp');
  B.box(0, 24, -23.95, 19.4, 7, 0.4, '#ffffff', { emit: 0.2 });
  D.plane(iut, 0, 27.5, -23.7, 18.4, 5.9, 0, { gain: 1.0, transparent: false });

  // ── Portail du campus sur l'axe de l'avenue
  for (const sx of [-1, 1]) { B.box(sx * 9, 0, 70, 2.2, 13, 2.2, WHITE); B.box(sx * 9, 13, 70, 2.6, 0.4, 2.6, CYAN, { emit: 2 }); }
  B.box(0, 10.5, 70, 20.4, 2.4, 1.4, NIGHT);
  B.box(0, 10.3, 70.75, 20.4, 0.25, 0.1, CYAN, { emit: 2.4 });
  const campus = signTexture('CAMPUS UNIVERSITAIRE', { w: 1536, h: 128, fg: '#ffffff', glow: CYAN, size: 0.56, spacing: 6 });
  D.plane(campus, 0, 11.7, 70.75, 19, 1.8, 0, { gain: 1.2 });
  D.plane(campus, 0, 11.7, 69.25, 19, 1.8, Math.PI, { gain: 1.2 });

  // ── Cour : pelouses, arbres, bancs, fontaine
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 4; k++) D.tree(sx * 9.5, -10 + k * 8, 0.85, 'round', '#1f7a66');
    for (const [x, z] of [[24, -10], [30, 4], [16, 10], [32, -12]]) D.tree(sx * x, z, 0.9, 'round', '#1f7a66');
    for (let k = 0; k < 3; k++) D.bench(sx * 7.6, 30 + k * 10, sx * Math.PI / 2, '#d7ecff');
    D.lamp(sx * 7.5, 26); D.lamp(sx * 7.5, 52); D.lamp(sx * 7.5, 0);
  }
  B.cyl(0, 0, 24, 6.4, 1.2, '#5b6a86', { seg: 22 });
  B.cyl(0, 0.8, 24, 5.6, 0.5, '#2fb8d8', { seg: 22, emit: 0.9 });
  B.cyl(0, 0, 24, 0.9, 4.2, '#d7ecff', { seg: 8 });
  B.geo(new THREE.OctahedronGeometry(1.6, 0), 0, 5.6, 24, CYAN, { emit: 1.6 });

  // ── Bibliothèque : rotonde vitrée
  B.cyl(LIB[0], 0, LIB[1], 13, 15, '#0d3550', { seg: 20 });
  for (const y of [3.5, 7.5, 11.5]) B.cyl(LIB[0], y, LIB[1], 13.15, 1.6, '#9fe8ff', { seg: 20, emit: 0.55 });
  B.cyl(LIB[0], 15, LIB[1], 14, 0.8, WHITE, { seg: 20 });
  B.cyl(LIB[0], 15.8, LIB[1], 8, 2.5, '#0d3550', { seg: 20, rTop: 5 });
  B.cyl(LIB[0], 18.2, LIB[1], 5.2, 0.4, CYAN, { seg: 20, emit: 1.5 });
  B.box(LIB[0] + 6, 0, LIB[1] + 11.6, 7, 6.4, 3.2, WHITE, { rot: -0.5 });
  B.box(LIB[0] + 6.6, 0, LIB[1] + 12.9, 4.4, 5, 0.4, '#0a1a30', { rot: -0.5 });
  const bib = signTexture('BIBLIOTHÈQUE', { w: 512, h: 80, fg: '#ffffff', bg: NIGHT, size: 0.6 });
  D.plane(bib, LIB[0] + 6.9, 7.2, LIB[1] + 13.4, 7.4, 1.15, -0.5, { transparent: false });
  for (const [x, z, r] of [[LIB[0] + 20, LIB[1] - 4, -Math.PI / 2], [LIB[0] - 4, LIB[1] + 20, Math.PI]]) D.bench(x, z, r, '#d7ecff');
  D.person(LIB[0] + 19.8, LIB[1] - 4, -Math.PI / 2, ANIM.read, { flags: FLAG.book });
  D.person(LIB[0] - 4, LIB[1] + 19.8, Math.PI, ANIM.read, { flags: FLAG.book });
  D.person(LIB[0] - 2.8, LIB[1] + 19.8, Math.PI, ANIM.sit);

  // ── Amphithéâtre en plein air : un enseignant fait cours, les étudiants écoutent
  B.box(AM[0], 0, AM[1], 16, 0.6, 6, '#c8d6e8');
  B.box(AM[0], 0, AM[1] - 3.4, 15, 8.4, 0.5, '#0c1e30');
  const board = canvas(1024, 512), bg = board.getContext('2d');
  bg.fillStyle = '#0b2238'; bg.fillRect(0, 0, 1024, 512);
  bg.strokeStyle = '#5fe9ff'; bg.lineWidth = 6; bg.strokeRect(12, 12, 1000, 488);
  bg.fillStyle = '#ffffff'; bg.font = FONT(900, 58); bg.fillText('GESTION · GEA', 50, 95);
  bg.font = FONT(500, 40); bg.fillStyle = '#bfefff';
  ['Marge = CA − coût de revient', 'Seuil de rentabilité', 'Taux de marge = Marge / Coût'].forEach((l, i) => bg.fillText(l, 50, 180 + i * 62));
  bg.strokeStyle = '#ffd166'; bg.lineWidth = 7; bg.beginPath(); bg.moveTo(640, 440); bg.lineTo(980, 200); bg.stroke();
  bg.strokeStyle = '#ff6b8a'; bg.beginPath(); bg.moveTo(640, 330); bg.lineTo(980, 330); bg.stroke();
  bg.fillStyle = '#ffffff'; bg.beginPath(); bg.arc(793, 330, 12, 0, 7); bg.fill();
  D.plane(tex(board), AM[0], 4.7, AM[1] - 3.1, 14, 7, 0, { gain: 1.1, transparent: false });
  D.person(AM[0] + 2, AM[1] + 0.5, 0.15, ANIM.speak, { y: 0.6, kind: 'suit', wear: { shirt: '#2c3345', pants: '#2c3345' } });
  const tiers = [8, 11, 14, 17];
  tiers.forEach((r, k) => {
    const h = 0.6 * (k + 1), n = 9, a0 = 18 * DEG, a1 = 162 * DEG;
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * ((i + 0.5) / n);
      const len = r * ((a1 - a0) / n) * 1.04;
      B.box(AM[0] + Math.cos(a) * r, 0, AM[1] + Math.sin(a) * r, len, h, 2.9, k % 2 ? '#9fb1cc' : '#b9c9df', { rot: -a - Math.PI / 2 });
    }
    // étudiants assis
    const seats = D.hi ? 7 : 4;
    for (let i = 0; i < seats; i++) {
      if (R() < 0.18) continue;
      const a = a0 + (a1 - a0) * ((i + 0.5 + (R() - 0.5) * 0.3) / seats);
      const x = AM[0] + Math.cos(a) * (r + 0.2), z = AM[1] + Math.sin(a) * (r + 0.2);
      D.person(x, z, Math.atan2(AM[0] - x, AM[1] - z), R() < 0.2 ? ANIM.read : ANIM.sit, { y: h - 0.8, flags: R() < 0.3 ? FLAG.book : 0 });
    }
  });

  // ── Étudiants : groupes qui discutent, assis sur les pelouses, qui marchent
  const group = (x, z, n, r = 1.7) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + R();
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      D.person(px, pz, Math.atan2(x - px, z - pz), pick(R, [ANIM.talk, ANIM.talk, ANIM.idle, ANIM.point]), { flags: R() < 0.2 ? FLAG.book : 0, rate: 0.8 + R() * 0.4 });
    }
  };
  group(-20, -8, 4); group(22, 2, 3); group(-26, 8, 3); group(14, -12, 4, 1.9); group(-10, 46, 3); group(18, 56, 3);
  group(0, -12, 3, 1.6);
  for (const [x, z, r] of [[-16, 4, 0.3], [-14, 5.5, -2.6], [26, -6, 1.2], [28, -4, -2]]) D.person(x, z, r, ANIM.sit, { y: -0.86 });
  for (const [x, z, r] of [[-30, -4, 0.8], [30, 10, -2.4]]) D.person(x, z, r, ANIM.read, { y: -0.86, flags: FLAG.book });

  // va-et-vient : bâtiment ↔ bibliothèque ↔ amphithéâtre ↔ esplanade
  const door = (x) => [x, -27];
  const routes = [
    (w) => w.to([[3, -22], [3, -14], [4.5, 36], [-6, 40], [-24, 40], [LIB[0] + 7.6, LIB[1] + 14.5], [LIB[0] + 7, LIB[1] + 12]], { smooth: 0.8 }).hide(16)
      .to([[LIB[0] + 8.4, LIB[1] + 15], [-24, 41.6], [-4.5, 41.6], [-3, -14], [-3, -22], door(-3)], { smooth: 0.8 }).hide(10),
    (w) => w.to([[3, -22], [3, -14], [4.5, 36], [22, 40], [AM[0] - 9, AM[1] + 19]], { smooth: 0.8 }).wait(14, ANIM.talk)
      .to([[24, 41.6], [4.5, 41.6], [-3, -14], [-3, -22], door(-3)], { smooth: 0.8 }).hide(12),
    (w) => w.to([[3, -22], [3, -14], [4.5, 66], [8, 76], [4, 79.5]], { smooth: 0.8 }).hide(8)
      .to([[-4, 76], [-4.5, 60], [-3, -14], [-3, -22], door(-3)], { smooth: 0.8 }).hide(9),
    (w) => w.to([[3, -22], [3, -14], [5, 0], [14, -2]], { smooth: 0.8 }).wait(10, ANIM.talk, -Math.PI / 2)
      .to([[5, 2], [-3, -14], [-3, -22], door(-3)], { smooth: 0.8 }).hide(14),
  ];
  const nWalk = D.hi ? 14 : 8;
  for (let i = 0; i < nWalk; i++) {
    const w = new Walk([3, -27, 0], 2.9 + R() * 0.6);
    routes[i % routes.length](w);
    D.walker(w.route(i * 11.3 + R() * 6), { flags: R() < 0.25 ? FLAG.book : 0 });
  }

  // ── Navette du campus : elle s'arrête au quai, des étudiants descendent et montent
  const T = D.traffic();
  const aA = 82 * DEG, aS = 64 * DEG, aB = 49 * DEG, rBay = 81.6;
  const head = (a) => Math.atan2(Math.sin(a), -Math.cos(a));
  const busLegs = [
    { type: 'move', path: new Path([ringPt(aA), ringPt(aA - 0.05, 86), ringPt(73 * DEG, 82.3), ringPt(69 * DEG, rBay)], { smooth: 1 }), v: 10 },
    { type: 'move', path: new Path(arcPts(69 * DEG, aS, rBay)), v: 10, ease: 'out' },
    { type: 'wait', at: [...ringPt(aS, rBay), head(aS)], dur: 0, flex: true, stop: true },
    { type: 'move', path: new Path(arcPts(aS, 59 * DEG, rBay)), v: 10, ease: 'in' },
    { type: 'move', path: new Path([ringPt(59 * DEG, rBay), ringPt(55 * DEG, 82.6), ringPt(aB + 0.05, 86), ringPt(aB)], { smooth: 1 }), v: 10 },
  ];
  const links = D.links;
  const iAng = links.findIndex(l => Math.abs(l.ang - 138.8 * DEG) < 0.2), iExp = links.findIndex(l => Math.abs(l.ang - 34.9 * DEG) < 0.2);
  const bus = T.route({ from: iAng < 0 ? 0 : iAng, to: iExp < 0 ? 0 : iExp, slot: 0, detour: { aA, aB, legs: busLegs, minWait: 16 } });
  if (bus) {
    D.carRoute('bus', bus, '#16b8d8');
    let tStop = 0, dStop = 0;
    for (const l of bus.legs) { if (l.stop) { dStop = l.dur; break; } tStop += l.dur; }
    const stopPt = ringPt(aS, 77.4);
    // abri de bus
    const [sx, sz] = ringPt(aS + 0.02, 74.6);
    B.box(sx, 0, sz, 9, 0.3, 3.4, '#5b6a86', { rot: head(aS) + Math.PI / 2 });
    B.box(sx, 4.6, sz, 9.6, 0.3, 3.8, WHITE, { rot: head(aS) + Math.PI / 2, emit: 0.2 });
    const [bx, bz] = ringPt(aS + 0.02, 73.2);
    B.box(bx, 0, bz, 9, 4.6, 0.25, '#9fe8ff', { rot: head(aS) + Math.PI / 2, emit: 0.25 });
    // descente : ils vont vers l'université (leur horloge est calée sur celle de la navette)
    const nOff = D.hi ? 5 : 3;
    for (let k = 0; k < nOff; k++) {
      const off = (k - (nOff - 1) / 2) * 1.3;
      const st = [stopPt[0] + off * 0.9, stopPt[1] - off * 0.44];
      const w = new Walk([st[0], st[1], Math.PI], 3 + R() * 0.4);
      w.to([[st[0] - 4, st[1] - 3], [26, 70], [7, 64], [4.5, 40], [3, -14], [3, -22], door(3)], { smooth: 0.8 });
      w.hide(Math.max(0.5, bus.period - w.period()));
      D.walker(w.route(bus.offset - (tStop + 1 + k * 0.9)), { flags: R() < 0.3 ? FLAG.book : 0 });
    }
    // montée : ils sortent de l'université, attendent sous l'abri et montent dans la navette
    const nOn = D.hi ? 4 : 2;
    for (let k = 0; k < nOn; k++) {
      const wait = ringPt(aS + 0.035 - k * 0.018, 75.8 - (k % 2) * 0.6);
      const w = new Walk([-3, -27, 0], 3.1);
      w.to([[-3, -22], [-3, -14], [-4.5, 40], [-4.5, 60], [8, 66], [24, 72], wait], { smooth: 0.8 });
      const walkT = w.period();
      const lead = 10 + k * 4;
      w.wait(lead + dStop - 1.5 - k * 0.6, k % 2 ? ANIM.idle : ANIM.talk, head(aS) + Math.PI / 2);
      w.to([[stopPt[0] + 1, stopPt[1] + 0.2]]);
      w.hide(Math.max(0.5, bus.period - w.period()));
      D.walker(w.route(bus.offset - (tStop - lead - walkT)), {});
    }
  }
  D.passingCars(D.hi ? 4 : 3);

  // ── Points d'accès
  D.spot(0, 0, -42, 98, 38, 42, { label: 'Formation · BUT GEA', key: 'timeline|' });
  D.spot(0, 0, 70, 22, 14, 4, { label: 'Montage : la vie à l’IUT', key: 'video|' });
  D.spot(LIB[0], 0, LIB[1], 28, 19, 28, { label: 'Travaux de groupe marquants', key: 'cards|travaux' });
  D.spot(AM[0], 0, AM[1] + 6, 36, 9, 22, { label: 'Projet tutoré · communication GEA', key: 'text|projet tutoré' });

  return { top: 38, focusY: 10, focusZ: -6, viewDist: 178, viewAngle: 64 * DEG, beacon: [0, -30, 38.7] };
}

function arcPts(a0, a1, r) {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.03));
  const out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); out.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return out;
}
