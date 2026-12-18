// Personnages low-poly : tous les habitants de la ville en un seul appel de rendu.
// Les membres sont animés dans le shader (aucun squelette, aucun calcul CPU par membre).
import * as THREE from 'three';
import { shared } from '../materials.js';
import { FOG_GLSL, LIGHT_GLSL } from './core.js';

// Animations disponibles
export const ANIM = {
  idle: 0, walk: 1, run: 2, cheer: 3, clap: 4, talk: 5, sit: 6, read: 7, lounge: 8,
  press: 9, jacks: 10, squat: 11, pullup: 12, browse: 13, speak: 14, wave: 15, point: 16,
};
export const FLAG = { tie: 1, book: 2, sneakers: 4 };

// Parties du corps : 0 buste, 1 tête, 2 cheveux, 3/4 jambes, 5/6 bras, 7 livre, 8 cravate,
// 9/10 chaussures, 11/12 mains, 13 plastron de chemise
function personGeometry() {
  const pos = [], nrm = [], part = [];
  const box = (x0, y0, z0, x1, y1, z1, id) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed();
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nrm.push(N.getX(i), N.getY(i), N.getZ(i)); part.push(id); }
  };
  box(-0.49, 0.22, -0.23, -0.06, 1.98, 0.23, 3);   // jambe G
  box(0.06, 0.22, -0.23, 0.49, 1.98, 0.23, 4);     // jambe D
  box(-0.5, 0, -0.26, -0.05, 0.24, 0.36, 9);       // chaussure G
  box(0.05, 0, -0.26, 0.5, 0.24, 0.36, 10);        // chaussure D
  box(-0.58, 1.9, -0.31, 0.58, 3.42, 0.31, 0);     // buste
  box(-0.17, 3.38, -0.17, 0.17, 3.56, 0.17, 1);    // cou
  box(-0.31, 3.52, -0.31, 0.31, 4.18, 0.33, 1);    // tête
  box(-0.34, 3.98, -0.36, 0.34, 4.32, 0.34, 2);    // cheveux
  box(-0.34, 3.6, -0.36, 0.34, 4.05, -0.22, 2);    // nuque
  box(-0.9, 2.05, -0.16, -0.6, 3.4, 0.16, 5);      // bras G
  box(0.6, 2.05, -0.16, 0.9, 3.4, 0.16, 6);        // bras D
  box(-0.88, 1.74, -0.13, -0.62, 2.07, 0.13, 11);  // main G
  box(0.62, 1.74, -0.13, 0.88, 2.07, 0.13, 12);    // main D
  box(-0.2, 2.62, 0.3, 0.2, 3.4, 0.33, 13);        // plastron
  box(-0.07, 2.5, 0.33, 0.07, 3.33, 0.36, 8);      // cravate
  box(-0.42, 2.42, 0.92, 0.42, 2.98, 1.04, 7);     // livre
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  return g;
}

const VERT = /* glsl */ `
attribute float aPart;
attribute vec3 aShirt; attribute vec3 aPants; attribute vec3 aSkin; attribute vec3 aHair;
attribute vec4 aAnim; // mode, phase, vitesse d'animation, options
uniform float uTime;
varying vec3 vCol; varying vec3 vN; varying vec3 vW;

mat3 rX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 rZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
mat3 rY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
bool is(float p, float id){ return abs(p - id) < 0.5; }

void main(){
  float mode = aAnim.x;
  float ph = aAnim.y + uTime * aAnim.z;
  float flags = aAnim.w;
  mat4 M = modelMatrix * instanceMatrix;
  // niveau de détail : vu de très loin (carte), on garde le déplacement mais plus l'animation des membres
  bool far = distance(cameraPosition, (M * vec4(0.0, 2.0, 0.0, 1.0)).xyz) > 430.0;
  // pose : jambes (avant), écart des jambes, bras (avant), bras (écart), buste (penché), torsion, rebond
  float legL=0., legR=0., legS=0., armL=0., armR=0., rollL=0., rollR=0., lean=0., turn=0., bob=0.;
  float s = sin(ph);
  if (far) { if (mode > 5.5 && mode < 8.5) bob = -0.92; }
  else if (mode < 0.5) { armL = 0.05*sin(ph*0.5); armR = -armL; bob = 0.03*sin(ph*0.7); turn = 0.12*sin(ph*0.23); }
  else if (mode < 1.5) { legL = 0.55*s; legR = -legL; armL = -0.45*s; armR = -armL; bob = abs(cos(ph))*0.09; }
  else if (mode < 2.5) { legL = 0.95*s; legR = -legL; armL = 0.35-0.85*s; armR = 0.35+0.85*s; lean = 0.2; bob = abs(cos(ph))*0.28; }
  else if (mode < 3.5) { rollL = 2.55+0.3*sin(ph*2.0); rollR = 2.55+0.3*sin(ph*2.0+1.6); bob = max(0.0, sin(ph*1.3))*0.35; }
  else if (mode < 4.5) { armL = 1.25; armR = 1.25; float k = 0.5+0.5*sin(ph*7.0); rollL = -0.42+0.32*k; rollR = rollL; }
  else if (mode < 5.5) { armR = 0.45+0.4*sin(ph*1.3); armL = 0.12+0.12*sin(ph*0.9+1.0); turn = 0.18*sin(ph*0.4); }
  else if (mode < 6.5) { legL = 1.5; legR = 1.5; bob = -0.92; armL = 0.4; armR = 0.4; }
  else if (mode < 7.5) { legL = 1.5; legR = 1.5; bob = -0.92; armL = 1.08; armR = 1.08; rollL = -0.22; rollR = -0.22; lean = 0.1+0.04*sin(ph*0.3); }
  else if (mode < 8.5) { legL = 1.25; legR = 1.25; lean = -1.0; bob = -1.02; armL = 0.35; armR = 0.35; rollL = 0.15; rollR = 0.15;
                         if (mod(flags, 4.0) >= 2.0) { armL = 1.3; armR = 1.3; rollL = -0.2; rollR = -0.2; } }
  else if (mode < 9.5) { float k = 0.5+0.5*sin(ph*1.6); armL = 2.2+0.85*k; armR = armL; rollL = 0.25; rollR = 0.25; }
  else if (mode < 10.5) { float k = 0.5+0.5*sin(ph*2.2); rollL = 0.15+2.6*k; rollR = rollL; legS = 0.06+0.3*k; bob = abs(sin(ph*2.2))*0.3; }
  else if (mode < 11.5) { float k = 0.5+0.5*sin(ph*1.4); bob = -0.8*k; legL = 0.95*k; legR = legL; armL = 1.45*k; armR = armL; lean = 0.3*k; }
  else if (mode < 12.5) { armL = 3.14; armR = 3.14; rollL = 0.22; rollR = 0.22; bob = 0.85*(0.5+0.5*sin(ph*1.2)); legL = 0.18; legR = 0.1; }
  else if (mode < 13.5) { float k = smoothstep(0.3, 1.0, sin(ph*0.55)); armR = 0.15+0.75*k; lean = 0.12+0.06*k; turn = 0.25*sin(ph*0.21); armL = 0.05; }
  else if (mode < 14.5) { armR = 0.55+0.55*sin(ph*1.1); armL = 0.35+0.35*sin(ph*0.8+2.0); rollL = 0.2+0.15*sin(ph*0.6); lean = 0.05; turn = 0.15*sin(ph*0.3); }
  else if (mode < 15.5) { rollR = 2.7+0.35*sin(ph*6.0); armL = 0.05; }
  else { armR = 1.5+0.08*sin(ph*0.9); rollR = 0.1; turn = 0.1*sin(ph*0.4); }

  vec3 p = position; vec3 n = normal; float pt = aPart;
  // options : livre, cravate et plastron n'existent que si demandés
  bool hide = (is(pt,7.) && mod(flags,4.0) < 2.0) || ((is(pt,8.) || is(pt,13.)) && mod(flags,2.0) < 1.0);
  if (hide) p *= 0.0;
  vec3 hip = vec3(0., 1.98, 0.);
  if (far) { if (pt > 6.5) p *= 0.0; }
  else if (is(pt,3.) || is(pt,9.)) { vec3 pv = vec3(-0.27,1.98,0.); mat3 R = rZ(-legS)*rX(-legL); p = R*(p-pv)+pv; n = R*n; }
  else if (is(pt,4.) || is(pt,10.)) { vec3 pv = vec3(0.27,1.98,0.); mat3 R = rZ(legS)*rX(-legR); p = R*(p-pv)+pv; n = R*n; }
  else {
    if (is(pt,5.) || is(pt,11.)) { vec3 pv = vec3(-0.75,3.33,0.); mat3 R = rZ(-rollL)*rX(-armL); p = R*(p-pv)+pv; n = R*n; }
    if (is(pt,6.) || is(pt,12.)) { vec3 pv = vec3(0.75,3.33,0.); mat3 R = rZ(rollR)*rX(-armR); p = R*(p-pv)+pv; n = R*n; }
    // lean > 0 : buste penché en avant ; lean < 0 : allongé en arrière (transat)
    mat3 B = rY(turn)*rX(lean); p = B*(p-hip)+hip; n = B*n;
  }
  p.y += bob;

  vec3 col = aShirt;
  if (is(pt,1.) || is(pt,11.) || is(pt,12.)) col = aSkin;
  else if (is(pt,2.)) col = aHair;
  else if (is(pt,3.) || is(pt,4.)) col = aPants;
  else if (is(pt,9.) || is(pt,10.)) col = mod(flags, 8.0) >= 4.0 ? vec3(0.85) : vec3(0.05);
  else if (is(pt,7.)) col = vec3(0.9,0.85,0.7);
  else if (is(pt,8.)) col = vec3(0.55,0.05,0.08);
  else if (is(pt,13.)) col = vec3(0.92);
  vCol = col;
  vN = normalize(mat3(M) * n);
  vec4 w = M * vec4(p, 1.0); vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
uniform float uTime; varying vec3 vCol; varying vec3 vN; varying vec3 vW;
${FOG_GLSL}
${LIGHT_GLSL}
void main(){
  vec3 col = nightLight(vCol, normalize(vN), vW) * 1.15;
  gl_FragColor = vec4(applyFog(col, vW), 1.0);
}`;

// Palettes vestimentaires
export const WEAR = {
  casual: ['#f2f4f8', '#3fa9ff', '#e8443a', '#2b2f3a', '#ffd166', '#5fe9ff', '#9b7bff', '#ff7aa8', '#7be08a', '#f28c38'],
  pants: ['#26324d', '#1b1f2a', '#3a5a9a', '#5b6476', '#2e4466', '#c9b48a'],
  suit: ['#151b2b', '#20242e', '#2c3345', '#0f1320', '#3b3f48'],
  skin: ['#f1c9a5', '#e0ac85', '#c68863', '#9a6544', '#6e4630', '#f6d7bd'],
  hair: ['#1b120c', '#3b2416', '#6b4423', '#0d0d0f', '#a0683a', '#d9c08a', '#4a4a4a'],
  sport: ['#ff4fd8', '#5fe9ff', '#b56bff', '#ffffff', '#3dffb0', '#ff6b6b'],
};

export class People {
  constructor() { this.specs = []; this.dynamic = []; }
  // Ajoute un habitant. route : Route (mobile) ou null (immobile)
  add(spec) { this.specs.push(spec); return spec; }

  build(scene) {
    // les habitants mobiles en premier : seule cette plage est renvoyée au GPU à chaque image
    const list = [...this.specs.filter(s => s.route), ...this.specs.filter(s => !s.route)];
    const N = list.length;
    this.nDyn = list.findIndex(s => !s.route);
    if (this.nDyn < 0) this.nDyn = N;
    const geo = personGeometry();
    const mat = new THREE.ShaderMaterial({ uniforms: { ...shared }, vertexShader: VERT, fragmentShader: FRAG });
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, N));
    mesh.count = N;
    mesh.frustumCulled = false;
    const shirt = new Float32Array(N * 3), pants = new Float32Array(N * 3), skin = new Float32Array(N * 3), hair = new Float32Array(N * 3), anim = new Float32Array(N * 4);
    const c = new THREE.Color();
    list.forEach((s, i) => {
      c.set(s.shirt).toArray(shirt, i * 3);
      c.set(s.pants).toArray(pants, i * 3);
      c.set(s.skin).toArray(skin, i * 3);
      c.set(s.hair).toArray(hair, i * 3);
      anim.set([s.anim ?? 0, s.phase ?? 0, s.rate ?? 1, s.flags ?? 0], i * 4);
      if (!s.route) this._write(mesh.instanceMatrix.array, i, s.x, s.y ?? 0, s.z, s.rot ?? 0, s.scale ?? 1);
    });
    const ia = (arr, k) => new THREE.InstancedBufferAttribute(arr, k);
    geo.setAttribute('aShirt', ia(shirt, 3));
    geo.setAttribute('aPants', ia(pants, 3));
    geo.setAttribute('aSkin', ia(skin, 3));
    geo.setAttribute('aHair', ia(hair, 3));
    this.animAttr = ia(anim, 4);
    this.animAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aAnim', this.animAttr);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh = mesh;
    this.list = list;
    this.o = {};
    scene.add(mesh);
    this.update(0, null);
    return mesh;
  }

  _write(a, i, x, y, z, rot, k) {
    const c = Math.cos(rot) * k, s = Math.sin(rot) * k, o = i * 16;
    a[o] = c; a[o + 1] = 0; a[o + 2] = -s; a[o + 3] = 0;
    a[o + 4] = 0; a[o + 5] = k; a[o + 6] = 0; a[o + 7] = 0;
    a[o + 8] = s; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0;
    a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
  }

  // active(group) : ne recalcule que les quartiers visibles
  update(t, active) {
    if (!this.mesh || !this.nDyn) return;
    const a = this.mesh.instanceMatrix.array, an = this.animAttr.array, o = this.o;
    for (let i = 0; i < this.nDyn; i++) {
      const s = this.list[i];
      if (active && !active[s.district]) continue;
      s.route.sample(t, o);
      const k = o.visible ? (s.scale ?? 1) * (o.scale ?? 1) : 0;
      const ox = s.ox ?? 0, oz = s.oz ?? 0;
      this._write(a, i, ox + o.x, s.y ?? 0, oz + o.z, o.rot + (o.leg.turn ?? 0), k);
      const mode = o.anim;
      an[i * 4] = mode;
      if (mode === ANIM.walk || mode === ANIM.run) {
        // la foulée suit la distance parcourue : pas de pieds qui glissent
        an[i * 4 + 1] = (o.dist / (mode === ANIM.run ? 3.4 : 2.1)) * Math.PI + (s.phase ?? 0);
        an[i * 4 + 2] = 0;
      } else {
        an[i * 4 + 1] = s.phase ?? 0;
        an[i * 4 + 2] = s.rate ?? 1;
      }
    }
    this.mesh.instanceMatrix.clearUpdateRanges();
    this.mesh.instanceMatrix.addUpdateRange(0, this.nDyn * 16);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.animAttr.clearUpdateRanges();
    this.animAttr.addUpdateRange(0, this.nDyn * 4);
    this.animAttr.needsUpdate = true;
  }
}
