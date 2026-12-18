// Véhicules low-poly instanciés (berline, sportive, SUV, navette) + avion.
import * as THREE from 'three';
import { shared } from '../materials.js';
import { FOG_GLSL, LIGHT_GLSL, Batch } from './core.js';

// Parties : 0 carrosserie, 1 vitres, 2 pneus, 3 phares, 4 feux arrière, 5 garnitures, 6 jantes, 7 toit
function assemble(parts) {
  const pos = [], nrm = [], part = [];
  for (const [g, id] of parts) {
    const n = g.index ? g.toNonIndexed() : g;
    n.computeVertexNormals();
    const P = n.attributes.position, N = n.attributes.normal;
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nrm.push(N.getX(i), N.getY(i), N.getZ(i)); part.push(id); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  return g;
}

// profil latéral (x = vers l'avant, y = hauteur) extrudé sur la largeur, orienté vers +z
function extrude(profile, width, bevel = 0.18) {
  const sh = new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2);
  return g;
}
const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

function wheels(parts, { r, w, x, zf, zr }) {
  for (const sx of [-1, 1]) for (const z of [zf, zr]) {
    parts.push([new THREE.CylinderGeometry(r, r, w, 9).rotateZ(Math.PI / 2).translate(sx * x, r, z), 2]);
    parts.push([new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.08, 7).rotateZ(Math.PI / 2).translate(sx * (x + w / 2), r, z), 6]);
  }
}

const TYPES = {
  sedan() {
    const p = [];
    p.push([extrude([[-4.5, 0.55], [4.5, 0.55], [4.6, 1.3], [2.3, 1.72], [-3.5, 1.8], [-4.5, 1.5]], 3.7), 0]);
    p.push([extrude([[2.15, 1.7], [0.6, 2.72], [-2.1, 2.75], [-3.45, 1.78]], 3.3, 0.12), 1]);
    p.push([boxAt(3.0, 0.1, 2.6, 0, 2.78, -0.7), 7]);
    p.push([boxAt(3.75, 0.35, 8.9, 0, 0.55, 0), 5]);
    wheels(p, { r: 0.78, w: 0.6, x: 1.6, zf: 2.85, zr: -2.85 });
    for (const sx of [-1, 1]) { p.push([boxAt(0.95, 0.26, 0.2, sx * 1.25, 1.2, 4.56), 3]); p.push([boxAt(0.95, 0.24, 0.2, sx * 1.25, 1.35, -4.52), 4]); }
    return assemble(p);
  },
  sport() {
    const p = [];
    p.push([extrude([[-4.6, 0.45], [4.6, 0.45], [4.75, 0.95], [2.0, 1.32], [-4.0, 1.45], [-4.6, 1.2]], 3.9), 0]);
    p.push([extrude([[1.7, 1.3], [0.1, 2.12], [-1.5, 2.14], [-3.6, 1.42]], 3.3, 0.12), 1]);
    p.push([boxAt(3.95, 0.3, 9.1, 0, 0.45, 0), 5]);
    p.push([boxAt(3.6, 0.12, 0.9, 0, 1.6, -4.2), 5]);
    wheels(p, { r: 0.74, w: 0.7, x: 1.65, zf: 2.95, zr: -2.85 });
    for (const sx of [-1, 1]) { p.push([boxAt(1.1, 0.18, 0.2, sx * 1.3, 0.88, 4.68), 3]); p.push([boxAt(1.4, 0.16, 0.2, sx * 1.1, 1.18, -4.6), 4]); }
    return assemble(p);
  },
  suv() {
    const p = [];
    p.push([extrude([[-4.4, 0.8], [4.4, 0.8], [4.5, 1.8], [2.5, 2.15], [-4.4, 2.2]], 3.9), 0]);
    p.push([extrude([[2.4, 2.12], [1.3, 3.2], [-4.25, 3.22], [-4.35, 2.18]], 3.5, 0.12), 1]);
    p.push([boxAt(3.6, 0.12, 4.9, 0, 3.26, -1.4), 7]);
    p.push([boxAt(3.95, 0.45, 8.7, 0, 0.75, 0), 5]);
    wheels(p, { r: 0.92, w: 0.7, x: 1.65, zf: 2.8, zr: -2.8 });
    for (const sx of [-1, 1]) { p.push([boxAt(1.0, 0.28, 0.2, sx * 1.3, 1.6, 4.5), 3]); p.push([boxAt(0.5, 0.7, 0.2, sx * 1.6, 1.9, -4.45), 4]); }
    return assemble(p);
  },
  bus() {
    const p = [];
    p.push([extrude([[-7, 0.7], [7, 0.7], [7.1, 3.8], [6.6, 4.3], [-7, 4.3]], 3.9), 0]);
    p.push([boxAt(4.0, 1.3, 12.6, 0, 3.0, -0.4), 1]);
    p.push([boxAt(3.6, 1.6, 0.2, 0, 2.6, 7.05), 1]);
    p.push([boxAt(3.4, 0.2, 9, 0, 4.42, 0), 7]);
    wheels(p, { r: 0.85, w: 0.7, x: 1.7, zf: 4.6, zr: -4.6 });
    for (const sx of [-1, 1]) { p.push([boxAt(0.8, 0.3, 0.2, sx * 1.4, 1.2, 7.1), 3]); p.push([boxAt(0.5, 0.8, 0.2, sx * 1.6, 1.6, -7.05), 4]); }
    return assemble(p);
  },
};

const VERT = /* glsl */ `
attribute float aPart; attribute vec3 aColor; attribute float aBrake;
varying vec3 vCol; varying vec3 vN; varying vec3 vW; varying float vPart; varying float vBrake;
void main(){
  vPart = aPart; vBrake = aBrake; vCol = aColor;
  mat4 M = modelMatrix * instanceMatrix;
  vN = normalize(mat3(M) * normal);
  vec4 w = M * vec4(position, 1.0); vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = /* glsl */ `
uniform float uTime; varying vec3 vCol; varying vec3 vN; varying vec3 vW; varying float vPart; varying float vBrake;
${FOG_GLSL}
${LIGHT_GLSL}
bool is(float p, float id){ return abs(p - id) < 0.5; }
void main(){
  vec3 n = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  float fr = pow(1.0 - max(dot(n, V), 0.0), 2.0);
  vec3 col;
  if (is(vPart,0.) || is(vPart,7.)) {
    vec3 R = reflect(-V, n);
    float spec = pow(max(dot(R, normalize(vec3(-0.35,0.75,0.4))), 0.0), 24.0);
    col = nightLight(vCol, n, vW) * 1.1 + vec3(0.35,0.5,0.8)*fr*0.5 + spec*0.6;
    if (is(vPart,7.)) col *= 0.75;
  } else if (is(vPart,1.)) col = vec3(0.02,0.05,0.12) + vec3(0.25,0.45,0.85)*fr*0.9 + vec3(0.04,0.08,0.16)*max(n.y,0.0);
  else if (is(vPart,2.)) col = vec3(0.025);
  else if (is(vPart,3.)) col = vec3(2.4,2.3,2.0);
  else if (is(vPart,4.)) col = vec3(1.4,0.06,0.08) * (1.0 + vBrake*1.8);
  else if (is(vPart,6.)) col = vec3(0.55,0.6,0.7);
  else col = vec3(0.03,0.035,0.05) + vec3(0.1,0.15,0.25)*fr;
  gl_FragColor = vec4(applyFog(col, vW), 1.0);
}`;

export class Vehicles {
  constructor() { this.specs = { sedan: [], sport: [], suv: [], bus: [] }; }
  add(type, spec) { this.specs[type].push(spec); return spec; }
  build(scene) {
    this.groups = [];
    const mat = new THREE.ShaderMaterial({ uniforms: { ...shared }, vertexShader: VERT, fragmentShader: FRAG });
    for (const [type, specs] of Object.entries(this.specs)) {
      if (!specs.length) continue;
      const list = [...specs.filter(s => s.route), ...specs.filter(s => !s.route)];
      const N = list.length;
      const geo = TYPES[type]();
      const mesh = new THREE.InstancedMesh(geo, mat, N);
      mesh.frustumCulled = false;
      const color = new Float32Array(N * 3), brake = new Float32Array(N);
      const c = new THREE.Color();
      list.forEach((s, i) => {
        c.set(s.color).toArray(color, i * 3);
        if (!s.route) write(mesh.instanceMatrix.array, i, s.x, s.z, s.rot ?? 0, 1);
      });
      geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(color, 3));
      const ba = new THREE.InstancedBufferAttribute(brake, 1);
      ba.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aBrake', ba);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(mesh);
      const nDyn = list.filter(s => s.route).length;
      this.groups.push({ mesh, list, nDyn, brake: ba });
    }
    this.o = {};
    this.update(0, null);
  }
  update(t, active) {
    const o = this.o;
    for (const G of this.groups) {
      if (!G.nDyn) continue;
      const a = G.mesh.instanceMatrix.array, br = G.brake.array;
      for (let i = 0; i < G.nDyn; i++) {
        const s = G.list[i];
        if (active && !active[s.district]) continue;
        s.route.sample(t, o);
        write(a, i, s.ox + o.x, s.oz + o.z, o.rot, o.visible ? o.scale : 0);
        br[i] = o.brake || (o.leg.type === 'wait' ? 1 : 0);
      }
      G.mesh.instanceMatrix.clearUpdateRanges();
      G.mesh.instanceMatrix.addUpdateRange(0, G.nDyn * 16);
      G.mesh.instanceMatrix.needsUpdate = true;
      G.brake.clearUpdateRanges();
      G.brake.addUpdateRange(0, G.nDyn);
      G.brake.needsUpdate = true;
    }
  }
}
function write(a, i, x, z, rot, k) {
  k *= 1.15; // à l'échelle des habitants
  const c = Math.cos(rot) * k, s = Math.sin(rot) * k, o = i * 16;
  a[o] = c; a[o + 1] = 0; a[o + 2] = -s; a[o + 3] = 0;
  a[o + 4] = 0; a[o + 5] = k; a[o + 6] = 0; a[o + 7] = 0;
  a[o + 8] = s; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0;
  a[o + 12] = x; a[o + 13] = 0.32; a[o + 14] = z; a[o + 15] = 1;
}

// Avion de ligne low-poly (orienté vers +z), feux de navigation clignotants.
export function airplane(colors = { body: '#f4f6fb', stripe: '#b56bff', tail: '#3de2d0' }) {
  const B = new Batch();
  B.geo(new THREE.CylinderGeometry(1.5, 1.5, 22, 10).rotateX(Math.PI / 2), 0, 0, 0, colors.body);
  B.geo(new THREE.ConeGeometry(1.5, 4, 10).rotateX(Math.PI / 2), 0, 0, 13, colors.body);
  B.geo(new THREE.ConeGeometry(1.5, 6, 10).rotateX(-Math.PI / 2), 0, 0.3, -14, colors.body);
  B.box(0, -0.3, 0, 3.08, 0.5, 20, colors.stripe, { emit: 0.4 });
  // ailes en flèche
  for (const sx of [-1, 1]) {
    const wing = new THREE.BoxGeometry(13, 0.35, 4.2);
    B.geo(wing, sx * 7.5, -0.4, 0.5, colors.body, { rot: sx * 0.32 });
    B.geo(new THREE.CylinderGeometry(0.75, 0.75, 3.4, 8).rotateX(Math.PI / 2), sx * 5.2, -1.3, 2.2, '#9aa3b5');
    B.box(sx * 14.0, -0.6, -2.0, 0.5, 0.5, 0.5, sx < 0 ? '#ff2a3a' : '#2aff6a', { emit: 3, blink: 9 });
    B.geo(new THREE.BoxGeometry(4.8, 0.25, 2.2), sx * 2.8, 0.6, -14.2, colors.body, { rot: sx * 0.3 });
  }
  B.geo(new THREE.BoxGeometry(0.35, 5, 3.2), 0, 2.7, -14.2, colors.tail, { rx: -0.35, emit: 0.5 });
  B.box(0, 0.6, 7.5, 3.0, 0.4, 2.0, '#16224a');
  B.box(0, 4.8, -15.5, 0.4, 0.4, 0.4, '#ffffff', { emit: 6, blink: 12 });
  return B.mesh();
}
