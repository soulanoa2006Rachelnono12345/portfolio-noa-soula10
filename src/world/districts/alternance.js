// Quartier 01 · ALTERNANCE — concession Ewigo : showroom vitré, voitures exposées,
// clients qui se garent, entrent, regardent les véhicules et repartent.
import * as THREE from 'three';
import { ANIM, FLAG, Walk, Path, Route, ringPt, pick } from './base.js';
import { logoTexture, signTexture, flagsMesh } from '../life/textures.js';

const BLUE = '#1d5bff', WHITE = '#dfe7f5', RED = '#e8243a';
const DEG = Math.PI / 180;

export function build(D, ctx) {
  const { B, F } = D;
  const R = D.R;

  // ── Sol : parvis d'exposition, parking, allée piétonne
  D.ground((A) => {
    A.rect(0, -1, 70, 22, '#273352');                 // parvis
    A.rect(0, 14, 96, 4, '#3a4766');                  // allée piétonne
    A.rect(0, 34, 96, 34, '#161c2b');                 // parking
    for (const z of [22.5, 45.5]) for (let x = -39; x <= 39; x += 6) A.line([[x, z - 5.5], [x, z + 5.5]], 'rgba(230,236,255,0.7)', 0.25);
    A.line([[-36, 34], [40, 34]], 'rgba(255,255,255,0.35)', 0.3, [2, 2]);
    for (let x = -30; x <= 30; x += 12) A.line([[x, 33], [x + 4, 34], [x, 35]], 'rgba(255,255,255,0.5)', 0.3);
    A.line([[-46, 70], [-47, 52], [-46, 40], [-40, 34]], '#161c2b', 7);
    A.line([[45, 36], [45, 54], [47, 66], [51, 70]], '#161c2b', 7);
    A.circle(-17, 1, 7.2, '#e8eefb'); A.circle(-17, 1, 6.4, '#1a3a8a'); A.circle(-17, 1, 6.6, null, '#5fa0ff', 0.25);
    A.rect(17, 1, 26, 9, '#dfe7f5'); A.rect(17, 1, 25, 8, '#203a7a');
    A.rect(0, -1, 8, 22, '#3c4c72');                  // allée d'entrée
    A.rect(-60, -10, 24, 40, '#123628');              // pelouse ouest
    A.rect(54, 2, 20, 14, '#2a2f3d');                 // aire atelier
  }, { pave: '#202a40' });

  // ── Showroom : volume blanc, façade vitrée plein sud, bandeau bleu et liseré rouge
  B.box(0, 0, -27, 56, 15, 22, '#9ea9bf');
  F.box(0, 0, -13, 56, 13.5, 6, { frame: '#bcd2ff', glass: '#0b2a70', light: '#8fb6ff', cell: [7, 6.75], lit: 0.8 });
  B.box(0, 13.5, -14, 59, 1.4, 11, '#c9d3e6');      // casquette
  B.box(0, 15, -27, 57, 0.6, 23, '#7f8aa3');
  B.box(0, 12.2, -9.6, 59, 2.4, 0.9, BLUE, { emit: 0.9 });
  B.box(0, 11.9, -9.45, 59, 0.35, 0.9, RED, { emit: 1.6 });
  B.box(0, 14.9, -8.6, 59, 0.25, 0.4, '#7fb2ff', { emit: 2.2 });
  // entrée principale
  B.box(0, 7.2, -6.6, 10, 0.5, 6.2, '#dfe7f5');
  B.box(-4.6, 0, -4, 0.4, 7.2, 0.4, '#dfe7f5'); B.box(4.6, 0, -4, 0.4, 7.2, 0.4, '#dfe7f5');
  B.box(0, 7.7, -4.2, 9, 0.35, 0.4, '#7fb2ff', { emit: 2 });
  B.box(0, 0, -9.95, 5.2, 6.4, 0.25, '#0e1a33');
  B.box(0, 6.4, -9.85, 5.6, 0.3, 0.3, '#ffffff', { emit: 1.2 });
  // enseigne lumineuse EWIGO sur le toit (silhouette blanche du logo)
  B.box(0, 15.6, -9.2, 32, 7.6, 1.2, '#1240c9', { emit: 0.35 });
  B.box(0, 15.6, -8.55, 32, 0.4, 0.2, RED, { emit: 1.8 });
  const logoW = logoTexture('media/img/logo-ewigo.webp', { white: true });
  D.plane(logoW, 0, 19.6, -8.5, 30, 11.25, 0, { gain: 1.1 });
  // enseigne arrière (visible depuis le nord)
  B.box(0, 15.6, -38.4, 24, 6, 0.8, '#1240c9', { emit: 0.35 });
  D.plane(logoW, 0, 18.6, -38.85, 22, 8.25, Math.PI, { gain: 1.0 });

  // totem routier avec le logo d'origine (orange) — bien visible depuis le boulevard
  B.box(64, 0, 10, 7.4, 18, 1.4, '#0a0d14');
  B.box(64, 18, 10, 7.4, 0.4, 1.6, RED, { emit: 1.5 });
  B.box(64, 0, 10, 7.8, 1.2, 1.8, BLUE, { emit: 0.6 });
  const logoO = logoTexture('media/img/logo-ewigo.webp', { white: false, bg: '#05070d', pad: 0.06 });
  D.plane(logoO, 64, 14.2, 10.75, 7, 2.6, 0, { gain: 1.3, transparent: false });
  D.plane(logoO, 64, 14.2, 9.25, 7, 2.6, Math.PI, { gain: 1.3, transparent: false });
  const occ = signTexture('VÉHICULES', { w: 512, h: 128, fg: '#ffffff', bg: '#1240c9', size: 0.5, sub: "D'OCCASION", subColor: '#ffd2d6' });
  D.plane(occ, 64, 9, 10.75, 6.6, 1.65, 0, { transparent: false });

  // atelier de préparation (est)
  B.box(55, 0, -31, 20, 11, 22, '#aab4c9');
  B.box(55, 11, -31, 20.6, 0.6, 22.6, '#7f8aa3');
  B.box(55, 0, -19.85, 9.5, 7.5, 0.3, '#4a5468');
  for (let y = 0.8; y < 7.4; y += 0.9) B.box(55, y, -19.65, 9.5, 0.12, 0.2, '#6d7894');
  B.box(55, 7.6, -19.7, 10.5, 0.3, 0.3, '#ffffff', { emit: 1.4 });
  const at = signTexture('ATELIER', { w: 512, h: 96, fg: '#ffffff', bg: '#1240c9', size: 0.6 });
  D.plane(at, 55, 9.3, -19.6, 10, 1.9, 0, { transparent: false });
  D.car('suv', 54, -14, 0.1, '#e8ecf4');
  D.person(58, -11, -2.2, ANIM.point, { kind: 'casual', wear: { shirt: '#1d5bff', pants: '#1b1f2a' } });

  // ── Voitures exposées sur le parvis + plateau tournant
  const showCars = [
    ['sport', 9, 1, 0.5, '#1d5bff'], ['sedan', 17, 1.2, 0.5, '#f2f4f8'], ['suv', 25.5, 1, 0.5, '#c81e2e'],
    ['sedan', -30, 2, -0.5, '#9aa3b5'],
  ];
  for (const [t, x, z, r, c] of showCars) D.car(t, x, z, r, c);
  B.cyl(-17, 0, 1, 6.6, 0.12, '#dfe7f5', { seg: 28 });
  B.cyl(-17, 0, 1, 6.9, 0.06, '#5fa0ff', { seg: 28, emit: 2 });
  const turn = new Path(Array.from({ length: 24 }, (_, k) => [-17 + Math.cos((k / 24) * Math.PI * 2) * 0.05, 1 + Math.sin((k / 24) * Math.PI * 2) * 0.05]), { closed: true });
  D.carRoute('sport', new Route([{ type: 'move', path: turn, v: turn.length / 24 }]), '#2a6bff');
  // étiquettes de prix (petits pupitres)
  for (const [x, z] of [[6, -4.5], [14, -4.3], [22.5, -4.5], [-34, -3.5]]) { B.box(x, 0, z, 0.25, 2.2, 0.25, '#dfe7f5'); B.box(x, 2.2, z, 1.6, 1, 0.2, '#ffffff', { emit: 0.6, rx: -0.4 }); }

  // drapeaux Ewigo qui flottent
  const flagItems = [];
  for (const x of [-47, -40, 40, 47]) { B.cyl(x, 0, 9, 0.15, 10.5, '#dfe7f5', { seg: 5 }); flagItems.push({ code: 'ewigo', x: D.L.x + x, y: Y(8), z: D.L.z + 9, w: 2.6, h: 5, rot: Math.PI / 2 + 0.3 }); }
  for (const x of [-48, 48]) { B.cyl(x, 0, -12, 0.2, 16, '#dfe7f5', { seg: 5 }); flagItems.push({ code: 'ewigo', x: D.L.x + x, y: Y(13.2), z: D.L.z - 12, w: 5.6, h: 3.6, rot: 0.2 }); }
  ctx.flags.push(...flagItems);

  // pelouse ouest, arbres, éclairage
  for (const [x, z, s] of [[-62, -22, 1.1], [-55, -2, 0.9], [-66, 2, 1], [-58, 8, 0.8], [-63, -12, 0.95], [-70, -16, 0.8]]) D.tree(x, z, s);
  D.bench(-56, -12, Math.PI / 2);
  D.person(-55.8, -12, -Math.PI / 2, ANIM.read, { flags: FLAG.book, y: 0.1 });
  for (let x = -36; x <= 36; x += 18) { D.lamp(x, 16.5); D.lamp(x, 52.5); }
  for (const x of [-44, 44]) D.lamp(x, -2, '#9cc4ff', 9);

  // ── Parking : voitures garées
  const colors = ['#e8ecf4', '#2b3550', '#9aa3b5', '#1d5bff', '#c81e2e', '#111318', '#5b6476', '#d8dde8'];
  const freeA = new Set([-30, -6, 18]);
  for (let x = -36; x <= 36; x += 6) {
    if (!freeA.has(x) && R() < 0.78) D.car(pick(R, ['sedan', 'sedan', 'suv', 'sport']), x, 22.5, R() < 0.5 ? 0 : Math.PI, pick(R, colors));
    if (R() < 0.7) D.car(pick(R, ['sedan', 'suv', 'sedan']), x, 45.5, R() < 0.6 ? Math.PI : 0, pick(R, colors));
  }

  // ── Circulation : clients qui arrivent, ralentissent, se garent en marche arrière puis repartent
  const T = D.traffic();
  const aA = 133 * DEG, aB = 52 * DEG;
  const entry = (sx) => new Path([ringPt(aA), ringPt(aA - 0.05, 85.5), [-50, 64], [-47, 52], [-46, 42], [-42, 35.2], [-36, 34], [sx + 2, 34]], { smooth: 1 });
  const exitP = (sx) => new Path([[sx + 8, 34], [40, 34], [44.5, 37], [45, 52], [46, 63], [48.5, 68.8], ringPt(aB + 0.02, 86.5), ringPt(aB)], { smooth: 1 });
  const parkers = [[-30, 4, 1, 0], [-6, 0, 0, 4], [18, 4, 1, 8]];
  parkers.forEach(([sx, from, to, slot], i) => {
    const P = (pts, o = {}) => ({ type: 'move', path: new Path(pts, { smooth: o.smooth ?? 0 }), v: o.v ?? 8, ...o });
    const legs = [
      { type: 'move', path: entry(sx), v: 8 },
      P([[sx + 2, 34], [sx + 9, 34]], { ease: 'out' }),
      { type: 'wait', at: [sx + 9, 34, Math.PI / 2], dur: 0.8 },
      P([[sx + 9, 34], [sx + 6, 34], [sx + 2, 31.6], [sx, 27.5], [sx, 22.5]], { smooth: 0.6, reverse: true, ease: 'inout', v: 3 }),
      { type: 'wait', at: [sx, 22.5, 0], dur: 0, flex: true, park: true },
      P([[sx, 22.5], [sx, 28], [sx + 3, 32.6], [sx + 8, 34]], { smooth: 0.6, ease: 'in' }),
      { type: 'move', path: exitP(sx), v: 8 },
    ];
    const route = T.route({ from, to, slot, detour: { aA, aB, legs, minWait: 82 } });
    if (!route) return;
    D.carRoute(['sedan', 'suv', 'sport'][i], route, ['#f2f4f8', '#c81e2e', '#1d5bff'][i]);
    // le conducteur descend, entre dans le showroom, regarde une voiture et revient
    let tPark = 0, dPark = 0;
    for (const l of route.legs) { if (l.park) { dPark = l.dur; break; } tPark += l.dur; }
    const dx = sx + 2.9;
    const w = new Walk([dx, 20.5, Math.PI]);
    w.hide(tPark + 1.5);
    w.to([[dx, 14], [2.4, 14], [2.4, -6], [2.4, -9.4], [2.4, -12.5]], { smooth: 0.8 });
    w.hide(9 + i * 2);
    const look = [[11.5, 9, 9, 1], [-27, 10.5, -30, 2], [21, 9.4, 17, 1]][i];
    w.to([[-2.4, -12.5], [-2.4, -6], [-2.4, 9.6], [look[0], look[1]]], { smooth: 0.8 });
    w.face(look[2], look[3]).wait(7, ANIM.browse);
    w.to([[i === 1 ? -6 : 7, 12], [i === 1 ? -6 : 7, 14], [dx, 14], [dx, 20.5]], { smooth: 0.8 });
    const used = w.period();
    w.hide(Math.max(0.5, route.period - used));
    if (route.period - used < 0.5) console.warn('ewigo: stationnement trop court', route.period, used);
    D.walker(w.route(route.offset), { kind: 'casual' });
    // passager éventuel
    if (i !== 1) {
      const p = new Walk([dx - 0.1, 24.5, Math.PI]);
      p.hide(tPark + 2.6);
      p.to([[dx + 0.2, 22], [dx + 0.2, 14.8], [3.6, 14.8], [3.6, -6], [3.4, -12.5]], { smooth: 0.8, v: 2.9 });
      p.hide(9 + i * 2 + 0.6);
      p.to([[-1.2, -12.5], [-1.2, -6], [-1.2, 10.4], [look[0] + 1.6, look[1] + 1.2]], { smooth: 0.8, v: 2.9 });
      p.face(look[2], look[3]).wait(6.4, ANIM.talk);
      p.to([[8.2, 11.5], [8.2, 14.8], [dx + 0.2, 14.8], [dx + 0.2, 22], [dx - 0.1, 24.5]], { smooth: 0.8, v: 2.9 });
      p.hide(Math.max(0.5, route.period - p.period()));
      D.walker(p.route(route.offset), { kind: 'casual' });
    }
  });
  D.passingCars(D.hi ? 6 : 4);

  // ── Équipe et visiteurs sur le parvis
  const seller = { kind: 'suit', wear: { shirt: '#1a2440', pants: '#1a2440' } };
  D.person(-21, -6.8, 0.9, ANIM.talk, seller);
  D.person(-18.6, -5.2, -1.9, ANIM.idle);
  D.person(-19.4, -7.6, -1.0, ANIM.point, { kind: 'casual' });
  {
    // conseiller qui fait visiter le parvis
    const w = new Walk([-2.4, -12.5, Math.PI]);
    w.to([[-2.4, -6], [-9.5, -3.5]], { smooth: 0.6, v: 2.8 }).face(-17, 1).wait(6, ANIM.talk);
    w.to([[-9.5, 10.5], [-27, 10.5]], { v: 2.8 }).face(-30, 2).wait(5, ANIM.point);
    w.to([[0, 10.5], [30, 9.5]], { smooth: 0.6, v: 2.8 }).face(25.5, 1).wait(6, ANIM.talk);
    w.to([[32, -4], [20, -6.5], [2.4, -6], [2.4, -12.5]], { smooth: 0.6, v: 2.8 }).hide(14);
    w.to([[-2.4, -12.5]], { v: 2.8 });
    D.walker(w, seller);
  }
  {
    // visiteurs qui flânent autour des voitures exposées
    const w = new Walk([30, 12.5, 0], 2.6);
    w.to([[22, 7.2]]).face(17, 1).wait(6, ANIM.browse);
    w.to([[11, 7]]).face(9, 1).wait(5, ANIM.point);
    w.to([[5, 12.5], [-8, 12.8], [-24, 11]], { smooth: 0.5 }).face(-17, 1).wait(7, ANIM.browse);
    w.to([[-34, 9.5], [-36, 12.5], [-10, 13], [30, 12.5]], { smooth: 0.5 });
    D.walker(w, { kind: 'casual' });
    const w2 = new Walk([31.4, 13.4, 0], 2.6);
    w2.to([[23.2, 8.1]]).face(17, 1).wait(6, ANIM.idle);
    w2.to([[12.2, 8]]).face(9, 1).wait(5, ANIM.browse);
    w2.to([[5.8, 13.4], [-8, 13.8], [-24.8, 12]], { smooth: 0.5 }).face(-17, 1).wait(7, ANIM.talk);
    w2.to([[-35, 10.6], [-37, 13.5], [-10, 14], [31.4, 13.4]], { smooth: 0.5 });
    D.walker(w2, { kind: 'casual' });
  }
  // passants sur le trottoir du boulevard
  sidewalkWalkers(D, D.hi ? 4 : 2);

  // ── Points d'accès
  D.spot(0, 0, -24, 58, 24, 30, { label: 'Ewigo Tarbes · mon alternance', key: 'text|entreprise' });
  D.spot(64, 0, 10, 8, 19, 3, { label: 'Nos publications Instagram', key: 'feature|instagram' });
  D.spot(17, 0, 1, 30, 6, 12, { label: 'Mes missions de conseiller', key: 'cards|missions' });
  D.spot(-17, 0, 1, 15, 5, 15, { label: 'Mes missions de conseiller', key: 'cards|missions' });
  D.spot(55, 0, -31, 21, 12, 23, { label: 'Compétences développées', key: 'tags|' });

  return { top: 26, focusY: 8, viewDist: 165, viewAngle: 62 * DEG, beacon: [0, -27, 15.6] };
}

const Y = (y) => 0.3 + y;


export function sidewalkWalkers(D, n, r = 80) {
  const R = D.R;
  for (let i = 0; i < n; i++) {
    const dir = i % 2 ? 1 : -1;
    const rr = r + (dir > 0 ? 0.9 : -0.9);
    const a0 = R() * Math.PI * 2;
    const pts = [];
    for (let k = 0; k <= 96; k++) { const a = a0 + dir * (k / 96) * Math.PI * 2; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    const path = new Path(pts);
    const route = new Route([{ type: 'move', path, v: 2.8 + R() * 0.8 }], R() * 100);
    D.walker(route, { kind: R() < 0.3 ? 'suit' : 'casual' });
  }
}
