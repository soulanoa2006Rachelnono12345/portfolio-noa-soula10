// Quartier 05 · PASSIONS — sport (piste, fitness, salle), détente (transats, lecture),
// brocante (deux stands de vêtements) et un avion qui tourne au-dessus du parc.
import * as THREE from 'three';
import { ANIM, FLAG, Walk, Path, Route, pick } from './base.js';
import { sidewalkWalkers } from './alternance.js';
import { signTexture, imageTex } from '../life/textures.js';
import { airplane } from '../life/vehicles.js';

const PINK = '#ff4fd8', VIO = '#9b5cff', TURQ = '#3de2d0';
const DEG = Math.PI / 180;

export function build(D) {
  const { B, F } = D;
  const R = D.R;
  const TC = [-34, -31], TRX = 21, TRZ = 11; // pelouse intérieure de la piste
  const BC = [33, 33];                        // brocante
  const LC = [-35, 33];                       // détente

  D.ground((A) => {
    A.circle(0, 0, 78, '#0f2e27');
    // allées
    A.line([[0, -76], [0, 76]], '#3b4662', 5.5);
    A.line([[-76, 0], [76, 0]], '#3b4662', 5.5);
    A.circle(0, 0, 16.5, '#3b4662');
    A.circle(0, 0, 16.5, null, TURQ, 0.3);
    // piste d'athlétisme
    A.ellipse(TC[0], TC[1], TRX + 6, TRZ + 6, '#7a2a63');
    for (let k = 1; k < 4; k++) A.ellipse(TC[0], TC[1], TRX + k * 1.5, TRZ + k * 1.5, null, 'rgba(255,230,250,0.65)', 0.18);
    A.ellipse(TC[0], TC[1], TRX, TRZ, '#1c6b4b');
    A.ellipse(TC[0], TC[1], TRX - 4, TRZ - 4, null, 'rgba(255,255,255,0.4)', 0.2);
    A.line([[TC[0], TC[1] + TRZ], [TC[0], TC[1] + TRZ + 6]], '#ffffff', 0.4);
    // espace fitness
    A.rect(31, -37, 34, 18, '#173f4c');
    A.rect(31, -37, 34, 18, null, 0, TURQ, 0.3);
    // détente
    A.circle(LC[0], LC[1], 25, '#15452f');
    A.circle(-50, 48, 8.5, '#0c3b5c');
    A.circle(-50, 48, 8.5, null, '#5fe9ff', 0.4);
    // brocante
    A.rect(BC[0], BC[1], 40, 30, '#33304a');
    for (let x = BC[0] - 18; x <= BC[0] + 18; x += 4) A.line([[x, BC[1] - 15], [x, BC[1] + 15]], 'rgba(255,255,255,0.05)', 1.8);
  });

  // ── Fontaine centrale (le faisceau du quartier en jaillit)
  B.cyl(0, 0, 0, 8.5, 1.3, '#56607a', { seg: 24 });
  B.cyl(0, 0.9, 0, 7.6, 0.5, '#1fb5c9', { seg: 24, emit: 0.8 });
  B.cyl(0, 0, 0, 1.4, 3.2, '#56607a', { seg: 10 });
  B.cyl(0, 3.2, 0, 3.2, 0.5, '#56607a', { seg: 16 });
  B.cyl(0, 3.5, 0, 2.8, 0.3, '#5fe9ff', { seg: 16, emit: 1.2 });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; D.bench(Math.cos(a) * 12.5, Math.sin(a) * 12.5, -a - Math.PI / 2 + Math.PI, '#d9c6ff'); }
  D.person(Math.cos(0.4) * 12.2, Math.sin(0.4) * 12.2, -0.4 + Math.PI / 2 + Math.PI, ANIM.read, { flags: FLAG.book });
  D.person(Math.cos(3.5) * 12.2, Math.sin(3.5) * 12.2, -3.5 + Math.PI / 2 + Math.PI, ANIM.sit);
  for (const [x, z] of [[9, 17], [-9, 17], [9, -17], [-9, -17], [17, 9], [17, -9], [-17, 9], [-17, -9]]) D.lamp(x, z);

  // ── Piste d'athlétisme : coureurs sur plusieurs couloirs
  const lanes = [];
  for (let k = 0; k < 4; k++) {
    const rx = TRX + 0.75 + k * 1.5, rz = TRZ + 0.75 + k * 1.5;
    const pts = [];
    for (let i = 0; i < 72; i++) { const a = -(i / 72) * Math.PI * 2; pts.push([TC[0] + Math.cos(a) * rx, TC[1] + Math.sin(a) * rz]); }
    lanes.push(new Path(pts, { closed: true }));
  }
  const nRun = D.hi ? 7 : 4;
  for (let i = 0; i < nRun; i++) {
    const lane = lanes[i % 4];
    const v = 7 + R() * 3;
    D.walker(new Route([{ type: 'move', path: lane, v, anim: ANIM.run }], R() * 60), { kind: 'sport' });
  }
  // gradins et portique d'arrivée
  for (let k = 0; k < 3; k++) B.box(TC[0], k * 0.9, TC[1] - TRZ - 9.5 - k * 1.4, 26, 0.9, 1.6, k % 2 ? '#3b3f5a' : '#4b4f6a');
  for (let i = 0; i < (D.hi ? 9 : 5); i++) D.person(TC[0] - 11 + i * 2.7 + R(), TC[1] - TRZ - 9.6 - (i % 3) * 1.4, 0, i % 3 ? ANIM.clap : ANIM.cheer, { y: (i % 3) * 0.9 + 0.9 });
  B.box(TC[0] - 9.6, 0, TC[1] + TRZ + 3, 0.5, 7, 0.5, '#e7ecf7'); B.box(TC[0] + 9.6, 0, TC[1] + TRZ + 3, 0.5, 7, 0.5, '#e7ecf7');
  B.box(TC[0], 6.4, TC[1] + TRZ + 3, 19.6, 1.6, 0.5, VIO, { emit: 0.8 });
  D.plane(signTexture('ARRIVÉE', { w: 512, h: 64, fg: '#ffffff', bg: '#6a35d8', size: 0.7 }), TC[0], 7.2, TC[1] + TRZ + 3.3, 18, 1.4, 0, { transparent: false });
  D.person(TC[0] - 14, TC[1] + TRZ + 7.5, Math.PI, ANIM.wave, { kind: 'sport' });
  D.person(TC[0] + 3, TC[1], 0.4, ANIM.squat, { kind: 'sport' });
  D.person(TC[0] - 5, TC[1] + 2, -0.6, ANIM.jacks, { kind: 'sport' });

  // ── Salle de sport + espace fitness extérieur
  F.box(31, 0, -58, 28, 10, 11, { frame: '#ffb27a', glass: '#1a1030', light: '#ffd9b8', cell: [6, 5], lit: 0.85 });
  B.box(31, 10, -58, 29, 0.8, 12, '#2a2440');
  B.box(31, 8.6, -52.4, 29, 1.2, 0.5, '#ff7a1a', { emit: 1.3 });
  const bf = imageTex('media/img/logo-basicfit.webp');
  D.plane(bf, 31, 5.2, -52.35, 5.4, 5.4, 0, { gain: 1.15, transparent: false });
  B.box(23, 0, -52.6, 4, 6.2, 0.3, '#101018');
  // agrès
  const bar = (x, z, w, h) => { B.box(x - w / 2, 0, z, 0.35, h, 0.35, '#c8d1e4'); B.box(x + w / 2, 0, z, 0.35, h, 0.35, '#c8d1e4'); B.box(x, h - 0.3, z, w + 0.4, 0.3, 0.3, '#e9eef9'); };
  bar(19, -43, 10, 5.7); bar(31, -43, 6, 5.7);
  D.person(16.6, -43, 0, ANIM.pullup, { kind: 'sport', rate: 1.2 });
  D.person(21.4, -43, 0, ANIM.pullup, { kind: 'sport', phase: 2 });
  D.person(31, -43, 0, ANIM.pullup, { kind: 'sport', phase: 4, rate: 0.9 });
  for (const [x, z] of [[39, -42], [43, -42]]) { B.box(x, 0, z, 2, 0.8, 4.6, '#4a5470'); }
  // cours collectif : un coach face au groupe
  D.person(31, -30.5, Math.PI, ANIM.jacks, { kind: 'sport', wear: { shirt: PINK } });
  for (let i = 0; i < (D.hi ? 6 : 4); i++) D.person(23 + (i % 3) * 4.2, -36.2 + Math.floor(i / 3) * 3.6 + 0.0, 0, i % 2 ? ANIM.jacks : ANIM.squat, { kind: 'sport', phase: i * 0.15 });
  D.person(44, -34, -Math.PI / 2, ANIM.press, { kind: 'sport' });
  D.person(44, -30.5, -Math.PI / 2, ANIM.press, { kind: 'sport', phase: 1 });
  // bannière HYROX
  B.box(51, 0, -24, 0.4, 7, 0.4, '#c8d1e4'); B.box(51, 0, -14, 0.4, 7, 0.4, '#c8d1e4');
  B.box(51, 3, -19, 0.35, 4, 10, '#0b0b0f');
  B.box(51, 6.9, -19, 0.5, 0.35, 10.4, '#ffd500', { emit: 1.6 });
  const hy = imageTex('media/img/logo-hyrox.webp');
  D.plane(hy, 50.78, 5, -19, 3.6, 3.6, -Math.PI / 2, { gain: 1.2 });
  D.plane(hy, 51.22, 5, -19, 3.6, 3.6, Math.PI / 2, { gain: 1.2 });
  // sportifs qui sortent de la salle, s'entraînent, puis y retournent
  for (let i = 0; i < (D.hi ? 3 : 2); i++) {
    const w = new Walk([23, -53.5 - 2, 0], 3.1);
    w.to([[23, -51], [24 + i * 3, -47.5], [36 + i * 2, -45.5]], { smooth: 0.6 }).wait(9 + i * 3, i % 2 ? ANIM.squat : ANIM.jacks, Math.PI);
    w.to([[46 - i, -40], [47, -28], [36, -26.5 + i]], { smooth: 0.6, run: true }).wait(7, ANIM.idle, -0.6);
    w.to([[28, -48], [23, -51], [23, -55.5]], { smooth: 0.6 }).hide(10 + i * 4);
    D.walker(w.route(i * 19), { kind: 'sport' });
  }

  // ── Détente : transats, parasols, lecteurs, pique-nique
  const transat = (x, z, rot, col) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    const P = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    let p = P(0, 0.9); B.box(p[0], 0.35, p[1], 2.3, 0.3, 3.4, col, { rot });
    p = P(0, 3.2); B.box(p[0], 0.25, p[1], 2.3, 0.3, 1.6, col, { rot });
    p = P(0, -1.64); B.box(p[0], -0.2, p[1], 2.3, 3.3, 0.3, col, { rot, rx: -1.0 });
    for (const dz of [-1.6, 3.6]) for (const dx of [-1, 1]) { p = P(dx, dz); B.box(p[0], 0, p[1], 0.2, 0.4, 0.2, '#c8d1e4', { rot }); }
  };
  const parasol = (x, z, col) => {
    B.cyl(x, 0, z, 0.15, 6.2, '#e9eef9', { seg: 5 });
    B.geo(PARASOL, x, 5.4, z, col, { sx: 4.2, sy: 1.4, sz: 4.2, emit: 0.15 });
  };
  const loungers = [[-50, 22], [-44.5, 22], [-39, 22], [-33.5, 22], [-50, 34], [-44.5, 34]];
  loungers.forEach(([x, z], i) => {
    transat(x, z, Math.PI * 0.08, i % 2 ? '#f4f6fb' : '#ffc2ea');
    if (i % 2 === 0) parasol(x + 2.75, z - 2.2, i % 4 ? TURQ : PINK);
    if (i !== 3) D.person(x, z, Math.PI * 0.08, ANIM.lounge, { flags: i % 3 === 0 ? FLAG.book : 0, rate: 0.6 });
  });
  // bancs de lecture le long de l'allée
  for (const [x, z, r] of [[-24, 46, Math.PI], [-14, 50, Math.PI], [-24, 18, 0]]) D.bench(x, z, r, '#ffd7f3');
  D.person(-24, 45.8 + 0.1, Math.PI, ANIM.read, { flags: FLAG.book });
  D.person(-15.2, 49.8, Math.PI, ANIM.read, { flags: FLAG.book, wear: { shirt: TURQ } });
  D.person(-12.8, 49.8, Math.PI, ANIM.talk, { rate: 0.7 });
  D.person(-24.6, 18.2, 0, ANIM.sit);
  // pique-nique
  B.box(-30, 0, 44, 7, 0.06, 5, '#ff7ad9');
  D.person(-32, 43, 1.3, ANIM.sit, { y: -0.86 });
  D.person(-28, 45.5, -2.2, ANIM.sit, { y: -0.86 });
  D.person(-29, 42, -0.4, ANIM.talk, { y: 0 });
  // arbres et bassin
  for (const [x, z, s, k] of [[-58, 12, 1.1, 'round'], [-62, 30, 1, 'round'], [-38, 54, 0.9, 'round'], [-56, 58, 0.8, 'pine'], [-20, 30, 0.8, 'round'], [-66, 44, 0.9, 'pine'], [-10, 62, 0.8, 'round'], [-44, 8, 0.9, 'round']]) D.tree(x, z, s, k, k === 'pine' ? '#1f5c4a' : '#2a7a5a');
  B.cyl(-50, 0, 48, 8.6, 0.5, '#4a5468', { seg: 24 });
  B.cyl(-50, 0.3, 48, 8, 0.3, '#1f6fa8', { seg: 24, emit: 0.45 });

  // ── Brocante : deux stands de vêtements, portants, chineurs
  const stand = (x, z, rot, col, col2) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    const P = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    for (const [dx, dz] of [[-5.5, -3.8], [5.5, -3.8], [-5.5, 3.8], [5.5, 3.8]]) { const p = P(dx, dz); B.box(p[0], 0, p[1], 0.3, 6.6, 0.3, '#e9eef9', { rot }); }
    B.geo(ROOF4, x, 7.8, z, col, { rot, sx: 11.4, sy: 2.4, sz: 7.9, emit: 0.25 });
    for (const dz of [-3.9, 3.9]) { const p = P(0, dz); B.box(p[0], 5.7, p[1], 11.4, 0.9, 0.15, col2, { rot, emit: 0.6 }); }
    let p = P(0, 2.2); B.box(p[0], 2.3, p[1], 9, 0.3, 2.2, '#e9eef9', { rot });
    for (const dx of [-4, 4]) { p = P(dx, 2.2); B.box(p[0], 0, p[1], 0.25, 2.3, 1.8, '#c8d1e4', { rot }); }
    for (let k = 0; k < 7; k++) { p = P(-3.6 + k * 1.2, 2.2); B.box(p[0], 2.6, p[1], 0.9, 0.25 + (k % 3) * 0.15, 1.2, pick(R, CLOTHES), { rot }); }
    // vendeur derrière l'étal
    p = P(0, -0.2); D.person(p[0], p[1], rot, ANIM.talk);
  };
  const rack = (x, z, rot) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    const P = (dx) => [x + dx * c, z - dx * s];
    for (const dx of [-2.8, 2.8]) { const p = P(dx); B.box(p[0], 0, p[1], 0.2, 4.6, 0.9, '#c8d1e4', { rot }); }
    B.box(x, 4.5, z, 5.8, 0.15, 0.15, '#e9eef9', { rot });
    for (let k = 0; k < 8; k++) { const p = P(-2.3 + k * 0.66); B.box(p[0], 2.0 + R() * 0.5, p[1], 0.22, 2.3 - R() * 0.4, 1.7, pick(R, CLOTHES), { rot, emit: 0.05 }); }
  };
  stand(BC[0] - 9, BC[1] - 8, 0, PINK, '#ffd1f2');
  stand(BC[0] + 10, BC[1] + 5, 0, TURQ, '#c8fff7');
  rack(BC[0] - 13, BC[1] + 4, 0); rack(BC[0] - 3, BC[1] + 6, 0.25); rack(BC[0] + 8, BC[1] - 7, 0); rack(BC[0] + 14, BC[1] + 16, Math.PI / 2 - 0.2);
  // banderole d'entrée
  B.box(BC[0] - 21, 0, BC[1] - 14, 0.4, 8, 0.4, '#e9eef9'); B.box(BC[0] - 21, 0, BC[1] + 2, 0.4, 8, 0.4, '#e9eef9');
  B.box(BC[0] - 21, 6.2, BC[1] - 6, 0.3, 2, 16.4, '#6a35d8', { emit: 0.5 });
  const brocTex = signTexture('BROCANTE · VIDE-GRENIER', { w: 1024, h: 128, fg: '#ffffff', bg: '#6a35d8', size: 0.5, spacing: 4 });
  D.plane(brocTex, BC[0] - 21.2, 7.2, BC[1] - 6, 16, 2, -Math.PI / 2, { transparent: false });
  D.plane(brocTex, BC[0] - 20.8, 7.2, BC[1] - 6, 16, 2, Math.PI / 2, { transparent: false });
  // chineurs : ils suivent les allées du marché et s'arrêtent devant les étals et les portants
  const circuit = [
    [10, 31], [24, 31, 'stop', Math.PI, 24, 30.4], [41, 31, 'stop', Math.PI, 41, 28.8], [51, 31], [51, 45],
    [43, 45, 'stop', Math.PI, 43, 43.8], [44.6, 47.4, 'stop', Math.PI / 2, 45.2, 49], [35, 45], [30, 44, 'stop', Math.PI, 30, 42.4],
    [24, 44], [20, 44, 'stop', Math.PI, 20, 40.2], [10, 44],
  ];
  const nB = D.hi ? 7 : 4;
  for (let i = 0; i < nB; i++) {
    const w = new Walk([10, 31, Math.PI / 2], 2.7);
    for (const c of circuit.slice(1)) {
      w.to([[c[0], c[1]]]);
      if (c[2] === 'stop' && R() < 0.65) { w.to([[c[4] + (R() - 0.5) * 1.2, c[5]]]); w.wait(4 + R() * 6, R() < 0.7 ? ANIM.browse : ANIM.talk, c[3]); w.to([[c[0], c[1]]]); }
    }
    w.to([[10, 31]]);
    D.walker(w.route(R() * 80), { kind: 'casual' });
  }
  D.person(17.6, 40.4, Math.PI, ANIM.browse);
  D.person(22.6, 40.6, Math.PI - 0.4, ANIM.point);

  // ── Promeneurs entre les zones + joggeurs sur le boulevard
  const arc = (a0, a1, r = 15) => { const out = []; const n = 10; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * (k / n); out.push([Math.cos(a) * r, Math.sin(a) * r]); } return out; };
  const spokeNS = [[1.6, 70], [1.6, 15], ...arc(Math.PI / 2 - 0.1, -Math.PI / 2 + 0.1), [1.6, -70], [-1.6, -70], [-1.6, -15], ...arc(-Math.PI / 2 - 0.1, -Math.PI * 1.5 + 0.1), [-1.6, 70]];
  const spokeEW = [[70, -1.6], [15, -1.6], ...arc(-0.1, -Math.PI + 0.1), [-70, -1.6], [-70, 1.6], [-15, 1.6], ...arc(Math.PI + 0.1, 0.1), [70, 1.6]];
  [spokeNS, spokeEW].forEach((pts, i) => {
    for (let k = 0; k < (D.hi ? 3 : 2); k++) {
      const w = new Walk([pts[0][0], pts[0][1], 0], 2.8 + R() * 0.5);
      w.to([...pts.slice(1), pts[0]]);
      D.walker(w.route(k * 45 + i * 17), { kind: R() < 0.3 ? 'sport' : 'casual' });
    }
  });
  sidewalkWalkers(D, D.hi ? 3 : 2, 79.2);
  for (let i = 0; i < 2; i++) {
    const pts = []; const dir = i ? 1 : -1;
    for (let k = 0; k <= 96; k++) { const a = dir * (k / 96) * Math.PI * 2 + i; pts.push([Math.cos(a) * 81.7, Math.sin(a) * 81.7]); }
    D.walker(new Route([{ type: 'move', path: new Path(pts), v: 7.5, anim: ANIM.run }], i * 30), { kind: 'sport' });
  }

  // ── Avion de ligne en boucle au-dessus du quartier (le voyage)
  const plane = airplane({ body: '#f4f6fb', stripe: VIO, tail: TURQ });
  plane.rotation.order = 'YXZ';
  D.group.add(plane);
  const planeSpot = D.spot(0, -6, 0, 40, 14, 40, { label: 'Voyage · un vol vers la Thaïlande', key: 'feature|voyage' });
  const A = 72, Bz = 50, H = 54, w = 0.07;
  plane.scale.setScalar(1.25);
  D.updaters.push((t) => {
    const a = t * w;
    const x = Math.cos(a) * A, z = Math.sin(a) * Bz;
    const dx = -Math.sin(a) * A, dz = Math.cos(a) * Bz;
    plane.position.set(x, H + Math.sin(t * 0.4) * 3, z);
    plane.rotation.set(-0.02, Math.atan2(dx, dz), -0.32);
    planeSpot.position.set(x, H, z);
  });

  // ── Points d'accès
  D.spot(TC[0], 0, TC[1], 56, 8, 36, { label: 'Course à pied · semi-marathon', key: 'feature|course' });
  D.spot(31, 0, -50, 34, 12, 26, { label: 'Musculation · Basic-Fit', key: 'feature|course' });
  D.spot(51, 0, -19, 3, 8, 12, { label: 'HYROX de Bordeaux 2026', key: 'feature|hyrox' });
  D.spot(LC[0], 0, LC[1], 44, 7, 40, { label: 'Lecture · mes livres', key: 'books|' });
  D.spot(BC[0], 0, BC[1], 40, 8, 30, { label: 'Brocantes et vide-greniers', key: 'feature|brocante' });

  return { top: 22, focusY: 6, viewDist: 170, viewAngle: 62 * DEG, beacon: [0, 0, 3.8] };
}

const CLOTHES = ['#ff4fd8', '#3de2d0', '#9b5cff', '#f4f6fb', '#ffd166', '#3fa9ff', '#e8443a', '#2b2f3a', '#7be08a', '#c9b48a', '#ff9f43'];
const PARASOL = new THREE.ConeGeometry(1, 1, 8);
const ROOF4 = new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4);
