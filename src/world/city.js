import * as THREE from 'three';
import {
  DISTRICT_LAYOUT, LAKES, MOUNTAINS, RING_ROADS, ISLAND_R,
  isWater, nearRoad, roadSegments, coastRadius, rng,
} from './layout.js';
import {
  shared, buildingMaterial, groundMaterial, roadMaterial, landmarkMaterial,
  beamMaterial, mountainMaterial, skyMaterial, flyerMaterial, waterfallMaterial,
} from './materials.js';
import { iconCanvas } from '../icons.js';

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
    for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R0, 0, Math.sin(a) * R0)); }
    roads.add(new THREE.Mesh(ribbon(pts, 14, 0.35), R0 === RING_ROADS[0] ? mainRoad : sideRoad));
  }
  for (const s of roadSegments()) {
    const pts = [new THREE.Vector3(s.a[0], 0, s.a[1]), new THREE.Vector3(s.b[0], 0, s.b[1])];
    roads.add(new THREE.Mesh(ribbon(subdivide(pts, 20), s.w, 0.4), s.w > 10 ? mainRoad : sideRoad));
  }
  // Autoroute aérienne qui ondule autour du centre, sur pylônes
  {
    const pts = [];
    for (let i = 0; i <= 220; i++) {
      const a = (i / 220) * Math.PI * 2;
      const r = 265 + 30 * Math.sin(a * 3);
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
      if (nd < nearest.radius * 0.72) continue;
      // les parcs du sud restent aérés
      if (nearest.id === 'passions' && nd < 150 && R() < 0.55) continue;
      if (R() < 0.12) continue;

      const centerF = Math.max(0, 1 - r / 480);
      let h = 8 + Math.pow(R(), 2.2) * 55 + centerF * centerF * 120 * (0.4 + R());
      if (nd < nearest.radius * 1.7) h *= 0.55 + 0.6 * ((nd - nearest.radius * 0.72) / nearest.radius);
      if (nearest.id === 'experiences' && nd < 170) h *= 1.4;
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
      for (const id of ids) { const p = DISTRICT_LAYOUT[id]; if (Math.hypot(x - p.x, z - p.z) < p.radius * 0.7) ok = false; }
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

  // ── Quartiers : monuments, balises, hologrammes, zones cliquables
  const out = {};
  ids.forEach((id, i) => {
    const L = DISTRICT_LAYOUT[id];
    const info = districts.find(d => d.id === id);
    const g = new THREE.Group();
    g.position.set(L.x, 0, L.z);
    scene.add(g);
    const mats = [];
    const lm = (opts) => { const m = landmarkMaterial(L.color, opts); mats.push(m); return m; };
    const landmark = LANDMARKS[id](g, lm, L.color, updaters, R);

    // faisceau
    const beamMat = beamMaterial(L.color);
    const beamH = 520;
    const beamG = new THREE.CylinderGeometry(5, 9, beamH, 24, 1, true);
    beamG.translate(0, beamH / 2, 0);
    const beam = new THREE.Mesh(beamG, beamMat);
    g.add(beam);
    const beamOuter = new THREE.Mesh(new THREE.CylinderGeometry(16, 26, beamH * 0.6, 24, 1, true).translate(0, beamH * 0.3, 0), beamMaterial(L.color));
    beamOuter.material.uniforms.uIntensity.value = 0.35;
    g.add(beamOuter);

    // anneaux d'impulsion au sol
    const rings = [];
    for (let k = 0; k < 3; k++) {
      const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(L.color), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 96), rm);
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
    holo.position.y = landmark.top + 40;
    holo.renderOrder = 10;
    g.add(holo);

    // zone cliquable invisible, généreuse
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(L.radius * 0.8, L.radius * 0.8, landmark.top + 90, 12).translate(0, (landmark.top + 90) / 2, 0), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.districtId = id;
    g.add(hit);

    const state = { boost: 0, target: 0 };
    const phase = i * 0.7;
    updaters.push((t, dt, camera) => {
      state.boost += (state.target - state.boost) * Math.min(1, dt * 6);
      const b = state.boost;
      for (const m of mats) m.uniforms.uBoost.value = b;
      beamMat.uniforms.uIntensity.value = 0.8 + b * 1.4 + 0.15 * Math.sin(t * 2 + phase);
      groundMat.uniforms.uDistBoost.value[i] = b;
      rings.forEach((ring, k) => {
        const p = ((t * 0.35 + k / 3 + phase) % 1);
        const s = L.radius * (0.4 + p * 1.1);
        ring.scale.set(s, s, s);
        ring.material.opacity = (1 - p) * (0.55 + b * 0.4);
      });
      holo.position.y = landmark.top + 40 + Math.sin(t * 1.3 + phase) * 5;
      holo.material.rotation = Math.sin(t * 0.6 + phase) * 0.06;
      const hs = 46 * (1 + b * 0.25);
      holo.scale.set(hs, hs, 1);
      // l'hologramme s'efface quand le drone est tout proche
      if (camera) {
        const cd = camera.position.distanceTo(g.position);
        holo.material.opacity = THREE.MathUtils.smoothstep(cd, 180, 360) * 0.95;
      }
    });

    out[id] = {
      id,
      color: L.color,
      group: g,
      center: new THREE.Vector3(L.x, 0, L.z),
      top: new THREE.Vector3(L.x, landmark.top, L.z),
      labelAnchor: new THREE.Vector3(L.x, Math.min(landmark.top + 70, 190), L.z),
      focus: new THREE.Vector3(L.x, landmark.focusY ?? landmark.top * 0.45, L.z),
      viewDist: landmark.viewDist ?? 210,
      hit,
      setHighlight: (v) => { state.target = v; },
    };
  });

  return {
    districts: out,
    hitMeshes: Object.values(out).map(d => d.hit),
    update(t, dt, camera) {
      shared.uTime.value = t;
      for (const u of updaters) u(t, dt, camera);
    },
  };
}

// ─────────────────────────────────────────────────────────────────────
//  Monuments de chaque quartier
// ─────────────────────────────────────────────────────────────────────
const LANDMARKS = {
  // Tour-flèche centrale, anneaux de halo
  alternance(g, lm, color, updaters) {
    const prof = [];
    const H = 250;
    const pts = [[0, 0], [26, 0], [26, 14], [21, 18], [20, 80], [16, 90], [15, 150], [11, 160], [9, 210], [5, 230], [1.5, 250], [0, H + 50]];
    for (const [r, y] of pts) prof.push(new THREE.Vector2(r, y));
    const spire = new THREE.Mesh(new THREE.LatheGeometry(prof, 8), lm({ lines: 5 }));
    spire.rotation.y = Math.PI / 8;
    g.add(spire);
    // tours satellites
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const h = 90 + (k % 2) * 40;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(7, 10, h, 6).translate(0, h / 2, 0), lm({ lines: 4 }));
      t.position.set(Math.cos(a) * 50, 0, Math.sin(a) * 50);
      g.add(t);
      const br = new THREE.Mesh(new THREE.BoxGeometry(36, 2.2, 3), lm());
      br.position.set(Math.cos(a) * 32, h * 0.7, Math.sin(a) * 32);
      br.rotation.y = -a;
      g.add(br);
    }
    const halos = [];
    for (let k = 0; k < 3; k++) {
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const tor = new THREE.Mesh(new THREE.TorusGeometry(34 - k * 8, 0.7, 8, 96), m);
      tor.position.y = 120 + k * 45;
      tor.rotation.x = Math.PI / 2;
      g.add(tor);
      halos.push(tor);
    }
    updaters.push((t) => halos.forEach((h, k) => { h.rotation.x = Math.PI / 2 + Math.sin(t * 0.5 + k) * 0.18; h.rotation.y = Math.cos(t * 0.4 + k) * 0.18; }));
    return { top: H + 40, focusY: 120, viewDist: 300 };
  },

  // Campus : académie à gradins, dôme, bibliothèques
  etudes(g, lm, color, updaters) {
    for (let k = 0; k < 4; k++) {
      const w = 70 - k * 15;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 12, w * 0.7).translate(0, 6, 0), lm({ lines: 4 }));
      b.position.y = k * 12;
      g.add(b);
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lm());
    dome.position.y = 48;
    g.add(dome);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(22, 0.6, 6, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 70;
    g.add(ring);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(10, 34, 24).translate(0, 17, 0), lm({ lines: 3.4 }));
      slab.position.set(Math.cos(a) * 62, 0, Math.sin(a) * 62);
      slab.rotation.y = -a;
      g.add(slab);
    }
    updaters.push((t) => { ring.position.y = 70 + Math.sin(t) * 3; ring.rotation.z = t * 0.3; });
    return { top: 75, focusY: 35, viewDist: 190 };
  },

  // Quartier d'affaires : trois tours vrillées reliées par des passerelles
  experiences(g, lm) {
    const towers = [[0, 0, 190], [-38, 26, 150], [34, 30, 130]];
    for (const [x, z, h] of towers) {
      const seg = 14;
      for (let s = 0; s < seg; s++) {
        const sh = h / seg;
        const sz = 22 - s * 0.5;
        const b = new THREE.Mesh(new THREE.BoxGeometry(sz, sh * 0.96, sz).translate(0, sh / 2, 0), lm({ lines: 3.2 }));
        b.position.set(x, s * sh, z);
        b.rotation.y = s * 0.06;
        g.add(b);
      }
    }
    for (const [a, b, y] of [[0, 1, 90], [0, 2, 70], [1, 2, 110]]) {
      const A = towers[a], Bt = towers[b];
      const dx = Bt[0] - A[0], dz = Bt[1] - A[1];
      const len = Math.hypot(dx, dz);
      const br = new THREE.Mesh(new THREE.BoxGeometry(len, 3, 5), lm());
      br.position.set((A[0] + Bt[0]) / 2, y, (A[1] + Bt[1]) / 2);
      br.rotation.y = -Math.atan2(dz, dx);
      g.add(br);
    }
    return { top: 195, focusY: 95, viewDist: 250 };
  },

  // Hub technologique : dôme géodésique et anneaux en rotation
  competences(g, lm, color, updaters) {
    const domeMat = lm({ lines: 4 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(42, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    g.add(dome);
    const wire = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(44, 2)),
      new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending }),
    );
    g.add(wire);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(10, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.5), wireframe: true }));
    core.position.y = 78;
    g.add(core);
    const rings = [];
    for (let k = 0; k < 3; k++) {
      const gear = new THREE.Group();
      const tor = new THREE.Mesh(new THREE.TorusGeometry(56 + k * 12, 1.1, 6, 120), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8), transparent: true, blending: THREE.AdditiveBlending }));
      gear.add(tor);
      const teeth = 24 + k * 6;
      const tg = new THREE.BoxGeometry(3, 3, 4);
      const tm = new THREE.InstancedMesh(tg, tor.material, teeth);
      const m = new THREE.Matrix4();
      for (let j = 0; j < teeth; j++) {
        const a = (j / teeth) * Math.PI * 2;
        m.compose(new THREE.Vector3(Math.cos(a) * (56 + k * 12), Math.sin(a) * (56 + k * 12), 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, a)), new THREE.Vector3(1, 1, 1));
        tm.setMatrixAt(j, m);
      }
      gear.add(tm);
      gear.position.y = 30 + k * 18;
      g.add(gear);
      rings.push(gear);
    }
    updaters.push((t) => {
      rings.forEach((r, k) => { r.rotation.x = Math.PI / 2 + Math.sin(t * 0.3 + k) * 0.25; r.rotation.z = t * (0.2 + k * 0.1) * (k % 2 ? -1 : 1); });
      core.rotation.y = t * 0.8; core.rotation.x = t * 0.5;
      core.position.y = 78 + Math.sin(t * 1.4) * 4;
    });
    return { top: 95, focusY: 35, viewDist: 230 };
  },

  // Stade + parc
  passions(g, lm, color, updaters) {
    const prof = [[40, 0], [62, 0], [62, 6], [70, 26], [66, 28], [46, 8], [40, 6]].map(([r, y]) => new THREE.Vector2(r, y));
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), lm({ lines: 3 }));
    bowl.scale.set(1, 1, 0.72);
    g.add(bowl);
    const field = new THREE.Mesh(new THREE.PlaneGeometry(70, 46), new THREE.MeshBasicMaterial({ color: new THREE.Color('#0d4d3a') }));
    field.rotation.x = -Math.PI / 2;
    field.position.y = 1.2;
    g.add(field);
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(64, 40)), new THREE.LineBasicMaterial({ color: new THREE.Color('#bfffe8') }));
    lines.rotation.x = -Math.PI / 2;
    lines.position.y = 1.4;
    g.add(lines);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(68, 0.8, 6, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending }));
    crown.rotation.x = Math.PI / 2;
    crown.scale.set(1, 0.72, 1);
    crown.position.y = 27;
    g.add(crown);
    // projecteurs
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 46).translate(0, 23, 0), lm());
      mast.position.set(Math.cos(a) * 78, 0, Math.sin(a) * 58);
      g.add(mast);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(3) }));
      lamp.position.set(Math.cos(a) * 78, 47, Math.sin(a) * 58);
      lamp.lookAt(0, 0, 0);
      g.add(lamp);
    }
    updaters.push((t) => { crown.material.opacity = 0.75 + 0.25 * Math.sin(t * 2); });
    return { top: 50, focusY: 15, viewDist: 200 };
  },

  // Port : jetées, navires, phare et globe holographique
  anglais(g, lm, color, updaters, R) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(6, 12, 110, 8).translate(0, 55, 0), lm({ lines: 5 }));
    g.add(tower);
    const globe = new THREE.Group();
    const sphere = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.SphereGeometry(28, 18, 12)),
      new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8), transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending }),
    );
    globe.add(sphere);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(26, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.25), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    globe.add(inner);
    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(40, 0.6, 6, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending }));
    orbitRing.rotation.x = Math.PI / 2.4;
    globe.add(orbitRing);
    globe.position.y = 150;
    g.add(globe);
    // jetées vers la mer (ouest)
    for (let k = -2; k <= 2; k++) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(120, 3, 7).translate(-60, 1.5, 0), lm({ lines: 2 }));
      pier.position.set(-40, 0, k * 34);
      g.add(pier);
    }
    // navires
    const ships = [];
    for (let k = 0; k < 6; k++) {
      const ship = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(34, 5, 9).translate(0, 2.5, 0), lm({ lines: 2 }));
      const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 7).translate(-6, 8, 0), lm({ lines: 2 }));
      ship.add(hull, deck);
      ship.position.set(-90 - R() * 150, 0, (k - 2.5) * 34 + 17);
      g.add(ship);
      ships.push({ ship, base: ship.position.x, ph: R() * 6 });
    }
    updaters.push((t) => {
      globe.rotation.y = t * 0.25;
      globe.position.y = 150 + Math.sin(t * 0.9) * 4;
      orbitRing.rotation.z = t * 0.6;
      ships.forEach(s => { s.ship.position.x = s.base + Math.sin(t * 0.1 + s.ph) * 25; s.ship.position.y = Math.sin(t * 1.2 + s.ph) * 0.6; });
    });
    return { top: 180, focusY: 80, viewDist: 250 };
  },
};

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
