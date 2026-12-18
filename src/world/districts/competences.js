// Quartier 06 · COMPÉTENCES — ville des données : écrans géants (calculs, graphiques,
// tableaux, statistiques, interfaces), hologramme central et mes vraies vidéos TikTok.
import * as THREE from 'three';
import { ANIM, FLAG, Walk, Route, Path, pick } from './base.js';
import { sidewalkWalkers } from './alternance.js';
import { signTexture, FONT } from '../life/textures.js';
import { screenMaterial } from '../life/core.js';

const GREEN = '#3dff9a', CYAN = '#3de8ff', BLACK = '#07090b';
const DEG = Math.PI / 180;
const VIDEO = { src: 'media/video/video-tiktok.mp4', poster: 'media/video/video-tiktok.jpg', caption: 'Extrait de mes vidéos TikTok · montage réalisé par Noa' };

export function build(D) {
  const { B } = D;
  const R = D.R;

  D.ground((A) => {
    A.circle(0, 0, 78, '#0a0d10');
    for (let r = 10; r < 78; r += 8) A.circle(0, 0, r, null, 'rgba(61,255,154,0.10)', 0.15);
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; A.line([[Math.cos(a) * 12, Math.sin(a) * 12], [Math.cos(a) * 76, Math.sin(a) * 76]], 'rgba(61,232,255,0.07)', 0.15); }
    A.circle(0, 0, 14, '#10261c'); A.circle(0, 0, 14, null, GREEN, 0.35); A.circle(0, 0, 9, null, CYAN, 0.25);
    A.rect(0, -24, 12, 26, '#12171c'); A.rect(0, 44, 10, 64, '#12171c');
  }, { pave: '#0c1013', edge: GREEN });

  // contour néon d'un bâtiment noir
  const block = (x, z, w, d, h) => {
    B.box(x, 0, z, w, h, d, BLACK);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(x + dx * w / 2, 0, z + dz * d / 2, 0.35, h, 0.35, GREEN, { emit: 1.6 });
    B.box(x, h, z + d / 2, w, 0.35, 0.35, GREEN, { emit: 1.6 }); B.box(x, h, z - d / 2, w, 0.35, 0.35, GREEN, { emit: 1.6 });
    B.box(x + w / 2, h, z, 0.35, 0.35, d, GREEN, { emit: 1.6 }); B.box(x - w / 2, h, z, 0.35, 0.35, d, GREEN, { emit: 1.6 });
    for (let y = 6; y < h - 2; y += 6) B.box(x, y, z, w + 0.1, 0.12, d + 0.1, '#0f3a28', { emit: 0.6 });
  };
  // cadre d'écran géant
  const frame = (x, y, z, w, h, rot = 0, col = GREEN) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    B.box(x - s * 0.05, y - h / 2 - 0.6, z - c * 0.05, w + 1.2, h + 1.2, 0.3, '#020304', { rot });
    B.box(x, y + h / 2 + 0.6, z, w + 1.4, 0.3, 0.5, col, { rot, emit: 2 });
    B.box(x, y - h / 2 - 0.9, z, w + 1.4, 0.3, 0.5, col, { rot, emit: 2 });
  };

  // ── Tour TikTok : mes vidéos d'origine sur deux écrans géants
  block(0, -50, 50, 14, 54);
  const vids = [makeVideo(0)];
  if (D.hi) vids.push(makeVideo(4.2));
  const sw = 17.5, sh = sw * 16 / 9;
  const screens = [];
  [[-12.5, 0], [12.5, D.hi ? 1 : 0]].forEach(([x, k]) => {
    frame(x, 6 + sh / 2, -42.85, sw, sh);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), screenMaterial(vids[k].tex, { gain: 1.05 }));
    m.position.set(x, 6 + sh / 2, -42.7);
    D.group.add(m);
    screens.push(m);
    D.spot(x, 6, -42.6, sw + 1, sh + 1, 1.2, { label: 'Mes vidéos TikTok · regarder avec le son', action: 'video', video: VIDEO });
  });
  const tt = signTexture('TIKTOK · CRÉATION DE CONTENU', { w: 1536, h: 128, fg: '#ffffff', glow: '#ff2d6f', size: 0.5, spacing: 6 });
  D.plane(tt, 0, 6 + sh + 3.2, -42.75, 40, 3.3, 0, { gain: 1.2 });
  B.box(0, 6 + sh + 1.4, -42.9, 44, 3.8, 0.4, '#020304');
  D.plane(signTexture('MONTAGE RÉALISÉ PAR NOA', { w: 1024, h: 96, fg: GREEN, size: 0.5, spacing: 6 }), 0, 3.2, -42.75, 22, 2, 0, { gain: 1.1 });
  D.onActive = (on) => vids.forEach(v => (on ? v.play() : v.pause()));

  // ── Écrans de données
  const S = (draw, pw, ph, x, y, z, w, h, rot, fps = 5) => { frame(x, y, z - Math.cos(rot) * 0.1, w, h, rot); return D.screen(draw, pw, ph, x + Math.sin(rot) * 0.15, y, z + Math.cos(rot) * 0.15, w, h, rot, { fps, gain: 1.2 }); };
  block(-46, -26, 22, 22, 44);
  const eqSpot = S(drawEquations, 768, 512, -46, 26, -14.85, 18, 12, 0, 3);
  S(drawBars, 512, 512, -34.85, 22, -26, 14, 14, Math.PI / 2, 5);
  block(46, -28, 20, 22, 36);
  S(drawLine, 768, 512, 46, 22, -16.85, 17, 11.3, 0, 6);
  block(-52, 16, 18, 26, 26);
  S(drawTable, 512, 640, -42.85, 13, 16, 13, 16.2, Math.PI / 2, 3);
  block(52, 18, 18, 24, 30);
  S(drawDonut, 512, 512, 52, 15, 30.15, 13, 13, 0, 6);
  S(drawKpi, 512, 640, 42.85, 15, 14, 12, 15, -Math.PI / 2, 4);
  block(-30, 50, 16, 10, 12);
  S(drawUi, 768, 384, -30, 7, 55.15, 14, 7, 0, 8);
  block(34, 52, 16, 10, 12);
  S(drawFunnel, 768, 384, 34, 7, 57.15, 14, 7, 0, 5);

  // ── Hologramme central : sphère de données, anneaux et histogrammes lumineux
  const holo = new THREE.Group();
  holo.position.set(0, 0, 0);
  D.group.add(holo);
  const hm = (c, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
  const globe = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(7.5, 2)), new THREE.LineBasicMaterial({ color: new THREE.Color(GREEN).multiplyScalar(1.4), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending }));
  globe.position.y = 17;
  holo.add(globe);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 1), hm(CYAN, 0.55));
  core.position.y = 17;
  holo.add(core);
  const rings = [0, 1, 2].map(k => { const r = new THREE.Mesh(new THREE.TorusGeometry(10 + k * 2.6, 0.16, 6, 64), hm(k % 2 ? CYAN : GREEN, 0.8)); r.position.y = 17; holo.add(r); return r; });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(8, 3, 14, 24, 1, true).translate(0, 7, 0), hm(GREEN, 0.12));
  holo.add(cone);
  const bars = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 1.4).translate(0, 0.5, 0), hm(k % 2 ? CYAN : GREEN, 0.5));
    b.position.set(Math.cos(a) * 11.5, 0.4, Math.sin(a) * 11.5);
    holo.add(b); bars.push(b);
  }
  B.cyl(0, 0, 0, 6, 1, '#10161a', { seg: 20 });
  B.cyl(0, 1, 0, 5, 0.25, GREEN, { seg: 20, emit: 2 });
  D.updaters.push((t) => {
    globe.rotation.y = t * 0.3; globe.rotation.x = Math.sin(t * 0.2) * 0.2;
    core.rotation.y = -t * 0.8; core.position.y = 17 + Math.sin(t * 1.4) * 0.6;
    rings.forEach((r, k) => { r.rotation.x = Math.PI / 2 + Math.sin(t * 0.4 + k) * 0.35; r.rotation.y = t * (0.25 + k * 0.1) * (k % 2 ? -1 : 1); });
    bars.forEach((b, k) => { b.scale.y = 2 + 6 * (0.5 + 0.5 * Math.sin(t * 1.3 + k * 0.9)); });
  });

  // ── Habitants : ils regardent les écrans, montrent les chiffres, consultent leur tablette
  const watch = [[-12.5, -30, 6], [12.5, -30, 6], [-44, -4, 4], [-32, -14, 3], [46, -6, 4], [-32, 16, 3], [32, 18, 3], [44, 40, 3]];
  const targets = [[-12.5, -43], [12.5, -43], [-46, -15], [-35, -26], [46, -17], [-43, 16], [43, 14], [52, 30]];
  watch.forEach(([x, z, n], i) => {
    for (let k = 0; k < n; k++) {
      const px = x + (R() - 0.5) * 7, pz = z + (R() - 0.5) * 5;
      const [tx, tz] = targets[i];
      D.person(px, pz, Math.atan2(tx - px, tz - pz), pick(R, [ANIM.idle, ANIM.point, ANIM.idle, ANIM.talk, ANIM.browse]), { flags: R() < 0.3 ? FLAG.book : 0, kind: R() < 0.2 ? 'suit' : 'casual' });
    }
  });
  // promeneurs autour de l'hologramme et entre les écrans
  const ring = (r, dir, a0 = 0) => { const pts = []; for (let k = 0; k <= 48; k++) { const a = a0 + dir * (k / 48) * Math.PI * 2; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } return new Path(pts); };
  for (let i = 0; i < (D.hi ? 6 : 3); i++) D.walker(new Route([{ type: 'move', path: ring(16 + (i % 2) * 1.6, i % 2 ? 1 : -1, i), v: 2.6 + R() * 0.6 }], i * 7), { flags: i % 3 ? 0 : FLAG.book });
  const tours = [
    [[0, 76], [0, 20], [-14, 10], [-30, 8], [-36, -6], [-40, -8]],
    [[3, 76], [3, 20], [16, 8], [30, 8], [38, -2], [44, -8]],
    [[-3, 76], [-3, 20], [-1.5, -16], [-6, -28]],
  ];
  tours.forEach((pts, i) => {
    for (let k = 0; k < (D.hi ? 2 : 1); k++) {
      const w = new Walk([pts[0][0], pts[0][1], Math.PI], 2.9 + R() * 0.4);
      w.to(pts.slice(1), { smooth: 0.8 });
      w.wait(6 + R() * 6, pick(R, [ANIM.point, ANIM.browse, ANIM.idle]));
      w.to([...pts.slice(0, -1).reverse()], { smooth: 0.8 }).hide(4);
      D.walker(w.route(i * 17 + k * 29), { flags: R() < 0.4 ? FLAG.book : 0 });
    }
  });
  for (const sx of [-1, 1]) for (const z of [26, 40, 60]) D.lamp(sx * 7, z, '#8affc8');
  for (const [x, z, r] of [[-18, 12, 0.5], [18, 12, -0.5], [-18, -12, Math.PI - 0.5], [18, -12, Math.PI + 0.5]]) D.bench(x, z, r, '#2a3a32');
  sidewalkWalkers(D, D.hi ? 3 : 2);
  D.passingCars(D.hi ? 4 : 2, ['sport', 'sedan', 'suv'], ['#0b0b0e', '#e8ecf4', '#16c784', '#2b3550', '#9aa3b5']);

  // ── Points d'accès
  D.spot(-46, 0, -26, 23, 45, 23, { label: 'Gestion et analyse de données', key: 'skills|gestion' });
  D.spot(-52, 0, 16, 19, 27, 27, { label: 'Gestion et analyse de données', key: 'skills|gestion' });
  D.spot(46, 0, -28, 21, 37, 23, { label: 'Commercial et relation client', key: 'skills|commercial' });
  D.spot(52, 0, 18, 19, 31, 25, { label: 'Communication · marketing', key: 'skills|communication' });
  D.spot(-30, 0, 50, 17, 13, 11, { label: 'Numérique et création', key: 'skills|numérique' });
  D.spot(34, 0, 52, 17, 13, 11, { label: 'Communication · marketing', key: 'skills|communication' });
  D.spot(0, 0, 0, 26, 28, 26, { label: 'Qualités', key: 'tags|qualités' });

  return { top: 56, focusY: 16, focusZ: -10, viewDist: 176, viewAngle: 62 * DEG, beacon: [0, 0, 26] };
}

// Vidéo d'origine, muette sur l'écran (le son se lance au clic, dans le lecteur)
function makeVideo(startAt) {
  const v = document.createElement('video');
  v.src = VIDEO.src; v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', '');
  v.preload = 'auto'; v.crossOrigin = 'anonymous';
  v.dataset.audio = '0';
  v.addEventListener('loadedmetadata', () => { try { v.currentTime = startAt % (v.duration || 9); } catch {} }, { once: true });
  const t = new THREE.VideoTexture(v);
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  let want = false;
  return { tex: t, el: v, play() { want = true; const p = v.play(); if (p) p.catch(() => {}); }, pause() { want = false; v.pause(); } };
}

// ── Contenus des écrans
const F = (w, px) => FONT(w, px);
function bg(g, w, h) { g.fillStyle = '#030806'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(61,255,154,0.08)'; g.lineWidth = 1; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
function title(g, s, x = 24, y = 50) { g.fillStyle = '#ffffff'; g.font = F(800, 30); g.fillText(s, x, y); }

function drawEquations(g, t, w, h) {
  bg(g, w, h); title(g, 'CALCULS');
  const eq = ['Marge = PV − PA', 'Taux de marge = Marge ÷ PA', 'ROI = (Gain − Coût) ÷ Coût', 'TVA = HT × 20 %', 'TTC = HT × 1,2', 'Moyenne = Σ xᵢ ÷ n', 'σ = √( Σ (xᵢ − μ)² ÷ n )', 'y = a·x + b', 'Seuil = CF ÷ Taux de MCV', 'Δ % = (V₁ − V₀) ÷ V₀'];
  const k = Math.floor(t / 1.6);
  g.font = F(600, 34);
  for (let i = 0; i < 6; i++) { const e = eq[(k + i) % eq.length]; g.fillStyle = i === 0 ? '#3dff9a' : `rgba(190,255,225,${0.9 - i * 0.12})`; g.fillText(e, 30, 110 + i * 64); }
  g.fillStyle = '#3dff9a'; if (Math.floor(t * 2) % 2) g.fillRect(30 + g.measureText(eq[k % eq.length]).width + 8, 84, 16, 32);
}
function drawBars(g, t, w, h) {
  bg(g, w, h); title(g, 'VENTES / MOIS');
  const n = 8, bw = (w - 60) / n;
  for (let i = 0; i < n; i++) {
    const v = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(i * 1.3 + 1)) + 0.12 * Math.sin(t * 1.2 + i);
    const bh = (h - 140) * Math.min(1, v);
    const gr = g.createLinearGradient(0, h - 40 - bh, 0, h - 40); gr.addColorStop(0, '#3dff9a'); gr.addColorStop(1, '#0d6b45');
    g.fillStyle = gr; g.fillRect(30 + i * bw + 6, h - 40 - bh, bw - 12, bh);
  }
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(30, h - 40, w - 60, 2);
}
function drawLine(g, t, w, h) {
  bg(g, w, h); title(g, 'CROISSANCE');
  for (const [col, amp, ph] of [['#3de8ff', 0.08, 0], ['#3dff9a', 0.05, 2]]) {
    g.strokeStyle = col; g.lineWidth = 5; g.beginPath();
    for (let i = 0; i <= 50; i++) { const x = 30 + (i / 50) * (w - 60); const y = h - 50 - (h - 130) * (0.15 + 0.7 * (i / 50) * (ph ? 0.8 : 1) + amp * Math.sin(i * 0.6 + t * 2 + ph)); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
  const p = (t * 0.25) % 1; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(30 + p * (w - 60), h - 50 - (h - 130) * (0.15 + 0.7 * p + 0.08 * Math.sin(p * 50 * 0.6 + t * 2)), 8, 0, 7); g.fill();
}
function drawTable(g, t, w, h) {
  bg(g, w, h); title(g, 'TABLEAU DE BORD');
  const cols = ['Produit', 'Qté', 'CA', 'Marge'];
  g.font = F(700, 22); g.fillStyle = '#3dff9a';
  cols.forEach((c, i) => g.fillText(c, 24 + i * 120, 100));
  const hl = Math.floor(t * 0.8) % 10;
  for (let r = 0; r < 10; r++) {
    const y = 130 + r * 48;
    if (r === hl) { g.fillStyle = 'rgba(61,255,154,0.18)'; g.fillRect(14, y - 30, w - 28, 42); }
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = F(500, 22);
    const q = 12 + ((r * 37) % 90), ca = q * (18 + (r * 7) % 25), m = Math.round(ca * (0.18 + (r % 4) * 0.05));
    [`Réf. ${101 + r}`, `${q}`, `${ca} €`, `${m} €`].forEach((c, i) => g.fillText(c, 24 + i * 120, y));
  }
}
function drawDonut(g, t, w, h) {
  bg(g, w, h); title(g, 'PARTS DE MARCHÉ');
  const vals = [0.34, 0.26, 0.22, 0.18], cols = ['#3dff9a', '#3de8ff', '#b7ff3d', '#1f8f6a'];
  let a = -Math.PI / 2 + t * 0.15;
  vals.forEach((v, i) => { g.strokeStyle = cols[i]; g.lineWidth = 64; g.beginPath(); g.arc(w / 2, h / 2 + 30, 140, a, a + v * Math.PI * 2 - 0.04); g.stroke(); a += v * Math.PI * 2; });
  g.fillStyle = '#ffffff'; g.font = F(800, 44); g.textAlign = 'center'; g.fillText('34 %', w / 2, h / 2 + 46); g.textAlign = 'left';
}
function drawKpi(g, t, w, h) {
  bg(g, w, h); title(g, 'MARKETING');
  const k = [['PORTÉE', 0.82], ['ENGAGEMENT', 0.64], ['CONVERSION', 0.38], ['FIDÉLISATION', 0.71]];
  k.forEach(([n, v], i) => {
    const y = 120 + i * 125;
    g.fillStyle = '#bfffe0'; g.font = F(700, 26); g.fillText(n, 28, y);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(28, y + 18, w - 56, 26);
    const vv = Math.min(1, v + 0.06 * Math.sin(t * 1.5 + i));
    g.fillStyle = i % 2 ? '#3de8ff' : '#3dff9a'; g.fillRect(28, y + 18, (w - 56) * vv, 26);
    g.fillStyle = '#ffffff'; g.font = F(800, 26); g.fillText('▲', w - 60, y);
  });
}
function drawUi(g, t, w, h) {
  bg(g, w, h); title(g, 'INTERFACE');
  for (let i = 0; i < 3; i++) {
    const x = 30 + i * 240;
    g.strokeStyle = '#3dff9a'; g.lineWidth = 3; g.strokeRect(x, 80, 210, 260);
    g.fillStyle = 'rgba(61,255,154,0.15)'; g.fillRect(x, 80, 210, 40);
    for (let k = 0; k < 4; k++) { const v = 0.5 + 0.45 * Math.sin(t * (0.8 + i * 0.3) + k * 1.4); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 16, 150 + k * 46, 178, 12); g.fillStyle = k % 2 ? '#3de8ff' : '#3dff9a'; g.fillRect(x + 16, 150 + k * 46, 178 * v, 12); g.beginPath(); g.arc(x + 16 + 178 * v, 156 + k * 46, 10, 0, 7); g.fill(); }
  }
}
function drawFunnel(g, t, w, h) {
  bg(g, w, h); title(g, 'CAMPAGNE · RÉSEAUX SOCIAUX');
  const steps = [['VUES', 1], ['CLICS', 0.7], ['CONTACTS', 0.46], ['CLIENTS', 0.26]];
  steps.forEach(([n, v], i) => {
    const y = 90 + i * 66, bw = (w - 260) * v * (0.96 + 0.04 * Math.sin(t * 2 + i));
    g.fillStyle = i % 2 ? '#3de8ff' : '#3dff9a'; g.globalAlpha = 0.85; g.fillRect((w - bw) / 2 + 80, y, bw, 48); g.globalAlpha = 1;
    g.fillStyle = '#ffffff'; g.font = F(700, 24); g.fillText(n, 26, y + 33);
  });
}
