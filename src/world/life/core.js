// Socle de la « ville vivante » : géométrie fusionnée, matériaux, trajectoires.
import * as THREE from 'three';
import { shared } from '../materials.js';

export const FOG_GLSL = /* glsl */ `
uniform vec3 uFogColor; uniform float uFogDensity;
vec3 applyFog(vec3 col, vec3 w){
  float d = distance(cameraPosition, w);
  float f = 1.0 - exp(-uFogDensity*uFogDensity*d*d);
  float low = exp(-max(w.y,0.0)*0.012) * 0.18;
  return mix(col, uFogColor, clamp(f + low*f*2.0, 0.0, 1.0));
}
// vue carte : une partie de la couleur propre des quartiers traverse la brume
float mapView(vec3 w){ return smoothstep(260.0, 760.0, distance(cameraPosition, w)); }
vec3 applyFogMap(vec3 col, vec3 w, float keep){ return mix(applyFog(col, w), col, keep * mapView(w)); }`;

// Éclairage nocturne commun : lune bleutée + ciel + liseré.
export const LIGHT_GLSL = /* glsl */ `
vec3 nightLight(vec3 albedo, vec3 n, vec3 w){
  vec3 L = normalize(vec3(-0.35,0.75,0.4));
  float ndl = max(dot(n, L), 0.0);
  float sky = n.y*0.5+0.5;
  vec3 amb = mix(vec3(0.10,0.11,0.18), vec3(0.26,0.32,0.50), sky);
  vec3 V = normalize(cameraPosition - w);
  float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0);
  return albedo * (amb + vec3(0.78,0.84,1.0)*ndl*0.85) + albedo*rim*0.35 + vec3(0.05,0.10,0.22)*rim;
}`;

const _c = new THREE.Color();
const toColor = (c) => (c instanceof THREE.Color ? c : _c.set(c));

// ── Décor statique : toutes les pièces d'un quartier fusionnées en un seul maillage.
//    Chaque sommet porte sa couleur et son intensité lumineuse (néons, lampes).
export class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.e = []; }
  add(geo, matrix, color, emit = 0, blink = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal;
    const col = toColor(color);
    const r = col.r, gg = col.g, b = col.b;
    for (let i = 0; i < P.count; i++) {
      this.p.push(P.getX(i), P.getY(i), P.getZ(i));
      this.n.push(N.getX(i), N.getY(i), N.getZ(i));
      this.c.push(r, gg, b);
      this.e.push(emit, blink);
    }
    g.dispose();
    return this;
  }
  // boîte posée au sol (y = base), tournée autour de l'axe vertical
  box(x, y, z, w, h, d, color, { emit = 0, blink = 0, rot = 0, rx = 0, rz = 0 } = {}) {
    return this.add(BOX, mat4(x, y + h / 2, z, rot, w, h, d, rx, rz), color, emit, blink);
  }
  cyl(x, y, z, r, h, color, { seg = 10, rTop = null, emit = 0, blink = 0, rot = 0, rx = 0, rz = 0 } = {}) {
    const g = new THREE.CylinderGeometry(rTop ?? r, r, 1, seg);
    this.add(g, mat4(x, y + h / 2, z, rot, 1, h, 1, rx, rz), color, emit, blink);
    g.dispose();
    return this;
  }
  geo(g, x, y, z, color, { rot = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, emit = 0, blink = 0 } = {}) {
    return this.add(g, mat4(x, y, z, rot, sx, sy, sz, rx, rz), color, emit, blink);
  }
  mesh(material = propMaterial()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aEmit', new THREE.Float32BufferAttribute(this.e, 2));
    g.computeBoundingSphere();
    return new THREE.Mesh(g, material);
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function mat4(x, y, z, rot = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  _e.set(rx, rot, rz, 'YXZ');
  return new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e), _s.set(sx, sy, sz));
}

let _propMat = null;
export function propMaterial() {
  if (_propMat) return _propMat;
  _propMat = new THREE.ShaderMaterial({
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      attribute vec2 aEmit; varying vec3 vCol; varying vec2 vEmit; varying vec3 vN; varying vec3 vW;
      void main(){
        mat4 M = modelMatrix;
        #ifdef USE_INSTANCING
          M = modelMatrix * instanceMatrix;
        #endif
        vCol = color; vEmit = aEmit;
        vN = normalize(mat3(M) * normal);
        vec4 w = M * vec4(position, 1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec3 vCol; varying vec2 vEmit; varying vec3 vN; varying vec3 vW;
      ${FOG_GLSL}
      ${LIGHT_GLSL}
      void main(){
        vec3 n = normalize(vN);
        vec3 col = nightLight(vCol, n, vW);
        float blink = vEmit.y > 0.0 ? 0.55 + 0.45*sin(uTime*vEmit.y + vW.x*0.37 + vW.z*0.21) : 1.0;
        col += vCol * vEmit.x * blink;
        gl_FragColor = vec4(applyFogMap(col * (1.0 + 0.5*mapView(vW)), vW, 0.4), 1.0);
      }`,
    vertexColors: true,
  });
  return _propMat;
}

// Matériau d'affichage (enseignes, écrans) : texture lumineuse, sans éclairage.
export function screenMaterial(map, { gain = 1.25, transparent = false, side = THREE.FrontSide } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, map: { value: map }, uGain: { value: gain } },
    transparent, side, depthWrite: !transparent,
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vW;
      void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `uniform sampler2D map; uniform float uGain; varying vec2 vUv; varying vec3 vW;
      ${FOG_GLSL}
      void main(){ vec4 t = texture2D(map, vUv); if (t.a < 0.02) discard;
        vec3 c = pow(t.rgb, vec3(2.2)) * uGain;
        gl_FragColor = vec4(applyFog(c, vW), t.a); }`,
  });
}

// ── Façades vitrées (montants, vitrage, intérieur éclairé)
//    Une boîte = 5 faces ; les paramètres de style sont portés par les sommets.
export class FacadeBatch {
  constructor() { this.p = []; this.n = []; this.l = []; this.s = []; this.fr = []; this.gl = []; this.li = []; this.cell = []; }
  box(cx, y0, cz, w, h, d, { frame = '#e8f2ff', glass = '#0a2a6a', light = '#cfe8ff', cell = [3, 3.6], rot = 0, lit = 0.7 } = {}) {
    const hw = w / 2, hd = d / 2, c = Math.cos(rot), s = Math.sin(rot);
    const F = new THREE.Color(frame), G = new THREE.Color(glass), L = new THREE.Color(light);
    const faces = [
      [[1, 0, 0], [[hw, 0, hd], [hw, 0, -hd], [hw, h, -hd], [hw, h, hd]]],
      [[-1, 0, 0], [[-hw, 0, -hd], [-hw, 0, hd], [-hw, h, hd], [-hw, h, -hd]]],
      [[0, 0, 1], [[-hw, 0, hd], [hw, 0, hd], [hw, h, hd], [-hw, h, hd]]],
      [[0, 0, -1], [[hw, 0, -hd], [-hw, 0, -hd], [-hw, h, -hd], [hw, h, -hd]]],
      [[0, 1, 0], [[-hw, h, hd], [hw, h, hd], [hw, h, -hd], [-hw, h, -hd]]],
    ];
    for (const [nrm, quad] of faces) {
      const tri = [quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]];
      for (const [x, y, z] of tri) {
        this.p.push(cx + x * c + z * s, y0 + y, cz - x * s + z * c);
        this.n.push(nrm[0] * c + nrm[2] * s, nrm[1], -nrm[0] * s + nrm[2] * c);
        this.l.push(x, y, z); this.s.push(w, h, d);
        this.fr.push(F.r, F.g, F.b); this.gl.push(G.r, G.g, G.b); this.li.push(L.r, L.g, L.b, lit);
        this.cell.push(cell[0], cell[1]);
      }
    }
    return this;
  }
  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aLocal', new THREE.Float32BufferAttribute(this.l, 3));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(this.s, 3));
    g.setAttribute('aFrame', new THREE.Float32BufferAttribute(this.fr, 3));
    g.setAttribute('aGlass', new THREE.Float32BufferAttribute(this.gl, 3));
    g.setAttribute('aLight', new THREE.Float32BufferAttribute(this.li, 4));
    g.setAttribute('aCell', new THREE.Float32BufferAttribute(this.cell, 2));
    g.computeBoundingSphere();
    return new THREE.Mesh(g, facadeMaterial());
  }
}
let _facadeMat = null;
function facadeMaterial() {
  if (_facadeMat) return _facadeMat;
  _facadeMat = new THREE.ShaderMaterial({
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      attribute vec3 aLocal, aSize, aFrame, aGlass; attribute vec4 aLight; attribute vec2 aCell;
      varying vec3 vL, vS, vF, vG, vN, vW; varying vec4 vLi; varying vec2 vCell;
      void main(){ vL=aLocal; vS=aSize; vF=aFrame; vG=aGlass; vLi=aLight; vCell=aCell; vN=normalize(mat3(modelMatrix)*normal);
        vec4 w = modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec3 vL, vS, vF, vG, vN, vW; varying vec4 vLi; varying vec2 vCell;
      ${FOG_GLSL}
      float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
      void main(){
        vec3 n = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        vec3 col;
        if (n.y > 0.5) {
          float e = min(vS.x*0.5-abs(vL.x), vS.z*0.5-abs(vL.z));
          col = vF*0.10 + vF*(1.0-smoothstep(0.0,0.5,e))*0.9;
        } else {
          bool sx = abs(dot(n, vec3(1,0,0))) > 0.5 && abs(vS.x - vS.z) >= 0.0;
          float u = abs(vL.x) > vS.x*0.5-0.01 ? vL.z : vL.x;
          float hw = (abs(vL.x) > vS.x*0.5-0.01 ? vS.z : vS.x) * 0.5;
          vec2 cell = vec2((u+hw)/vCell.x, vL.y/vCell.y);
          vec2 f = fract(cell), id = floor(cell);
          float mull = max(step(f.x, 0.07), step(f.y, 0.08));
          float edge = 1.0 - smoothstep(0.0, 0.35, hw-abs(u));
          float top = 1.0 - smoothstep(0.0, 0.6, vS.y - vL.y);
          // graine arrondie : les varyings interpolés ne doivent pas faire scintiller la cellule
          float r = h12(id + floor(vec2(vS.x, vS.y*3.1) + 0.5));
          float lit = step(1.0 - floor(vLi.w*50.0 + 0.5)/50.0, r);
          // vitrage : reflet du ciel + intérieur éclairé (dalles lumineuses au plafond)
          float fr = pow(1.0 - max(dot(n, V), 0.0), 2.5);
          vec3 inside = vLi.rgb * (0.22 + 0.78*smoothstep(0.6, 0.95, f.y)) * lit;
          float sky = smoothstep(-0.2, 1.0, f.y) * 0.5 + 0.5;
          vec3 glass = vG*(0.45 + 0.35*sky) + inside*0.42 + vec3(0.25,0.4,0.7)*fr*0.7;
          col = mix(glass, vF*0.5, mull);
          col += vF * (edge*0.9 + top*0.8);
          col = mix(col, vF*0.45, step(vL.y, 0.6));
        }
        gl_FragColor = vec4(applyFogMap(col, vW, 0.4), 1.0);
      }`,
  });
  return _facadeMat;
}

// ── Trajectoires : polyligne échantillonnée par abscisse curviligne
export class Path {
  constructor(pts, { closed = false, smooth = 0 } = {}) {
    let P = pts.map(p => [p[0], p[1]]);
    if (smooth > 0 && P.length > 2) {
      const curve = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], 0, p[1])), closed, 'centripetal');
      const n = Math.max(8, Math.round(curve.getLength() / smooth));
      P = curve.getSpacedPoints(n).map(v => [v.x, v.z]);
      if (closed) P.pop();
    }
    if (closed) P.push([P[0][0], P[0][1]]);
    this.pts = P;
    this.cum = [0];
    for (let i = 1; i < P.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    this.length = this.cum[this.cum.length - 1];
    this.closed = closed;
    this._i = 1;
  }
  sample(s, out) {
    const L = this.length, P = this.pts, C = this.cum;
    if (this.closed) s = ((s % L) + L) % L; else s = Math.max(0, Math.min(L, s));
    let i = this._i;
    if (i >= C.length || C[i - 1] > s) i = 1;
    while (i < C.length - 1 && C[i] < s) i++;
    this._i = i;
    const a = P[i - 1], b = P[i];
    const seg = C[i] - C[i - 1] || 1;
    const u = (s - C[i - 1]) / seg;
    out.x = a[0] + (b[0] - a[0]) * u;
    out.z = a[1] + (b[1] - a[1]) * u;
    out.rot = Math.atan2(b[0] - a[0], b[1] - a[1]);
    return out;
  }
  // décalage latéral (voie, trottoir)
  offset(d) {
    const P = this.pts, out = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1];
      if (this.closed && (i === 0 || i === P.length - 1)) { const a2 = P[P.length - 2], b2 = P[1]; dx = b2[0] - a2[0]; dz = b2[1] - a2[1]; }
      const l = Math.hypot(dx, dz) || 1;
      out.push([P[i][0] - dz / l * d, P[i][1] + dx / l * d]);
    }
    if (this.closed) out.pop();
    return new Path(out, { closed: this.closed });
  }
}

// ── Emploi du temps cyclique d'un acteur (piéton ou véhicule).
//    Étapes : move (vitesse constante, freinage, accélération, marche arrière),
//    wait (immobile, animation choisie), hide (à l'intérieur d'un bâtiment, hors champ).
export class Route {
  constructor(legs, offset = 0) {
    this.legs = legs;
    for (const l of legs) {
      if (l.type === 'move') {
        const len = l.path.length * (l.to ?? 1) - l.path.length * (l.from ?? 0);
        l.len = len; l.s0 = l.path.length * (l.from ?? 0);
        l.dur = l.ease === 'out' || l.ease === 'in' ? (2 * len) / l.v : l.ease === 'inout' ? (1.5 * len) / l.v : len / l.v;
      }
    }
    this.period = legs.reduce((a, l) => a + l.dur, 0);
    this.offset = offset;
    this.dist = 0;
  }
  sample(t, o) {
    let tt = ((t + this.offset) % this.period + this.period) % this.period;
    let walked = 0;
    for (const l of this.legs) {
      if (tt < l.dur || l === this.legs[this.legs.length - 1]) {
        const u = Math.min(1, tt / l.dur);
        o.visible = l.type !== 'hide';
        o.anim = l.anim ?? (l.type === 'move' ? 1 : 0);
        o.brake = 0;
        o.scale = 1;
        if (l.type === 'move') {
          let k;
          if (l.ease === 'out') { k = 1 - (1 - u) * (1 - u); o.brake = 1; }
          else if (l.ease === 'in') k = u * u;
          else if (l.ease === 'inout') { k = u * u * (3 - 2 * u); o.brake = u > 0.5 ? 1 : 0; }
          else k = u;
          const s = l.s0 + l.len * k;
          l.path.sample(s, o);
          if (l.reverse) o.rot += Math.PI;
          o.dist = walked + l.len * k;
          if (l.fadeIn) o.scale = Math.min(o.scale, Math.min(1, (l.len * k) / l.fadeIn));
          if (l.fadeOut) o.scale = Math.min(o.scale, Math.min(1, (l.len * (1 - k)) / l.fadeOut));
        } else {
          o.x = l.at[0]; o.z = l.at[1]; o.rot = l.at[2] ?? o.rot ?? 0;
          o.dist = walked;
        }
        o.leg = l;
        o.u = u;
        return o;
      }
      tt -= l.dur;
      if (l.type === 'move') walked += l.len;
    }
    return o;
  }
}

export const lerp = (a, b, t) => a + (b - a) * t;
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
