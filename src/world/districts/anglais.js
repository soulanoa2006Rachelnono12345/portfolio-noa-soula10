// Quartier 03 · ANGLAIS — sommet international fictif : grande scène, pupitre et micros,
// écrans géants, foule qui applaudit, drapeaux, colonnade monumentale.
// L'orateur est un personnage anonyme : aucune personnalité réelle n'est représentée.
import * as THREE from 'three';
import { ANIM, FLAG, Walk, Route, Path, pick } from './base.js';
import { signTexture, canvas, tex, FONT } from '../life/textures.js';
import { shared } from '../materials.js';
import { FOG_GLSL } from '../life/core.js';

const RED = '#e8243a', BLUE = '#1f3fbf', WHITE = '#eef2fa';
const DEG = Math.PI / 180;

export function build(D, ctx) {
  const { B } = D;
  const R = D.R;
  const SZ = -36; // avant-scène

  D.ground((A) => {
    A.circle(0, 0, 78, '#232838');
    A.rect(0, 8, 76, 58, '#2c3246');
    A.rect(0, 30, 7, 96, '#9a1426');                     // tapis rouge
    A.rect(0, 30, 7, 96, null, 0, '#ffd4da', 0.2);
    for (let z = -16; z < 36; z += 4) A.line([[-38, z], [38, z]], 'rgba(255,255,255,0.04)', 0.3);
    A.ellipse(0, SZ - 6, 40, 16, '#1b2030');
    A.rect(14, 12, 9, 7, '#3a4058');
  }, { edge: RED });

  // ── Scène, écrans géants, structure lumineuse
  B.box(0, 0, SZ - 6, 48, 2.4, 16, '#1b1f2e');
  B.box(0, 2.4, SZ + 1.9, 48, 0.25, 0.3, RED, { emit: 2 });
  for (let k = 0; k < 3; k++) B.box(0, k * 0.8, SZ + 2.6 + k * 1.1, 10, 0.8, 1.2, '#2a3048');
  B.box(0, 2.4, SZ - 13.6, 48, 26, 1.2, '#10131c');
  for (const sx of [-1, 1]) {
    B.box(sx * 25, 0, SZ - 6, 1.2, 30, 1.2, '#8a92a8');
    B.box(sx * 25, 30, SZ - 6, 2, 1, 2, WHITE, { emit: 1.2 });
  }
  B.box(0, 29.4, SZ - 6, 52, 1.2, 1.2, '#8a92a8');
  for (let i = 0; i < 9; i++) B.box(-20 + i * 5, 28.2, SZ - 5.4, 1.4, 1.2, 1.4, i % 2 ? '#bcd0ff' : '#ffffff', { emit: 3 });
  // écran central : retransmission « en direct » avec sous-titres anglais
  const lines = ['Welcome to the International Summit 2027', 'Together, we can build a better future', 'Thank you all for being here today', 'Let us speak one common language'];
  D.screen((g, t, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1a4a'); gr.addColorStop(1, '#1a0a1e');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // orateur stylisé (silhouette anonyme) derrière son pupitre
    g.fillStyle = '#0a0f22'; g.beginPath(); g.arc(w / 2, h * 0.36, h * 0.085, 0, 7); g.fill();
    g.fillRect(w / 2 - h * 0.15, h * 0.45, h * 0.3, h * 0.32);
    g.fillStyle = '#d9dee9'; g.fillRect(w / 2 - h * 0.18, h * 0.6, h * 0.36, h * 0.26);
    g.fillStyle = RED; g.fillRect(w / 2 - h * 0.18, h * 0.6, h * 0.36, h * 0.03);
    g.fillStyle = '#ffffff'; g.font = FONT(900, h * 0.07); g.textAlign = 'center';
    g.fillText('INTERNATIONAL SUMMIT 2027', w / 2, h * 0.13);
    g.textAlign = 'left';
    const live = 0.5 + 0.5 * Math.sin(t * 4);
    g.fillStyle = `rgba(232,36,58,${0.6 + 0.4 * live})`; g.fillRect(w * 0.04, h * 0.05, h * 0.2, h * 0.08);
    g.fillStyle = '#fff'; g.font = FONT(800, h * 0.05); g.fillText('LIVE', w * 0.04 + h * 0.035, h * 0.108);
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, h * 0.86, w, h * 0.14);
    g.fillStyle = '#ffffff'; g.font = FONT(600, h * 0.052); g.textAlign = 'center';
    g.fillText(lines[Math.floor(t / 5) % lines.length], w / 2, h * 0.945);
    g.textAlign = 'left';
  }, 1024, 576, 0, 15.6, SZ - 12.9, 32, 18, 0, { fps: 5 });
  // écrans latéraux
  const side = (sx) => D.screen((g, t, w, h) => {
    g.fillStyle = '#081232'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 2;
    for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, i * h / 12); g.lineTo(w, i * h / 12); g.stroke(); }
    // carte du monde en points
    for (let i = 0; i < 160; i++) {
      const x = (i * 97) % w, y = h * 0.25 + ((i * 53) % (h * 0.4));
      const on = Math.sin(i * 1.7 + t * 2) > 0.6;
      g.fillStyle = on ? '#ff4d6a' : 'rgba(150,180,255,0.55)'; g.fillRect(x, y, 6, 6);
    }
    g.fillStyle = '#ffffff'; g.font = FONT(900, 46); g.textAlign = 'center';
    g.fillText(sx < 0 ? 'ENGLISH' : 'SPEECH', w / 2, h * 0.14);
    g.font = FONT(600, 30); g.fillStyle = '#ffd4da';
    g.fillText(sx < 0 ? 'Live translation' : 'Q & A · 2027', w / 2, h * 0.86);
    g.textAlign = 'left';
  }, 512, 640, sx * 34, 12, SZ - 6, 12, 15, sx * -0.38, { fps: 3 });
  for (const sx of [-1, 1]) {
    B.box(sx * 34, 0, SZ - 6.4, 13, 4.4, 1, '#10131c', { rot: sx * -0.38 });
    B.box(sx * 34, 19.6, SZ - 6.4, 13, 0.6, 1, RED, { rot: sx * -0.38, emit: 1.4 });
    side(sx);
  }

  // ── Pupitre, micros, orateur (personnage fictif et anonyme)
  B.box(0, 2.4, SZ - 2.2, 3.4, 3.4, 1.6, '#e9edf6');
  B.box(0, 5.8, SZ - 2.4, 3.8, 0.3, 2.2, '#c9cfdd', { rx: 0.25 });
  B.box(0, 3.2, SZ - 1.38, 3.42, 1.6, 0.05, BLUE, { emit: 0.5 });
  for (const dx of [-0.6, 0.6]) { B.cyl(dx, 5.9, SZ - 1.7, 0.06, 1.5, '#20242e', { seg: 4, rx: 0.5 }); B.box(dx, 7.25, SZ - 1.0, 0.25, 0.4, 0.25, '#20242e'); }
  const emblem = signTexture('SUMMIT', { w: 256, h: 64, fg: '#ffffff', bg: BLUE, size: 0.6 });
  D.plane(emblem, 0, 4.0, SZ - 1.33, 3, 0.8, 0, { transparent: false });
  D.person(0, SZ - 3.8, 0, ANIM.speak, { y: 2.4, kind: 'suit', wear: { shirt: '#1c2233', pants: '#1c2233', hair: '#3b3b3b' }, rate: 1.1 });
  D.person(-7, SZ - 8, 0.25, ANIM.clap, { y: 2.4, kind: 'suit' });
  D.person(7.5, SZ - 8.4, -0.25, ANIM.clap, { y: 2.4, kind: 'suit' });
  D.person(-12, SZ - 7, 0.15, ANIM.idle, { y: 2.4, kind: 'suit' });
  // service d'ordre et caméras
  B.box(0, 0, SZ + 6.6, 42, 1.4, 0.3, '#c8cede');
  for (let x = -20; x <= 20; x += 8) D.person(x + 2, SZ + 5.2, Math.PI, ANIM.idle, { kind: 'suit', flags: FLAG.tie });
  B.box(14, 0, 12, 9, 2, 7, '#3a4058');
  D.person(12.4, 11.6, Math.PI, ANIM.point, { y: 2 }); D.person(15.6, 12.4, Math.PI + 0.2, ANIM.idle, { y: 2 });
  for (const x of [12.4, 15.6]) { B.box(x - 0.1, 2, 10.2, 1, 1, 2, '#15171f'); B.cyl(x - 0.1, 2, 10.6, 0.08, 1.6, '#15171f', { seg: 4 }); }

  // ── Colonnade monumentale en hémicycle derrière la scène
  const CC = [0, SZ - 2], CR = 40;
  for (let i = 0; i <= 14; i++) {
    const a = (200 + (i * 140) / 14) * DEG;
    const x = CC[0] + Math.cos(a) * CR, z = CC[1] + Math.sin(a) * CR;
    B.cyl(x, 0, z, 1.1, 24, WHITE, { seg: 10 });
    B.box(x, 0, z, 3, 1, 3, '#c8cede'); B.box(x, 24, z, 3, 1, 3, '#c8cede');
  }
  for (let i = 0; i < 14; i++) {
    const a0 = (200 + (i * 140) / 14) * DEG, a1 = (200 + ((i + 1) * 140) / 14) * DEG, am = (a0 + a1) / 2;
    const len = 2 * CR * Math.sin((a1 - a0) / 2) + 0.4;
    const x = CC[0] + Math.cos(am) * CR, z = CC[1] + Math.sin(am) * CR;
    B.box(x, 25, z, len, 2.6, 3.4, WHITE, { rot: -am - Math.PI / 2 });
    B.box(x, 27.6, z, len, 0.5, 3.6, i % 2 ? RED : BLUE, { rot: -am - Math.PI / 2, emit: 1.2 });
  }

  // ── Drapeaux
  const codes = ['summit', 'fr', 'gb', 'us', 'de', 'it', 'es', 'jp', 'ca', 'br', 'eu', 'summit'];
  codes.forEach((code, i) => {
    const sx = i < 6 ? -1 : 1, k = i % 6;
    const x = sx * (30 + k * 5.6), z = SZ + 10 + k * 6.4;
    if (Math.hypot(x, z) > 74) return;
    B.cyl(x, 0, z, 0.22, 17, '#e7e9ef', { seg: 5 });
    ctx.flags.push({ code, x: D.L.x + x, y: 0.3 + 15.2, z: D.L.z + z, w: 6, h: 3.8, rot: sx < 0 ? -0.3 : Math.PI + 0.3, ph: i * 0.9 });
  });

  // ── Portail d'entrée monumental
  for (const sx of [-1, 1]) {
    B.box(sx * 11, 0, 62, 4, 20, 4, WHITE);
    B.box(sx * 11, 20, 62, 4.6, 0.6, 4.6, sx < 0 ? BLUE : RED, { emit: 1.6 });
  }
  B.box(0, 15, 62, 26, 3.4, 2.4, '#141a2c');
  const summit = signTexture('INTERNATIONAL SUMMIT 2027', { w: 2048, h: 160, fg: '#ffffff', glow: '#ff8090', size: 0.5, spacing: 4 });
  D.plane(summit, 0, 16.7, 63.25, 24, 2.1, 0, { gain: 1.2 });
  D.plane(summit, 0, 16.7, 60.75, 24, 2.1, Math.PI, { gain: 1.2 });

  // ── La foule : applaudissements et acclamations qui se propagent depuis la scène
  const target = [0, SZ - 3];
  const density = D.hi ? 0.42 : 0.22;
  let n = 0;
  for (let z = SZ + 9; z <= 34; z += 2.5) {
    for (let x = -34; x <= 34; x += 2.3) {
      const px = x + (R() - 0.5) * 1.2, pz = z + (R() - 0.5) * 1.2;
      if (Math.abs(px) < 4.6 || Math.hypot(px, pz) > 70) continue;
      if (Math.abs(px - 14) < 5.6 && Math.abs(pz - 12) < 4.6) continue;
      if (R() > density) continue;
      const rot = Math.atan2(target[0] - px, target[1] - pz) + (R() - 0.5) * 0.3;
      const at = [px, pz, rot];
      const front = (pz - SZ) * 0.06;
      const legs = [
        { type: 'wait', at, dur: 5 + R() * 2, anim: pick(R, [ANIM.idle, ANIM.idle, ANIM.talk]) },
        { type: 'wait', at, dur: 4, anim: ANIM.clap },
        { type: 'wait', at, dur: 3, anim: R() < 0.75 ? ANIM.cheer : ANIM.wave },
        { type: 'wait', at, dur: 3 + R(), anim: ANIM.clap },
      ];
      const r = new Route(legs);
      r.offset = -front + R() * 0.8;
      D.walker(r, { kind: R() < 0.15 ? 'suit' : 'casual', flags: R() < 0.1 ? FLAG.tie : 0 });
      n++;
    }
  }
  // spectateurs qui arrivent et repartent
  for (let i = 0; i < (D.hi ? 6 : 3); i++) {
    const side = i % 2 ? 1 : -1;
    const w = new Walk([side * 4, 78, Math.PI], 3 + R() * 0.4);
    const spot = [side * (36 + R() * 4), 18 + R() * 12];
    w.to([[side * 5.5, 60], [side * 6, 40], [spot[0] * 0.9, spot[1] + 2], spot], { smooth: 0.6 });
    w.face(0, SZ).wait(18 + R() * 10, ANIM.clap);
    w.wait(4, ANIM.cheer);
    w.to([[side * 6, 44], [side * 5.5, 60], [side * 4, 78]], { smooth: 0.6 }).hide(5);
    D.walker(w.route(i * 23), {});
  }

  // ── Projecteurs qui balaient le ciel
  const beams = [];
  const beamGeo = new THREE.CylinderGeometry(0.5, 5.5, 150, 16, 1, true).translate(0, 75, 0);
  for (const [x, z, c, ph] of [[-30, SZ - 18, '#ff6b81', 0], [30, SZ - 18, '#7f9cff', 2], [-14, SZ - 22, '#ffffff', 4], [14, SZ - 22, '#ffffff', 1]]) {
    const m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.4 }));
    m.position.set(x, 2, z);
    D.group.add(m);
    B.cyl(x, 0, z, 1.6, 2, '#2a3048', { seg: 10 });
    beams.push({ m, ph });
  }
  D.updaters.push((t) => { for (const b of beams) { b.m.rotation.z = Math.sin(t * 0.45 + b.ph) * 0.5; b.m.rotation.x = Math.cos(t * 0.33 + b.ph) * 0.32 - 0.12; } });

  // ── Confettis bleu-blanc-rouge
  D.group.add(confetti(D.hi ? 900 : 420));

  D.passingCars(D.hi ? 4 : 2);

  // ── Points d'accès
  D.spot(0, 0, SZ - 10, 70, 32, 22, { label: 'My last internship · vidéo en anglais', key: 'video|internship' });
  D.spot(0, 0, 10, 70, 6, 46, { label: 'Niveau B2 · TOEIC 810', key: 'english|' });
  D.spot(0, 0, 62, 28, 20, 6, { label: 'Comment j’ai développé mon anglais', key: 'cards|' });

  return { top: 32, focusY: 12, focusZ: -6, viewDist: 172, viewAngle: 64 * DEG, beacon: [0, SZ - 13, 28.6], crowd: n };
}

function confetti(N) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = new Float32Array(N);
  const cols = ['#e8243a', '#ffffff', '#2f5bff', '#ffd4da'].map(c => new THREE.Color(c));
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 80; pos[i * 3 + 1] = Math.random() * 40; pos[i * 3 + 2] = -30 + Math.random() * 64;
    const c = cols[i % 4]; col.set([c.r, c.g, c.b], i * 3); seed[i] = Math.random() * 100;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...shared },
    transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `attribute vec3 aCol; attribute float aSeed; uniform float uTime; varying vec3 vC; varying vec3 vW; varying float vF;
      void main(){ vec3 p = position; float fall = mod(p.y - uTime*(2.2 + fract(aSeed)*1.5) + aSeed*7.0, 40.0);
        p.y = 4.0 + fall; p.x += sin(uTime*1.3 + aSeed)*1.6; p.z += cos(uTime*1.1 + aSeed*1.7)*1.2;
        vF = 0.6 + 0.4*sin(uTime*9.0 + aSeed*3.0); vC = aCol;
        vec4 w = modelMatrix*vec4(p,1.0); vW = w.xyz; vec4 mv = viewMatrix*w; gl_Position = projectionMatrix*mv;
        gl_PointSize = clamp(260.0 / -mv.z, 1.0, 6.0); }`,
    fragmentShader: /* glsl */ `varying vec3 vC; varying vec3 vW; varying float vF; ${FOG_GLSL}
      void main(){ vec2 q = abs(gl_PointCoord - 0.5); if (max(q.x, q.y*1.8) > 0.5) discard; gl_FragColor = vec4(applyFog(vC*vF*1.3, vW), 1.0); }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return pts;
}
