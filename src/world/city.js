import * as THREE from 'three';
import {
  DISTRICT_LAYOUT, LAKES, MOUNTAINS, RING_ROADS, ISLAND_R,
  isWater, nearRoad, roadSegments, coastRadius, rng, districtLinks, clipToDistricts,
} from './layout.js';
import {
  shared, buildingMaterial, groundMaterial, roadMaterial, landmarkMaterial,
  beamMaterial, mountainMaterial, skyMaterial, flyerMaterial, waterfallMaterial,
} from './materials.js';
import { iconCanvas } from '../icons.js';
import { People } from './life/people.js';
import { Vehicles } from './life/vehicles.js';
import { flagAtlas, flagsMesh } from './life/textures.js';
import { District } from './districts/base.js';
import { SCENES } from './districts/index.js';

const VIEW_ANGLE = 63 * Math.PI / 180; // angle de vue des quartiers (caméra au sud-sud-est)
const PALETTE = ['#3fa9ff', '#5fe9ff', '#6f7dff', '#a77bff', '#2de2ff', '#4d6bff'].map(c => new THREE.Color(c));

export function buildCity(scene, { quality, districts, pixelRatio }) {
  const R = rng(20260);
  const hi = quality === 'high';
  const updaters = [];
  const ids = Object.keys(DISTRICT_LAYOUT);

  // ── Ciel
  const sky = new THREE.Mesh(new THREE.SphereGeometry(12000, 32, 16), skyMaterial());
  sky.renderOrder = -1;
  scene.add(sky);

  // ── Sol + eau
  const groundMat = groundMaterial(ids.map(id => DISTRICT_LAYOUT[id]));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000), groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // ── Routes
  const roads = new THREE.Group();
  scene.add(roads);
  const mainRoad = roadMaterial('#38c8ff', 1);
  const sideRoad = roadMaterial('#7a6bff', 0.7);
  for (const R0 of RING_ROADS) {
    const pts = [];
    for (let i = 0; i <= 320; i++) { const a = (i / 320) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R0, 0, Math.sin(a) * R0)); }
    // la route s'interrompt là où elle rejoint le boulevard d'un quartier
    for (const run of clipToDistricts(pts)) roads.add(new THREE.Mesh(ribbon(run, 14, 0.35), R0 === RING_ROADS[0] ? mainRoad : sideRoad));
  }
  for (const s of roadSegments()) {
    const pts = [new THREE.Vector3(s.a[0], 0, s.a[1]), new THREE.Vector3(s.b[0], 0, s.b[1])];
    for (const run of clipToDistricts(subdivide(pts, 90))) roads.add(new THREE.Mesh(ribbon(run, s.w, 0.4), s.w > 10 ? mainRoad : sideRoad));
  }
  // Autoroute aérienne qui ondule autour du centre, sur pylônes
  {
    const pts = [];
    for (let i = 0; i <= 220; i++) {
      const a = (i / 220) * Math.PI * 2;
      const r = 200 + 12 * Math.sin(a * 3);
      pts.push(new THREE.Vector3(Math.cos(a) * r, 38 + 14 * Math.sin(a * 5), Math.sin(a) * r));
    }
    const sky = new THREE.Mesh(ribbon(pts, 11, 0, true), roadMaterial('#ff4fd8', 1.6));
    roads.add(sky);
    const pylon = new THREE.CylinderGeometry(1.2, 2, 1, 6);
    pylon.translate(0, 0.5, 0);
    const pm = new THREE.InstancedMesh(pylon, landmarkMaterial('#ff4fd8', { lines: 10 }), 44);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 44; i++) {
      const p = pts[Math.floor((i / 44) * 220)];
      m.compose(new THREE.Vector3(p.x, 0, p.z), new THREE.Quaternion(), new THREE.Vector3(1, p.y - 1, 1));
      pm.setMatrixAt(i, m);
    }
    roads.add(pm);
  }

  // ── Montagnes enneigées au nord-ouest
  const mGroup = new THREE.Group();
  const mMat = mountainMaterial();
  const peaks = [
    [MOUNTAINS.x, MOUNTAINS.z, 175, 150], [MOUNTAINS.x - 95, MOUNTAINS.z + 70, 125, 110],
    [MOUNTAINS.x + 90, MOUNTAINS.z - 50, 115, 105], [MOUNTAINS.x - 40, MOUNTAINS.z - 110, 135, 120],
    [MOUNTAINS.x + 40, MOUNTAINS.z + 95, 80, 85],
  ];
  for (const [x, z, h, r] of peaks) {
    const g = new THREE.ConeGeometry(r, h, hi ? 72 : 40, hi ? 28 : 16, true);
    const pos = g.attributes.position;
    const v = new THREE.Vector3();
    const seed = R() * 100;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const y01 = (v.y + h / 2) / h;
      const ang = Math.atan2(v.z, v.x);
      const ridge = 1 + 0.28 * Math.sin(ang * 5 + seed) * (1 - y01) + 0.14 * Math.sin(ang * 11 + seed * 2) + 0.06 * Math.sin(ang * 23 + y01 * 9);
      v.x *= ridge; v.z *= ridge;
      v.y += Math.sin(ang * 3 + seed) * 8 * (1 - y01);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mMat);
    mesh.position.set(x, h / 2 - 2, z);
    mGroup.add(mesh);
  }
  scene.add(mGroup);
  // cascades
  {
    const wf = waterfallMaterial();
    for (const [x, z, h, rot] of [[MOUNTAINS.x + 60, MOUNTAINS.z + 55, 70, 0.8], [MOUNTAINS.x - 30, MOUNTAINS.z + 85, 50, 0.2]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(9, h), wf);
      p.position.set(x, h / 2, z);
      p.rotation.y = rot;
      scene.add(p);
    }
  }

  // ── Bâtiments procéduraux (une seule géométrie fusionnée)
  const B = new BoxBatch();
  const step = hi ? 21 : 27;
  const plazas = ids.map(id => ({ ...DISTRICT_LAYOUT[id], id }));
  for (let x = -ISLAND_R - 40; x <= ISLAND_R + 40; x += step) {
    for (let z = -ISLAND_R - 40; z <= ISLAND_R + 40; z += step) {
      const cx = x + (R() - 0.5) * step * 0.5;
      const cz = z + (R() - 0.5) * step * 0.5;
      const r = Math.hypot(cx, cz);
      if (r > coastRadius(Math.atan2(cz, cx)) - 26) continue;
      if (isWater(cx, cz) || nearWater(cx, cz, 12)) continue;
      if (Math.hypot(cx - MOUNTAINS.x, cz - MOUNTAINS.z) < 190) continue;
      if (nearRoad(cx, cz, 9)) continue;
      let nearest = null, nd = 1e9;
      for (const p of plazas) { const d = Math.hypot(cx - p.x, cz - p.z); if (d < nd) { nd = d; nearest = p; } }
      if (nd < nearest.radius + 6) continue;
      // les parcs du sud restent aérés
      if (nearest.id === 'passions' && nd < 150 && R() < 0.55) continue;
      if (R() < 0.12) continue;

      const centerF = Math.max(0, 1 - r / 480);
      let h = 8 + Math.pow(R(), 2.2) * 55 + centerF * centerF * 120 * (0.4 + R());
      if (nearest.id === 'experiences' && nd < 170) h *= 1.4;
      // côté caméra (le drone regarde chaque quartier depuis le sud-sud-est), la ville s'abaisse
      // pour ne jamais masquer la scène ; derrière, les tours forment la ligne d'horizon.
      for (const p of plazas) {
        const dx = cx - p.x, dz = cz - p.z;
        const dd = Math.hypot(dx, dz) - p.radius;
        if (dd > 270) continue;
        let da = Math.abs(Math.atan2(dz, dx) - VIEW_ANGLE);
        da = Math.min(da, Math.PI * 2 - da);
        if (da < 1.35 && dd < 115) h = Math.min(h, 10 + Math.max(0, dd - 6) * 0.85, 60);   // champ de vue + orbite
        else if (da < 0.62) h = Math.min(h, 70);                                         // couloir d'approche du drone
        else if (da < 1.9 && dd < 70) h = Math.min(h, 18 + dd * 1.1);
      }
      if (nearest.id === 'etudes' || nearest.id === 'passions') h *= 0.6;
      if (r > 430) h *= 0.55;
      h = Math.min(h, 175);
      const w = 7 + R() * (step * 0.42);
      const d = 7 + R() * (step * 0.42);
      const tint = (nd < nearest.radius * 2.1 && R() < 0.65)
        ? new THREE.Color(nearest.color)
        : PALETTE[Math.floor(R() * PALETTE.length)].clone();
      const seed = R();
      const rot = (R() < 0.15) ? R() * Math.PI : 0;
      B.box(cx, 0, cz, w, h, d, tint, seed, rot);
      if (h > 45 && R() < 0.55) {
        // retrait au sommet
        const h2 = h * (0.15 + R() * 0.35);
        B.box(cx, h, cz, w * 0.62, h2, d * 0.62, tint, (seed + 0.37) % 1, rot);
        if (R() < 0.5) B.box(cx, h + h2, cz, 0.8, 8 + R() * 18, 0.8, tint, 0.99, rot);
      }
    }
  }
  const buildings = new THREE.Mesh(B.geometry(), buildingMaterial());
  buildings.frustumCulled = false;
  scene.add(buildings);

  // ── Arbres (parcs, campus, berges)
  {
    const cone = new THREE.ConeGeometry(2.6, 9, 6);
    cone.translate(0, 4.5, 0);
    const count = hi ? 900 : 450;
    const trees = new THREE.InstancedMesh(cone, treeMaterial(), count);
    const m = new THREE.Matrix4();
    let n = 0, tries = 0;
    const zones = [
      { x: DISTRICT_LAYOUT.passions.x, z: DISTRICT_LAYOUT.passions.z, r: 170 },
      { x: LAKES[0].x, z: LAKES[0].z, r: 120 },
      { x: DISTRICT_LAYOUT.etudes.x, z: DISTRICT_LAYOUT.etudes.z, r: 140 },
      { x: LAKES[1].x, z: LAKES[1].z, r: 80 },
      { x: MOUNTAINS.x + 120, z: MOUNTAINS.z + 120, r: 110 },
    ];
    while (n < count && tries < count * 40) {
      tries++;
      const zn = zones[Math.floor(R() * zones.length)];
      const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * zn.r;
      const x = zn.x + Math.cos(a) * rr, z = zn.z + Math.sin(a) * rr;
      if (isWater(x, z) || nearRoad(x, z, 4) || nearWater(x, z, 3)) continue;
      let ok = true;
      for (const id of ids) { const p = DISTRICT_LAYOUT[id]; if (Math.hypot(x - p.x, z - p.z) < p.radius + 4) ok = false; }
      if (!ok) continue;
      const s = 0.7 + R() * 0.9;
      m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(s, s * (0.8 + R() * 0.6), s));
      trees.setMatrixAt(n++, m);
    }
    trees.count = n;
    scene.add(trees);
  }

  // ── Véhicules volants + particules
  {
    const N = hi ? 420 : 200;
    const orbit = new Float32Array(N * 4), param = new Float32Array(N * 4), color = new Float32Array(N * 3);
    const cols = ['#ffffff', '#5fe9ff', '#ff4fd8', '#ffae2b', '#7a8bff'].map(c => new THREE.Color(c));
    for (let i = 0; i < N; i++) {
      const dust = i > N * 0.6;
      const cx = (R() - 0.5) * 300, cz = (R() - 0.5) * 300;
      const rx = 80 + R() * 380, rz = rx * (0.5 + R() * 0.7);
      orbit.set([cx, cz, rx, rz], i * 4);
      const sp = (dust ? 0.01 : 0.05 + R() * 0.09) * (R() < 0.5 ? -1 : 1);
      param.set([dust ? 20 + R() * 260 : 55 + R() * 150, sp, R() * Math.PI * 2, dust ? 1.4 : 2.4 + R() * 2], i * 4);
      const c = dust ? new THREE.Color('#6fb6ff') : cols[Math.floor(R() * cols.length)];
      color.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('aOrbit', new THREE.BufferAttribute(orbit, 4));
    g.setAttribute('aParam', new THREE.BufferAttribute(param, 4));
    g.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
    const pts = new THREE.Points(g, flyerMaterial(pixelRatio));
    pts.frustumCulled = false;
    scene.add(pts);
  }

  // ── Nuages : mer de nuages autour de l'île et voiles de brume
  const clouds = buildClouds(scene, R, hi);
  updaters.push(clouds.update);

  // ── Quartiers vivants : décors, habitants, véhicules (un seul appel de rendu par famille)
  const people = new People(), vehicles = new Vehicles();
  const ctx = { flags: [], hi };
  const built = {};
  ids.forEach((id) => {
    const D = new District(id, DISTRICT_LAYOUT[id], { hi, people, vehicles, links: districtLinks(id) });
    const info = SCENES[id](D, ctx);
    D.finish(scene);
    built[id] = { D, info };
  });
  people.build(scene);
  vehicles.build(scene);
  if (ctx.flags.length) scene.add(flagsMesh(flagAtlas(), ctx.flags));
  const spots = ids.flatMap(id => built[id].D.spots);
  // seuls les quartiers dans le champ de la caméra sont recalculés (les trajets dépendent du temps :
  // un quartier qui revient à l'écran reprend instantanément au bon endroit)
  const frustum = new THREE.Frustum(), pmat = new THREE.Matrix4(), sphere = new THREE.Sphere();
  const active = {}, near = {};
  updaters.push((t, dt, camera) => {
    if (camera) { pmat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pmat); }
    for (const id of ids) {
      const L = DISTRICT_LAYOUT[id];
      sphere.center.set(L.x, 20, L.z); sphere.radius = L.radius + 80;
      const on = !camera || frustum.intersectsSphere(sphere);
      // écrans animés et vidéos : seulement quand le quartier est assez proche pour être lu
      const nr = on && (!camera || camera.position.distanceTo(sphere.center) < 480);
      if (nr !== near[id]) built[id].D.onActive?.(nr);
      active[id] = on; near[id] = nr;
      if (on) built[id].D.update(t, nr);
    }
    people.update(t, active);
    vehicles.update(t, active);
  });

  // ── Balises, hologrammes, zones cliquables
  const out = {};
  ids.forEach((id, i) => {
    const L = DISTRICT_LAYOUT[id];
    const info = districts.find(d => d.id === id);
    const landmark = built[id].info;
    const g = new THREE.Group();
    g.position.set(L.x, 0, L.z);
    scene.add(g);
    const [bx, bz, by] = landmark.beacon || [0, 0, 0];

    // faisceau (part du toit du bâtiment principal)
    const beamMat = beamMaterial(L.color);
    const beamH = 520;
    const beamG = new THREE.CylinderGeometry(3.5, 6, beamH, 24, 1, true);
    beamG.translate(0, beamH / 2, 0);
    const beam = new THREE.Mesh(beamG, beamMat);
    beam.position.set(bx, by, bz);
    g.add(beam);
    const beamOuter = new THREE.Mesh(new THREE.CylinderGeometry(10, 16, beamH * 0.6, 24, 1, true).translate(0, beamH * 0.3, 0), beamMaterial(L.color));
    beamOuter.material.uniforms.uIntensity.value = 0.3;
    beamOuter.position.copy(beam.position);
    g.add(beamOuter);

    // anneaux d'impulsion autour du quartier
    const rings = [];
    for (let k = 0; k < 3; k++) {
      const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(L.color), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 128), rm);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.8;
      g.add(ring);
      rings.push(ring);
    }

    // hologramme d'icône flottant
    const tex = new THREE.CanvasTexture(iconCanvas(info.icon, L.color, 256));
    tex.colorSpace = THREE.SRGBColorSpace;
    const holo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0.95 }));
    holo.scale.set(46, 46, 1);
    const holoY = Math.max(landmark.top + 46, 80);
    holo.position.set(bx, holoY, bz);
    holo.renderOrder = 10;
    g.add(holo);

    // zone cliquable invisible, généreuse
    const hitH = Math.max(landmark.top + 90, 120);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(L.radius * 0.85, L.radius * 0.85, hitH, 16).translate(0, hitH / 2, 0), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.districtId = id;
    g.add(hit);

    const state = { boost: 0, target: 0 };
    const phase = i * 0.7;
    updaters.push((t, dt, camera) => {
      state.boost += (state.target - state.boost) * Math.min(1, dt * 6);
      const b = state.boost;
      // de près (vue quartier), le faisceau s'atténue pour ne pas masquer la scène
      const near = camera ? 0.35 + 0.65 * THREE.MathUtils.smoothstep(camera.position.distanceTo(g.position), 160, 420) : 1;
      beamMat.uniforms.uIntensity.value = (0.7 + b * 1.4 + 0.15 * Math.sin(t * 2 + phase)) * near;
      beamOuter.material.uniforms.uIntensity.value = 0.3 * near;
      groundMat.uniforms.uDistBoost.value[i] = b;
      rings.forEach((ring, k) => {
        const p = ((t * 0.3 + k / 3 + phase) % 1);
        const s = L.radius * (1.0 + p * 0.55);
        ring.scale.set(s, s, s);
        ring.material.opacity = (1 - p) * (0.45 + b * 0.5);
      });
      holo.position.y = holoY + Math.sin(t * 1.3 + phase) * 5;
      holo.material.rotation = Math.sin(t * 0.6 + phase) * 0.06;
      const hs = 46 * (1 + b * 0.25);
      holo.scale.set(hs, hs, 1);
      // l'hologramme s'efface quand le drone est tout proche
      if (camera) {
        const cd = camera.position.distanceTo(g.position);
        holo.material.opacity = THREE.MathUtils.smoothstep(cd, 200, 380) * THREE.MathUtils.smoothstep(camera.position.y, 140, 260) * 0.95;
      }
    });

    out[id] = {
      id,
      color: L.color,
      group: g,
      center: new THREE.Vector3(L.x, 0, L.z),
      top: new THREE.Vector3(L.x, landmark.top, L.z),
      labelAnchor: new THREE.Vector3(L.x + bx, Math.min(landmark.top + 60, 190), L.z + bz),
      focus: new THREE.Vector3(L.x + (landmark.focusX ?? 0), landmark.focusY ?? landmark.top * 0.45, L.z + (landmark.focusZ ?? 0)),
      viewDist: landmark.viewDist ?? 170,
      viewAngle: landmark.viewAngle ?? null,
      hit,
      setHighlight: (v) => { state.target = v; },
    };
  });

  return {
    districts: out,
    hitMeshes: Object.values(out).map(d => d.hit),
    spotMeshes: spots,
    update(t, dt, camera) {
      shared.uTime.value = t;
      for (const u of updaters) u(t, dt, camera);
    },
  };
}

// ─────────────────────────────────────────────────────────────────────
//  Utilitaires de géométrie
// ─────────────────────────────────────────────────────────────────────
function nearWater(x, z, m) {
  return isWater(x + m, z) || isWater(x - m, z) || isWater(x, z + m) || isWater(x, z - m);
}

function subdivide(pts, n) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) out.push(pts[i].clone().lerp(pts[i + 1], k / n));
  out.push(pts[pts.length - 1].clone());
  return out;
}

// Ruban le long d'une polyligne : uv.x = distance parcourue, uv.y = travers.
function ribbon(pts, width, y = 0, keepY = false) {
  const pos = [], uv = [], idx = [];
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x, dz = b.z - a.z;
    const l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l, nz = dx / l;
    if (i > 0) acc += p.distanceTo(pts[i - 1]);
    const py = keepY ? p.y : y;
    pos.push(p.x + nx * width / 2, py, p.z + nz * width / 2, p.x - nx * width / 2, py, p.z - nz * width / 2);
    uv.push(acc, 0, acc, 1);
    if (i < pts.length - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Accumule des boîtes dans une seule géométrie (un seul appel de rendu).
class BoxBatch {
  constructor() { this.p = []; this.n = []; this.l = []; this.s = []; this.t = []; this.sd = []; this.i = []; this.v = 0; }
  box(cx, y0, cz, w, h, d, tint, seed, rot = 0) {
    const hw = w / 2, hd = d / 2;
    const c = Math.cos(rot), s = Math.sin(rot);
    const faces = [
      // normale, 4 coins (x,y,z locaux)
      [[1, 0, 0], [[hw, 0, hd], [hw, 0, -hd], [hw, h, -hd], [hw, h, hd]]],
      [[-1, 0, 0], [[-hw, 0, -hd], [-hw, 0, hd], [-hw, h, hd], [-hw, h, -hd]]],
      [[0, 0, 1], [[-hw, 0, hd], [hw, 0, hd], [hw, h, hd], [-hw, h, hd]]],
      [[0, 0, -1], [[hw, 0, -hd], [-hw, 0, -hd], [-hw, h, -hd], [hw, h, -hd]]],
      [[0, 1, 0], [[-hw, h, hd], [hw, h, hd], [hw, h, -hd], [-hw, h, -hd]]],
    ];
    for (const [nrm, quad] of faces) {
      for (const [x, y, z] of quad) {
        this.p.push(cx + x * c - z * s, y0 + y, cz + x * s + z * c);
        this.n.push(nrm[0] * c - nrm[2] * s, nrm[1], nrm[0] * s + nrm[2] * c);
        this.l.push(x, y, z);
        this.s.push(w, h, d);
        this.t.push(tint.r, tint.g, tint.b);
        this.sd.push(seed);
      }
      const v = this.v;
      this.i.push(v, v + 1, v + 2, v, v + 2, v + 3);
      this.v += 4;
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aLocal', new THREE.Float32BufferAttribute(this.l, 3));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(this.s, 3));
    g.setAttribute('aTint', new THREE.Float32BufferAttribute(this.t, 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(this.sd, 1));
    g.setIndex(this.v > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    return g;
  }
}

function treeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      varying vec3 vWorld; varying float vH;
      void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position,1.0); vWorld = w.xyz; vH = position.y/9.0; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uFogColor; uniform float uFogDensity; uniform float uTime;
      varying vec3 vWorld; varying float vH;
      void main(){
        vec3 col = mix(vec3(0.005,0.03,0.03), vec3(0.02,0.16,0.14), vH);
        col += vec3(0.1,0.9,0.7) * smoothstep(0.93, 1.0, vH) * 0.8;
        float d = distance(cameraPosition, vWorld);
        float f = 1.0 - exp(-uFogDensity*uFogDensity*d*d);
        gl_FragColor = vec4(mix(col, uFogColor, f), 1.0);
      }`,
  });
}

// Nuages : sprites doux générés à la volée (texture de bruit sur canvas).
function buildClouds(scene, R, hi) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  for (let k = 0; k < 26; k++) {
    const x = 128 + (R() - 0.5) * 120, y = 128 + (R() - 0.5) * 60, r = 30 + R() * 60;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,0.22)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const group = new THREE.Group();
  const list = [];
  const N = hi ? 70 : 40;
  for (let i = 0; i < N; i++) {
    const high = i < N * 0.25;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: high ? 0.22 : 0.55, color: new THREE.Color(high ? '#7d9bd6' : '#5a74b0'), fog: false });
    const s = new THREE.Sprite(mat);
    const a = R() * Math.PI * 2;
    const r = high ? 200 + R() * 500 : coastRadius(a) + 80 + R() * 380;
    const y = high ? 230 + R() * 160 : -10 + R() * 60;
    const sc = high ? 260 + R() * 260 : 320 + R() * 380;
    s.scale.set(sc, sc * 0.45, 1);
    s.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    group.add(s);
    list.push({ s, a, r, y, sp: (R() - 0.5) * 0.004, high, base: mat.opacity });
  }
  scene.add(group);
  return {
    group,
    update(t, dt, camera) {
      // les nuages hauts s'effacent quand le drone passe au-dessus
      const fade = camera ? 1 - THREE.MathUtils.smoothstep(camera.position.y, 420, 900) : 1;
      for (const c of list) {
        if (c.high) c.s.material.opacity = c.base * fade;
        c.a += c.sp * dt * 10;
        c.s.position.x = Math.cos(c.a) * c.r;
        c.s.position.z = Math.sin(c.a) * c.r;
      }
    },
  };
}
