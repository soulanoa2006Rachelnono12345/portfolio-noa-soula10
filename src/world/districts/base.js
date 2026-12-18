// Outils communs aux six quartiers : repère local, décor, habitants, circulation, points d'accès.
import * as THREE from 'three';
import { Batch, FacadeBatch, Path, Route, screenMaterial, seeded, pick } from '../life/core.js';
import { ANIM, FLAG, WEAR } from '../life/people.js';
import { Traffic } from '../life/traffic.js';
import { groundPlate, Screen } from '../life/textures.js';

export { ANIM, FLAG, WEAR, Path, Route, pick };

// Géométrie commune d'un quartier (unités : 1 ≈ 0,4 m ; un habitant mesure 4,3)
export const RB = 87;            // axe du boulevard circulaire
export const RW = 9;             // largeur du boulevard
export const R_IN = RB - RW / 2; // bord intérieur
export const R_SCENE = 78;       // la scène tient dans ce rayon
export const Y0 = 0.3;           // hauteur du sol des quartiers

const TAU = Math.PI * 2;

// Construction pas à pas du trajet d'un piéton
export class Walk {
  constructor(start, v = 3.2) { this.legs = []; this.pos = [start[0], start[1]]; this.rot = start[2] ?? 0; this.v = v; }
  to(pts, { v, smooth = 0, anim, run = false } = {}) {
    const all = [this.pos, ...pts];
    const path = new Path(all, { smooth });
    this.legs.push({ type: 'move', path, v: v ?? (run ? this.v * 2.4 : this.v), anim: anim ?? (run ? ANIM.run : ANIM.walk) });
    const P = path.pts, n = P.length;
    this.rot = Math.atan2(P[n - 1][0] - P[n - 2][0], P[n - 1][1] - P[n - 2][1]);
    this.pos = [pts[pts.length - 1][0], pts[pts.length - 1][1]];
    return this;
  }
  face(x, z) { this.rot = Math.atan2(x - this.pos[0], z - this.pos[1]); return this; }
  wait(dur, anim = ANIM.idle, rot) {
    if (rot != null) this.rot = rot;
    this.legs.push({ type: 'wait', at: [this.pos[0], this.pos[1], this.rot], dur, anim });
    return this;
  }
  hide(dur) { this.legs.push({ type: 'hide', dur, at: [this.pos[0], this.pos[1], this.rot] }); return this; }
  // revenir au point de départ (boucle fermée)
  period() { return this.legs.reduce((a, l) => a + (l.dur ?? 0), 0); }
  route(offset = 0) { return new Route(this.legs, offset); }
}

export function hashId(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

export class District {
  constructor(id, L, env) {
    this.id = id; this.L = L; this.env = env;
    this.hi = env.hi;
    this.R = seeded(hashId(id) + 7);
    this.group = new THREE.Group();
    this.group.position.set(L.x, Y0, L.z);
    this.B = new Batch();
    this.F = new FacadeBatch();
    this.updaters = [];
    this.spots = [];
    this.screens = [];
    this.links = env.links;
    this.color = L.color;
  }

  // ── Habitants
  look(kind = 'casual', R = this.R) {
    const o = { skin: pick(R, WEAR.skin), hair: pick(R, WEAR.hair), flags: 0 };
    if (kind === 'suit') { o.shirt = pick(R, WEAR.suit); o.pants = o.shirt; o.flags = FLAG.tie; }
    else if (kind === 'sport') { o.shirt = pick(R, WEAR.sport); o.pants = pick(R, ['#1b1f2a', '#26324d', '#111318']); o.flags = FLAG.sneakers; }
    else { o.shirt = pick(R, WEAR.casual); o.pants = pick(R, WEAR.pants); if (R() < 0.4) o.flags |= FLAG.sneakers; }
    return o;
  }
  person(x, z, rot, anim = ANIM.idle, { kind = 'casual', flags = 0, y = 0, phase, rate = 1, scale = 1, wear } = {}) {
    const w = { ...this.look(kind), ...(wear || {}) };
    return this.env.people.add({
      ...w, flags: w.flags | flags,
      x: this.L.x + x, y: Y0 + y, z: this.L.z + z, rot, anim, phase: phase ?? this.R() * 20, rate, scale,
    });
  }
  walker(walk, { kind = 'casual', flags = 0, offset = 0, y = 0, scale = 1, wear } = {}) {
    const w = { ...this.look(kind), ...(wear || {}) };
    const route = walk instanceof Route ? walk : walk.route(offset);
    return this.env.people.add({
      ...w, flags: w.flags | flags, y: Y0 + y, route, district: this.id, ox: this.L.x, oz: this.L.z,
      anim: ANIM.walk, phase: this.R() * 6, rate: 1, scale,
    });
  }

  // ── Véhicules
  car(type, x, z, rot, color) {
    return this.env.vehicles.add(type, { color, x: this.L.x + x, z: this.L.z + z, rot });
  }
  carRoute(type, route, color) {
    if (!route) return null;
    return this.env.vehicles.add(type, { color, route, district: this.id, ox: this.L.x, oz: this.L.z });
  }
  traffic(opts = {}) {
    this.T ||= new Traffic({ ringR: RB, v: 12, slots: 12, farR: 160, links: this.links, ...opts });
    return this.T;
  }
  // voitures qui ne font que traverser le quartier
  passingCars(n, types = ['sedan', 'suv', 'sport'], colors = ['#e8ecf4', '#2b3550', '#9aa3b5', '#1d5bff', '#c81e2e', '#111318']) {
    const T = this.traffic();
    const nl = this.links.length;
    for (let i = 0; i < n; i++) {
      const from = i % nl;
      let to = (from + 1 + Math.floor(this.R() * (nl - 1))) % nl;
      if (nl === 1) to = from;
      const route = T.route({ from, to, slot: Math.floor(this.R() * 12) });
      this.carRoute(pick(this.R, types), route, pick(this.R, colors));
    }
  }

  // ── Décor
  tree(x, z, s = 1, kind = 'round', col = '#1d6b52') {
    const B = this.B;
    if (kind === 'pine') {
      B.cyl(x, 0, z, 0.35 * s, 2 * s, '#3a2a1c', { seg: 5 });
      B.geo(CONE, x, 2 * s, z, col, { sx: 2.6 * s, sy: 7 * s, sz: 2.6 * s });
      B.geo(CONE, x, 5 * s, z, col, { sx: 1.9 * s, sy: 5 * s, sz: 1.9 * s });
    } else if (kind === 'palm') {
      B.cyl(x, 0, z, 0.4 * s, 9 * s, '#6b5137', { seg: 5, rTop: 0.28 * s });
      for (let k = 0; k < 6; k++) B.box(x + Math.cos(k) * 1.6 * s, 8.6 * s, z + Math.sin(k) * 1.6 * s, 4.2 * s, 0.25 * s, 1.1 * s, col, { rot: -k + Math.PI / 2, rz: 0.35 });
    } else {
      B.cyl(x, 0, z, 0.4 * s, 3 * s, '#4a3424', { seg: 5 });
      B.geo(ICO, x, 5.2 * s, z, col, { sx: 2.8 * s, sy: 3.2 * s, sz: 2.8 * s });
    }
  }
  bench(x, z, rot, col = '#c9d3e6') {
    const c = Math.cos(rot), s = Math.sin(rot);
    const at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    this.B.box(x, 0, z, 5, 1.1, 1.6, '#333c50', { rot });
    this.B.box(x, 1.1, z, 5.2, 0.25, 1.8, col, { rot });
    const [bx, bz] = at(0, -0.85);
    this.B.box(bx, 1.2, bz, 5.2, 1.6, 0.25, col, { rot });
  }
  lamp(x, z, color = '#ffe2b0', h = 8) {
    this.B.cyl(x, 0, z, 0.2, h, '#2a3142', { seg: 6 });
    this.B.cyl(x, h - 0.1, z, 0.75, 0.35, '#2a3142', { seg: 8 });
    this.B.cyl(x, h - 0.35, z, 0.6, 0.25, color, { seg: 8, emit: 2.2 });
  }
  planter(x, z, w, d, col = '#1d6b52') {
    this.B.box(x, 0, z, w, 1.1, d, '#4a5468');
    this.B.box(x, 1.1, z, w - 0.6, 0.9, d - 0.6, col);
  }

  // ── Panneaux, écrans
  plane(map, x, y, z, w, h, rot = 0, { gain = 1.25, transparent = true, double = false } = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMaterial(map, { gain, transparent, side: double ? THREE.DoubleSide : THREE.FrontSide }));
    m.position.set(x, y, z);
    m.rotation.y = rot;
    this.group.add(m);
    return m;
  }
  screen(draw, pw, ph, x, y, z, w, h, rot = 0, { fps = 6, gain = 1.3 } = {}) {
    const S = new Screen(pw, ph, draw, { fps: this.hi ? fps : fps * 0.5 });
    const m = this.plane(S.t, x, y, z, w, h, rot, { gain, transparent: false });
    this.screens.push(S);
    return m;
  }

  // ── Points d'accès cliquables (bâtiments, écrans…)
  spot(x, y, z, w, h, d, { label, key = null, action = null, rot = 0, video = null }) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), HIDDEN);
    m.position.set(x, y + h / 2, z);
    m.rotation.y = rot;
    m.userData = { districtId: this.id, spot: { label, key, action, video, district: this.id } };
    this.group.add(m);
    this.spots.push(m);
    return m;
  }

  // ── Sol : boulevard, trottoirs, entrées d'avenues + peinture propre au quartier
  ground(paint, { size, pave = '#1c2438', walk = '#2c3650', verge = '#0f2a2a', edge = this.color } = {}) {
    const R = this.L.radius;
    const links = this.links;
    const plate = groundPlate(R, size ?? (this.hi ? 1024 : 768), (A) => {
      const { g } = A;
      A.circle(0, 0, R, verge);
      A.circle(0, 0, RB + RW / 2 + 0.6, '#3a4660');
      A.circle(0, 0, RB + RW / 2, '#10141f');
      A.circle(0, 0, R_IN, '#3a4660');
      A.circle(0, 0, R_IN - 0.5, walk);
      A.circle(0, 0, R_SCENE, pave);
      // marquage du boulevard
      const ring = [];
      for (let i = 0; i <= 128; i++) { const a = (i / 128) * TAU; ring.push([Math.cos(a) * RB, Math.sin(a) * RB]); }
      A.line(ring, 'rgba(230,236,255,0.55)', 0.35, [3, 3.5]);
      for (const l of links) {
        const c = Math.cos(l.ang), s = Math.sin(l.ang);
        const w = l.w;
        // chaussée de l'avenue jusqu'au bord du disque
        A.poly([
          [c * (RB) - s * w / 2, s * RB + c * w / 2], [c * (R + 2) - s * w / 2, s * (R + 2) + c * w / 2],
          [c * (R + 2) + s * w / 2, s * (R + 2) - c * w / 2], [c * RB + s * w / 2, s * RB - c * w / 2],
        ], '#10141f');
        // passage piéton
        for (let k = -w / 2 + 0.8; k < w / 2 - 0.4; k += 1.6) {
          const r0 = RB + RW / 2 + 0.8, r1 = r0 + 3;
          A.line([[c * r0 - s * k, s * r0 + c * k], [c * r1 - s * k, s * r1 + c * k]], 'rgba(235,240,255,0.75)', 0.8);
        }
      }
      // liseré néon du quartier
      A.circle(0, 0, R - 0.8, null, edge, 0.5);
      paint(A);
    });
    plate.position.y = 0;
    plate.renderOrder = -0.5;
    this.group.add(plate);
    return plate;
  }

  finish(scene) {
    if (this.B.p.length) { const m = this.B.mesh(); this.group.add(m); }
    if (this.F.p.length) { const m = this.F.mesh(); this.group.add(m); }
    scene.add(this.group);
  }
  update(t, near = true) { if (near) for (const S of this.screens) S.update(t); for (const u of this.updaters) u(t); }
}

const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
const CONE = new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0);
const ICO = new THREE.IcosahedronGeometry(1, 0);

// Point du cercle de rayon r à l'angle a (repère local)
export const ringPt = (a, r = RB) => [Math.cos(a) * r, Math.sin(a) * r];
