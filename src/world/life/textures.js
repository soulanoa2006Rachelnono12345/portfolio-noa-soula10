// Textures dessinées à la volée : enseignes, drapeaux, sols de quartier, écrans animés.
import * as THREE from 'three';
import { shared } from '../materials.js';
import { FOG_GLSL } from './core.js';

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function tex(c, { mips = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  if (!mips) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}
const FONT = (w, px) => `${w} ${px}px Orbitron, Inter, system-ui, sans-serif`;

// Enseigne lumineuse
export function signTexture(text, { w = 512, h = 128, fg = '#ffffff', bg = 'rgba(0,0,0,0)', glow = fg, size = 0.62, weight = 900, sub = null, subColor = null, border = null, spacing = 0 } = {}) {
  const c = canvas(w, h), g = c.getContext('2d');
  const font = (px) => FONT(weight, px);
  const draw = () => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = h * 0.05; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let px = Math.round(h * size * (sub ? 0.8 : 1));
    if (spacing) g.letterSpacing = `${spacing}px`;
    g.font = font(px);
    // le texte tient toujours dans le panneau
    const tw = g.measureText(text).width;
    if (tw > w * 0.92) { px = Math.floor(px * (w * 0.92) / tw); g.font = font(px); }
    g.shadowColor = glow; g.shadowBlur = h * 0.12;
    g.fillStyle = fg;
    g.fillText(text, w / 2, sub ? h * 0.4 : h * 0.54);
    if (sub) {
      g.font = FONT(700, Math.round(h * 0.2));
      const sw = g.measureText(sub).width;
      if (sw > w * 0.92) g.font = FONT(700, Math.floor(h * 0.2 * (w * 0.92) / sw));
      g.fillStyle = subColor || fg; g.fillText(sub, w / 2, h * 0.8);
    }
  };
  draw();
  const t = tex(c);
  // redessin une fois la police Orbitron chargée
  document.fonts?.load(font(32)).then(() => { draw(); t.needsUpdate = true; }).catch(() => {});
  return t;
}

// Image telle quelle (logo carré, affiche…)
export function imageTex(src) {
  const t = new THREE.TextureLoader().load(src);
  t.anisotropy = 4;
  return t;
}

// Logo image → texture (option : silhouette blanche lumineuse sur fond coloré)
export function logoTexture(src, { white = false, bg = null, pad = 0.12, w = 1024, h = 384 } = {}) {
  const c = canvas(w, h), g = c.getContext('2d');
  const t = tex(c);
  const img = new Image();
  img.onload = () => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    const s = Math.min((w * (1 - pad * 2)) / img.width, (h * (1 - pad * 2)) / img.height);
    const dw = img.width * s, dh = img.height * s;
    const tmp = canvas(Math.round(dw), Math.round(dh)), tg = tmp.getContext('2d');
    tg.drawImage(img, 0, 0, dw, dh);
    const d = tg.getImageData(0, 0, tmp.width, tmp.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const m = Math.max(p[i], p[i + 1], p[i + 2]);
      const a = Math.min(1, Math.max(0, (m - 40) / 120)) * (p[i + 3] / 255);
      if (white) { p[i] = p[i + 1] = p[i + 2] = 255; }
      p[i + 3] = a * 255;
    }
    tg.putImageData(d, 0, 0);
    g.shadowColor = white ? 'rgba(160,210,255,0.9)' : 'rgba(255,170,40,0.8)';
    g.shadowBlur = h * 0.05;
    g.drawImage(tmp, (w - dw) / 2, (h - dh) / 2);
    t.needsUpdate = true;
  };
  img.src = src;
  return t;
}

// ── Drapeaux (atlas 4×3) : nations fictives et réelles d'un sommet international
export const FLAG_CODES = ['fr', 'gb', 'us', 'de', 'it', 'es', 'jp', 'ca', 'br', 'eu', 'summit', 'ewigo'];
export function flagAtlas() {
  const cw = 192, ch = 128, c = canvas(cw * 4, ch * 3), g = c.getContext('2d');
  FLAG_CODES.forEach((code, i) => {
    const x = (i % 4) * cw, y = Math.floor(i / 4) * ch;
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, cw, ch); g.clip();
    drawFlag(g, code, cw, ch);
    g.restore();
  });
  return tex(c);
}
function drawFlag(g, code, w, h) {
  const vstripes = (cols) => cols.forEach((col, i) => { g.fillStyle = col; g.fillRect((i * w) / cols.length, 0, w / cols.length + 1, h); });
  const hstripes = (cols) => cols.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, (i * h) / cols.length, w, h / cols.length + 1); });
  switch (code) {
    case 'fr': vstripes(['#1f3fbf', '#ffffff', '#e8243a']); break;
    case 'it': vstripes(['#1d9a4a', '#ffffff', '#d9283a']); break;
    case 'de': hstripes(['#111111', '#d9202a', '#f5c400']); break;
    case 'es': hstripes(['#c8102e', '#ffc400', '#ffc400', '#c8102e']); break;
    case 'jp': g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#d0102a'; g.beginPath(); g.arc(w / 2, h / 2, h * 0.28, 0, 7); g.fill(); break;
    case 'ca': vstripes(['#e01b24', '#ffffff', '#ffffff', '#e01b24']); g.fillStyle = '#e01b24'; g.beginPath(); g.moveTo(w / 2, h * 0.2); g.lineTo(w * 0.62, h * 0.55); g.lineTo(w / 2, h * 0.78); g.lineTo(w * 0.38, h * 0.55); g.fill(); break;
    case 'us': {
      for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#c2132e'; g.fillRect(0, (i * h) / 13, w, h / 13 + 1); }
      g.fillStyle = '#1b2a6b'; g.fillRect(0, 0, w * 0.42, h * 0.54);
      g.fillStyle = '#fff'; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) g.fillRect(8 + i * 13, 7 + j * 13, 4, 4);
      break;
    }
    case 'gb': {
      g.fillStyle = '#1a2f7a'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#fff'; g.lineWidth = h * 0.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke();
      g.strokeStyle = '#d0102a'; g.lineWidth = h * 0.07; g.stroke();
      g.fillStyle = '#fff'; g.fillRect(w * 0.42, 0, w * 0.16, h); g.fillRect(0, h * 0.38, w, h * 0.24);
      g.fillStyle = '#d0102a'; g.fillRect(w * 0.455, 0, w * 0.09, h); g.fillRect(0, h * 0.43, w, h * 0.14);
      break;
    }
    case 'br': g.fillStyle = '#1d9a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd400'; g.beginPath(); g.moveTo(w / 2, h * 0.1); g.lineTo(w * 0.9, h / 2); g.lineTo(w / 2, h * 0.9); g.lineTo(w * 0.1, h / 2); g.fill(); g.fillStyle = '#1b2a8b'; g.beginPath(); g.arc(w / 2, h / 2, h * 0.2, 0, 7); g.fill(); break;
    case 'eu': g.fillStyle = '#1d3a9e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd400'; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.arc(w / 2 + Math.cos(a) * h * 0.3, h / 2 + Math.sin(a) * h * 0.3, h * 0.045, 0, 7); g.fill(); } break;
    case 'summit': {
      hstripes(['#c8102e', '#ffffff', '#1b2a8b']);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(w / 2, h / 2, h * 0.26, 0, 7); g.fill();
      g.strokeStyle = '#1b2a8b'; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h / 2, h * 0.22, 0, 7); g.moveTo(w / 2 - h * 0.22, h / 2); g.lineTo(w / 2 + h * 0.22, h / 2); g.ellipse(w / 2, h / 2, h * 0.1, h * 0.22, 0, 0, 7); g.stroke();
      break;
    }
    case 'ewigo': {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2f6bff'); gr.addColorStop(1, '#173cb0');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8243a'; g.fillRect(0, h * 0.78, w, h * 0.22);
      g.fillStyle = '#fff'; g.font = FONT(900, 38); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EWIGO', w / 2, h * 0.42);
      break;
    }
  }
}

// Drapeaux flottants (instanciés, ondulation dans le shader)
export function flagsMesh(atlas, items) {
  const geo = new THREE.PlaneGeometry(1, 1, 10, 4).translate(0.5, 0, 0);
  const N = items.length;
  const cell = new Float32Array(N * 2), ph = new Float32Array(N);
  const mesh = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
    uniforms: { ...shared, map: { value: atlas } },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute vec2 aCell; attribute float aPh; uniform float uTime; varying vec2 vUv; varying vec3 vW; varying float vShade;
      void main(){ vec3 p = position; float u = uv.x;
        float wave = sin(u*5.5 - uTime*4.2 + aPh) * 0.16 * u + sin(u*9.0 - uTime*6.0 + aPh*1.7)*0.05*u;
        p.z += wave; vShade = 0.75 + 0.5*cos(u*5.5 - uTime*4.2 + aPh);
        vUv = vec2((aCell.x + uv.x)/4.0, 1.0 - (aCell.y + 1.0 - uv.y)/3.0);
        vec4 w = modelMatrix*instanceMatrix*vec4(p,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `uniform sampler2D map; varying vec2 vUv; varying vec3 vW; varying float vShade;
      ${FOG_GLSL}
      void main(){ vec3 c = pow(texture2D(map, vUv).rgb, vec3(2.2)) * vShade * 0.9; gl_FragColor = vec4(applyFog(c, vW), 1.0); }`,
  }), N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  items.forEach((it, i) => {
    const k = FLAG_CODES.indexOf(it.code);
    cell[i * 2] = k % 4; cell[i * 2 + 1] = Math.floor(k / 4);
    ph[i] = it.ph ?? i * 1.3;
    e.set(0, it.rot ?? 0, 0);
    m.compose(new THREE.Vector3(it.x, it.y, it.z), q.setFromEuler(e), new THREE.Vector3(it.w ?? 6, it.h ?? 4, 1));
    mesh.setMatrixAt(i, m);
  });
  geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2));
  geo.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1));
  return mesh;
}

// ── Sol d'un quartier : une texture peinte une fois (pavés, voies, pelouses, marquages)
export function groundPlate(R, size, paint) {
  const c = canvas(size, size), g = c.getContext('2d');
  const k = size / (2 * R);
  const P = (x) => (x + R) * k; // coordonnée locale → pixel
  const api = {
    g, k, P, R,
    circle(x, z, r, fill, stroke, lw) { g.beginPath(); g.arc(P(x), P(z), r * k, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = (lw ?? 0.4) * k; g.stroke(); } },
    rect(x, z, w, d, fill, rot = 0, stroke = null, lw = 0.3) {
      g.save(); g.translate(P(x), P(z)); g.rotate(-rot); if (fill) { g.fillStyle = fill; g.fillRect(-w * k / 2, -d * k / 2, w * k, d * k); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw * k; g.strokeRect(-w * k / 2, -d * k / 2, w * k, d * k); } g.restore();
    },
    line(pts, color, w, dash = null, closed = false) {
      g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(P(x), P(z)) : g.moveTo(P(x), P(z)))); if (closed) g.closePath();
      g.strokeStyle = color; g.lineWidth = w * k; g.setLineDash(dash ? dash.map(d => d * k) : []); g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); g.setLineDash([]);
    },
    ellipse(x, z, rx, rz, fill, stroke, lw, rot = 0) { g.beginPath(); g.ellipse(P(x), P(z), rx * k, rz * k, -rot, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = (lw ?? 0.4) * k; g.stroke(); } },
    poly(pts, fill) { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(P(x), P(z)) : g.moveTo(P(x), P(z)))); g.closePath(); g.fillStyle = fill; g.fill(); },
    glow(x, z, r, color, a = 0.35) { const gr = g.createRadialGradient(P(x), P(z), 0, P(x), P(z), r * k); gr.addColorStop(0, color.replace(')', `,${a})`).replace('rgb', 'rgba')); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(P(x), P(z), r * k, 0, 7); g.fill(); },
    text(t, x, z, px, color, rot = 0) { g.save(); g.translate(P(x), P(z)); g.rotate(-rot); g.font = FONT(900, px * k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, 0, 0); g.restore(); },
  };
  paint(api);
  const t = tex(c);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...shared, map: { value: t } },
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `uniform sampler2D map; varying vec2 vUv; varying vec3 vW; ${FOG_GLSL}
      void main(){ vec4 t = texture2D(map, vUv); if (t.a < 0.5) discard; vec3 c = pow(t.rgb, vec3(2.2))*(1.7 + 0.8*mapView(vW)); gl_FragColor = vec4(applyFogMap(c, vW, 0.5), 1.0); }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.12;
  return mesh;
}

// ── Écran animé (canvas redessiné quelques fois par seconde, seulement s'il est visible)
export class Screen {
  constructor(w, h, draw, { fps = 8 } = {}) {
    this.c = canvas(w, h); this.g = this.c.getContext('2d');
    this.t = tex(this.c, { mips: false });
    this.draw = draw; this.fps = fps; this.last = -1; this.w = w; this.h = h;
    this.draw(this.g, 0, w, h);
    this.t.needsUpdate = true;
  }
  update(t) {
    if (t - this.last < 1 / this.fps) return;
    this.last = t;
    this.draw(this.g, t, this.w, this.h);
    this.t.needsUpdate = true;
  }
}
export { FONT };
