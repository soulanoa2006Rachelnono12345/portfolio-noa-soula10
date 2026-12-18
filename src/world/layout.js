// Géographie de la ville : la même fonction décide de la terre, de l'eau,
// des routes et de l'emplacement des bâtiments (JS) et du rendu du sol (GLSL).

export const ISLAND_R = 540;

// Six quartiers disposés autour du centre (nord = z négatif).
export const DISTRICT_LAYOUT = {
  alternance:  { x: 0,    z: 0,    color: '#3d7bff', radius: 96 },
  etudes:      { x: 0,    z: -330, color: '#5fe9ff', radius: 96 },
  experiences: { x: 315,  z: -110, color: '#f2c14e', radius: 96 },
  competences: { x: 240,  z: 240,  color: '#3dff9a', radius: 96 },
  passions:    { x: -105, z: 285,  color: '#e05cff', radius: 96 },
  anglais:     { x: -365, z: -10,  color: '#ff4d6a', radius: 96 },
};

export const LAKES = [
  { x: -250, z: 380, r: 70 },
  { x: 150,  z: -300, r: 42 },
];

export const MOUNTAINS = { x: -330, z: -330 };

export function coastRadius(a) {
  return ISLAND_R + 38 * Math.sin(3 * a + 1.0) + 22 * Math.sin(7 * a + 2.0) + 10 * Math.sin(13 * a);
}

// Rivière qui part du lac principal et serpente jusqu'à la mer à l'ouest.
export function riverDist(x, z) {
  if (x > -170 || x < -620) return 1e9;
  const cz = 150 + 45 * Math.sin(x / 70) + (x + 170) * -0.35;
  return Math.abs(z - cz);
}

export function isWater(x, z) {
  const r = Math.hypot(x, z);
  const a = Math.atan2(z, x);
  if (r > coastRadius(a)) return true;
  for (const l of LAKES) if (Math.hypot(x - l.x, z - l.z) < l.r) return true;
  if (riverDist(x, z) < 13) return true;
  return false;
}

// Chaîne de caractères GLSL équivalente, injectée dans le shader du sol.
export const GLSL_LAYOUT = /* glsl */ `
float coastRadius(float a){
  return ${ISLAND_R.toFixed(1)} + 38.0*sin(3.0*a+1.0) + 22.0*sin(7.0*a+2.0) + 10.0*sin(13.0*a);
}
float riverDist(vec2 p){
  if (p.x > -170.0 || p.x < -620.0) return 1e9;
  float cz = 150.0 + 45.0*sin(p.x/70.0) + (p.x+170.0)*-0.35;
  return abs(p.y - cz);
}
// renvoie une distance signée approximative à l'eau (positive = terre)
float landField(vec2 p){
  float r = length(p);
  float a = atan(p.y, p.x);
  float d = coastRadius(a) - r;
  ${LAKES.map(l => `d = min(d, length(p - vec2(${l.x.toFixed(1)}, ${l.z.toFixed(1)})) - ${l.r.toFixed(1)});`).join('\n  ')}
  d = min(d, riverDist(p) - 13.0);
  return d;
}
`;

// Routes : périphériques + avenues radiales vers chaque quartier.
export const RING_ROADS = [150, 420];

export function roadSegments() {
  const segs = [];
  for (const [id, d] of Object.entries(DISTRICT_LAYOUT)) {
    if (id === 'alternance') continue;
    segs.push({ a: [0, 0], b: [d.x, d.z], w: 12 });
  }
  // liaisons entre quartiers voisins
  const order = ['etudes', 'experiences', 'competences', 'passions', 'anglais'];
  for (let i = 0; i < order.length; i++) {
    const A = DISTRICT_LAYOUT[order[i]], B = DISTRICT_LAYOUT[order[(i + 1) % order.length]];
    segs.push({ a: [A.x, A.z], b: [B.x, B.z], w: 8 });
  }
  return segs;
}

// Angle (vu du centre du quartier) de chaque route qui y arrive, et sa largeur.
export function districtLinks(id) {
  const L = DISTRICT_LAYOUT[id];
  const out = [];
  const near = (p) => Math.hypot(p[0] - L.x, p[1] - L.z) < 1;
  for (const s of roadSegments()) {
    let o = null;
    if (near(s.a)) o = s.b; else if (near(s.b)) o = s.a;
    if (id === 'alternance' && s.a[0] === 0 && s.a[1] === 0) o = s.b;
    if (!o) continue;
    out.push({ ang: Math.atan2(o[1] - L.z, o[0] - L.x), w: s.w, lane: s.w > 10 ? 2.6 : 1.9 });
  }
  return out;
}

// Points d'une route situés hors des quartiers (les routes s'arrêtent au boulevard de chaque quartier).
export function clipToDistricts(pts, inset = 4) {
  const runs = [];
  let cur = [];
  for (const p of pts) {
    let inside = false;
    for (const d of Object.values(DISTRICT_LAYOUT)) if (Math.hypot(p.x - d.x, p.z - d.z) < d.radius - inset) { inside = true; break; }
    if (inside) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(p);
  }
  if (cur.length > 1) runs.push(cur);
  return runs;
}

function distToSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

export function nearRoad(x, z, margin = 0) {
  const r = Math.hypot(x, z);
  for (const R of RING_ROADS) if (Math.abs(r - R) < 7 + margin) return true;
  for (const s of roadSegments()) if (distToSeg(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) < s.w / 2 + margin) return true;
  return false;
}

// Graine pseudo-aléatoire déterministe : la ville est identique à chaque visite.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
