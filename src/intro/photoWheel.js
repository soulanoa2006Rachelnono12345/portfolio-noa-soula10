// Grande roue de photos de la page d'accueil (Three.js, canvas dédié).
// Structure sombre à néons cyan → bleu → violet, nacelles qui restent droites,
// rotation lente, photos qui se retournent une à une pour faire défiler les souvenirs.
// Interactions : la roue suit légèrement le pointeur, on peut la faire tourner en la glissant,
// survoler une photo affiche sa légende, cliquer l'ouvre en grand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const R = 3.3;                 // rayon de la roue (centre des nacelles)
const FW = 1.8, FH = 2.25;     // photo (4:5)
const ZF = 0.72;               // plan des nacelles, devant la jante
const ZR = 0.32;               // demi-écart entre les deux jantes
const N = 6;                   // nacelles
const BASE_Y = -4.95;          // dessus du socle
const TURN = (Math.PI * 2) / 84; // un tour en 84 s
const FLIP_EVERY = 3.4;        // une photo change toutes les 3,4 s
const FLIP_DUR = 1.05;

const CYAN = new THREE.Color('#3de8ff'), BLUE = new THREE.Color('#3d7bff'), PINK = new THREE.Color('#c64dff');
// prise d'alimentation sur le flanc du socle (gauche ou droit) : le câble venu de « NOA SOULA » s'y branche
const INLET = { x: 3.8, y: BASE_Y - 0.3, z: 0.95 };
const WAVE_SPEED = 9;          // vitesse de l'onde d'énergie dans la structure (unités/s)

// Énergie partagée par tous les matériaux : allumage progressif depuis la prise, puis une onde à chaque impulsion
const ENERGY_GLSL = /* glsl */ `
  uniform float uNow, uOnT, uSurgeT; uniform vec3 uInlet;
  float h11(float n){ return fract(sin(n*12.9898)*43758.5453); }
  float energy(vec3 w){
    float d = distance(w, uInlet) / ${WAVE_SPEED.toFixed(1)};
    float on = clamp((uNow - uOnT - d) * 2.2, 0.0, 1.0);
    // démarrage de néon : quelques battements avant de tenir
    float fl = (on > 0.0 && on < 1.0) ? step(0.38, h11(floor(uNow*26.0) + floor(d*7.0))) : 1.0;
    return 0.1 + 0.9 * on * fl;
  }
  float surge(vec3 w){
    float ph = uNow - uSurgeT - distance(w, uInlet) / ${WAVE_SPEED.toFixed(1)};
    return exp(-ph*ph*90.0) * step(-0.2, ph);
  }`;

// ── Matériaux
const NEON_GLSL = /* glsl */ `${ENERGY_GLSL}
  uniform vec3 uA, uB, uC; uniform float uTime, uGain;
  vec3 neon(float x){ float u = clamp(x / ${(R * 2.4).toFixed(2)} + 0.5, 0.0, 1.0);
    return u < 0.5 ? mix(uA, uB, u * 2.0) : mix(uB, uC, (u - 0.5) * 2.0); }`;
const neonUniforms = (E) => ({ ...E, uA: { value: CYAN }, uB: { value: BLUE }, uC: { value: PINK }, uTime: { value: 0 }, uGain: { value: 1 } });

function neonMaterial(E, gain = 1) {
  const u = neonUniforms(E); u.uGain.value = gain;
  return new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `${NEON_GLSL} varying vec3 vW;
      void main(){ float pulse = 0.88 + 0.12*sin(uTime*1.6 + vW.x*0.9 - vW.y*0.7);
        float e = energy(vW), s = surge(vW);
        vec3 c = neon(vW.x) * uGain * pulse * e * (1.0 + 0.9*s);
        gl_FragColor = vec4(mix(c, vec3(1.0), (0.18*uGain + 0.35*s) * e), 1.0); }`,
  });
}
// halo : tube plus large, additif, plus intense face à la caméra
function haloMaterial(E, opacity = 0.35) {
  const u = neonUniforms(E); u.uGain.value = opacity;
  return new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `${NEON_GLSL} varying vec3 vW; varying vec3 vN;
      void main(){ vec3 V = normalize(cameraPosition - vW); float f = pow(abs(dot(normalize(vN), V)), 2.2);
        float e = (energy(vW) - 0.1) / 0.9;
        gl_FragColor = vec4(neon(vW.x) * f * uGain * e * (1.0 + 1.4*surge(vW)), 1.0); }`,
  });
}
// inscriptions (moyeu, socle) : s'allument avec le reste
function plateMaterial(E, map, transparent) {
  return new THREE.ShaderMaterial({
    uniforms: { ...E, map: { value: map } }, transparent, depthWrite: !transparent,
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `${ENERGY_GLSL} uniform sampler2D map; varying vec2 vUv; varying vec3 vW;
      void main(){ vec4 t = texture2D(map, vUv); float e = energy(vW);
        gl_FragColor = vec4(t.rgb * (0.22 + 0.78*(e - 0.1)/0.9) * (1.0 + 0.5*surge(vW)), t.a); }`,
  });
}
const darkMetal = () => new THREE.MeshStandardMaterial({ color: '#0d1428', metalness: 0.55, roughness: 0.38 });

// Photo : recadrage « cover » + point d'intérêt, léger reflet qui balaie la vitre
function photoMaterial(E) {
  return new THREE.ShaderMaterial({
    uniforms: { ...E, map: { value: null }, uUv: { value: new THREE.Vector4(1, 1, 0, 0) }, uHas: { value: 0 }, uLift: { value: 0 }, uTime: { value: 0 }, uSeed: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `${ENERGY_GLSL} uniform sampler2D map; uniform vec4 uUv; uniform float uHas, uLift, uTime, uSeed; varying vec2 vUv; varying vec3 vW;
      void main(){
        vec2 uv = vUv * uUv.xy + uUv.zw;
        vec3 c = uHas > 0.5 ? texture2D(map, uv).rgb : mix(vec3(0.02,0.05,0.12), vec3(0.05,0.12,0.26), vUv.y);
        c *= 1.2 + 0.18*uLift;
        vec2 d = abs(vUv - 0.5) * 2.0; float vig = 1.0 - 0.1*pow(max(d.x, d.y), 3.0);
        // la texture est décodée en linéaire : on la réencode pour l'écran, sinon les photos sortent trop sombres
        gl_FragColor = vec4(c*vig, 1.0);
        #include <colorspace_fragment>
        // éclaircissement franc des ombres et des tons moyens, sans brûler les blancs
        vec3 o = 1.0 - pow(1.0 - clamp(gl_FragColor.rgb, 0.0, 1.0), vec3(1.55));
        float s = fract(uTime*0.09 + uSeed); float band = smoothstep(0.06, 0.0, abs(vUv.x + vUv.y*0.6 - s*2.6 + 0.4));
        float e = energy(vW);
        o = o * (0.18 + 0.82*(e - 0.1)/0.9) + vec3(0.55,0.85,1.0)*(band*0.08 + surge(vW)*0.14);
        gl_FragColor = vec4(o, 1.0);
      }`,
  });
}

// Texte en néon sur canvas (moyeu et socle)
function textTexture(draw, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const paint = () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; };
  paint();
  document.fonts?.load('900 64px Orbitron').then(paint).catch(() => {});
  return t;
}

export function createPhotoWheel(host, photos, { reducedMotion = false, onFeature = () => {}, onOpen = () => {}, onFrame = null } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'wheel-canvas';
  host.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const disposables = [];
  const keep = (o) => { disposables.push(o); return o; };
  // énergie : la roue est éteinte tant que le courant n'est pas arrivé par le câble
  const E = { uNow: { value: 0 }, uOnT: { value: reducedMotion ? -100 : 1e5 }, uSurgeT: { value: -100 }, uInlet: { value: new THREE.Vector3() } };
  let inletSide = -1, onAt = reducedMotion ? -100 : Infinity;

  // lumières : contre-jours cyan à gauche, violet à droite, comme les néons
  scene.add(new THREE.AmbientLight('#4a5a8a', 0.9));
  const lc = new THREE.PointLight('#3de8ff', 26, 22, 1.6); lc.position.set(-5, 2, 4); scene.add(lc);
  const lp = new THREE.PointLight('#c64dff', 26, 22, 1.6); lp.position.set(5, 1, 4); scene.add(lp);
  const key = new THREE.DirectionalLight('#bcd2ff', 0.8); key.position.set(0, 4, 8); scene.add(key);
  const lights = [[lc, 26], [lp, 26], [key, 0.8]];

  const rig = new THREE.Group(); scene.add(rig);
  const wheel = new THREE.Group(); rig.add(wheel);         // tourne
  const cabins = new THREE.Group(); rig.add(cabins);       // nacelles (restent droites)

  const neonMats = [], haloMats = [];
  const neon = (gain) => { const m = keep(neonMaterial(E, gain)); neonMats.push(m); return m; };
  const halo = (op) => { const m = keep(haloMaterial(E, op)); haloMats.push(m); return m; };
  const metal = keep(darkMetal());

  // ── Roue : deux jantes néon + halos, anneau intérieur, rayons, nœuds et traverses
  for (const z of [ZR, -ZR]) {
    const front = z > 0;
    const rim = new THREE.Mesh(keep(new THREE.TorusGeometry(R, front ? 0.065 : 0.05, 12, 180)), neon(front ? 1 : 0.6));
    rim.position.z = z; wheel.add(rim);
    const h = new THREE.Mesh(keep(new THREE.TorusGeometry(R, 0.26, 10, 120)), halo(front ? 0.34 : 0.16));
    h.position.z = z; wheel.add(h);
  }
  const inner = new THREE.Mesh(keep(new THREE.TorusGeometry(R * 0.42, 0.035, 8, 120)), neon(0.75));
  inner.position.z = ZR; wheel.add(inner);
  {
    const parts = [];
    for (const z of [ZR, -ZR]) {
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const g = new THREE.BoxGeometry(R - 0.9, 0.07, 0.07);
        g.translate(0.9 + (R - 0.9) / 2, 0, 0); g.rotateZ(a); g.translate(0, 0, z);
        parts.push(g);
      }
    }
    for (let k = 0; k < N; k++) {
      const a = Math.PI / 2 + (k / N) * Math.PI * 2;
      const x = Math.cos(a) * R, y = Math.sin(a) * R;
      const bar = new THREE.CylinderGeometry(0.06, 0.06, ZF - 0.1 + ZR, 10).rotateX(Math.PI / 2);
      bar.translate(x, y, (ZF - 0.1 - ZR) / 2); parts.push(bar);
      for (const z of [ZR, -ZR]) parts.push(new THREE.SphereGeometry(0.12, 12, 10).translate(x, y, z));
    }
    // axe
    parts.push(new THREE.CylinderGeometry(0.22, 0.22, ZR * 2 + 0.5, 16).rotateX(Math.PI / 2));
    const m = new THREE.Mesh(keep(mergeGeometries(parts.map(g => g.toNonIndexed()))), metal);
    parts.forEach(g => g.dispose());
    wheel.add(m);
  }

  // ── Pieds en A (devant et derrière la roue) et socle
  {
    const parts = [], lines = [];
    const legW = 0.2, top = new THREE.Vector3(0, 0, 0);
    for (const z of [ZR + 0.12, -ZR - 0.12]) {
      for (const sx of [-1, 1]) {
        const bot = new THREE.Vector3(sx * 2.85, BASE_Y, z);
        const len = top.distanceTo(new THREE.Vector3(bot.x, bot.y, z));
        const g = new THREE.BoxGeometry(legW, len, 0.16);
        g.translate(0, -len / 2, 0); g.rotateZ(Math.atan2(bot.x, -bot.y)); g.translate(0, 0, z);
        parts.push(g);
        if (z > 0) {
          const l = new THREE.BoxGeometry(0.035, len * 0.86, 0.035);
          l.translate(0, -len * 0.53, 0); l.rotateZ(Math.atan2(bot.x, -bot.y)); l.translate(sx * 0.11, 0, z + 0.09);
          lines.push(l);
        }
      }
    }
    // socle
    parts.push(new THREE.BoxGeometry(7.6, 0.55, 2.6).translate(0, BASE_Y - 0.275, 0));
    parts.push(new THREE.BoxGeometry(8.1, 0.16, 3.0).translate(0, BASE_Y - 0.63, 0));
    rig.add(new THREE.Mesh(keep(mergeGeometries(parts.map(g => g.toNonIndexed()))), metal));
    parts.forEach(g => g.dispose());
    // filets néon du socle
    lines.push(new THREE.BoxGeometry(7.62, 0.035, 0.035).translate(0, BASE_Y - 0.02, 1.31));
    lines.push(new THREE.BoxGeometry(8.12, 0.04, 0.04).translate(0, BASE_Y - 0.71, 1.51));
    // filet d'énergie d'un flanc à l'autre du socle, dans le prolongement du câble
    lines.push(new THREE.BoxGeometry(7.62, 0.05, 0.03).translate(0, BASE_Y - 0.3, 1.31));
    rig.add(new THREE.Mesh(keep(mergeGeometries(lines.map(g => g.toNonIndexed()))), neon(1.1)));
    lines.forEach(g => g.dispose());
  }

  // ── Moyeu (ne tourne pas : le nom reste lisible)
  {
    const hub = new THREE.Mesh(keep(new THREE.CylinderGeometry(1.0, 1.0, 0.34, 48).rotateX(Math.PI / 2)), metal);
    hub.position.z = ZR + 0.3; rig.add(hub);
    const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(1.0, 0.045, 10, 96)), neon(1.15));
    ring.position.z = ZR + 0.49; rig.add(ring);
    const rh = new THREE.Mesh(keep(new THREE.TorusGeometry(1.0, 0.2, 8, 80)), halo(0.3));
    rh.position.z = ZR + 0.49; rig.add(rh);
    const tex = keep(textTexture((g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, '#0b1530'); gr.addColorStop(1, '#050913');
      g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); g.fill();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 104px Orbitron, Inter, sans-serif';
      g.shadowColor = 'rgba(95,233,255,0.85)'; g.shadowBlur = 20; g.fillStyle = '#ffffff';
      g.fillText('NOA', w / 2, h / 2 - 58);
      const tg = g.createLinearGradient(w * 0.15, 0, w * 0.85, 0); tg.addColorStop(0, '#ff7af0'); tg.addColorStop(1, '#b06bff');
      g.font = '900 86px Orbitron, Inter, sans-serif'; g.shadowColor = 'rgba(214,77,255,0.9)'; g.fillStyle = tg;
      g.fillText('SOULA', w / 2, h / 2 + 52);
    }, 512, 512));
    const face = new THREE.Mesh(keep(new THREE.CircleGeometry(0.94, 64)), keep(plateMaterial(E, tex, false)));
    face.position.z = ZR + 0.49; rig.add(face);
  }

  // ── Sol : grille qui s'efface + reflets colorés sous le socle
  {
    const m = keep(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { ...E, uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vP; varying vec3 vW; void main(){ vP = position.xy; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */ `${ENERGY_GLSL} varying vec2 vP; varying vec3 vW; uniform float uTime;
        void main(){
          vec2 p = vP; float r = length(p * vec2(0.55, 1.0));
          vec2 g = abs(fract(p * 0.85 + vec2(0.0, uTime*0.05)) - 0.5); float line = 1.0 - smoothstep(0.0, 0.035, min(g.x, g.y));
          float fade = 1.0 - smoothstep(2.0, 7.5, r);
          vec3 c = vec3(0.24,0.9,1.0) * line * 0.18 * fade;
          c += vec3(0.24,0.9,1.0) * exp(-pow(length(p - vec2(-2.4, 0.4)) / 2.4, 2.0)) * 0.22;
          c += vec3(0.78,0.3,1.0) * exp(-pow(length(p - vec2(2.4, 0.4)) / 2.4, 2.0)) * 0.22;
          c *= (energy(vW) - 0.1) / 0.9 * (1.0 + 0.8*surge(vW));
          gl_FragColor = vec4(c, max(max(c.r, c.g), c.b));
        }`,
    }));
    const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(18, 12)), m);
    floor.rotation.x = -Math.PI / 2; floor.position.y = BASE_Y - 0.72; rig.add(floor);
    neonMats.push(m);
  }

  // ── Nacelles
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const texCache = new Map();
  const loadPhoto = (i) => {
    if (texCache.has(i)) return texCache.get(i);
    const entry = { tex: null, uv: new THREE.Vector4(1, 1, 0, 0), ready: false, waiters: [] };
    texCache.set(i, entry);
    loader.load(photos[i].src, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso);
      const ia = t.image.width / t.image.height, fa = FW / FH, fy = photos[i].fy ?? 0.45;
      if (ia > fa) { const sx = fa / ia; entry.uv.set(sx, 1, (1 - sx) * 0.5, 0); }
      else { const sy = ia / fa; entry.uv.set(1, sy, 0, (1 - sy) * (1 - fy)); }
      entry.tex = keep(t); entry.ready = true;
      entry.waiters.splice(0).forEach(f => f());
    });
    return entry;
  };
  const show = (cab, i) => {
    cab.photo = i;
    const e = loadPhoto(i);
    const apply = () => { if (cab.photo !== i) return; cab.mat.uniforms.map.value = e.tex; cab.mat.uniforms.uUv.value.copy(e.uv); cab.mat.uniforms.uHas.value = 1; };
    if (e.ready) apply(); else { cab.mat.uniforms.uHas.value = 0; e.waiters.push(apply); }
  };

  const bodyGeo = keep(new THREE.BoxGeometry(FW + 0.2, FH + 0.2, 0.2));
  const barGeo = keep(new THREE.BoxGeometry(0.06, FH * 0.62, 0.06));
  const barHaloGeo = keep(new THREE.CylinderGeometry(0.16, 0.16, FH * 0.62, 10));
  const edgeGeo = keep(new THREE.BoxGeometry(FW * 0.5, 0.035, 0.035));
  const knobGeo = keep(new THREE.SphereGeometry(0.1, 12, 10));
  const photoGeo = keep(new THREE.PlaneGeometry(FW, FH));
  const cabs = [];
  for (let k = 0; k < N; k++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, metal); g.add(body);
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(barGeo, neon(1)); b.position.set(sx * (FW / 2 + 0.1), 0, 0.12); g.add(b);
      const bh = new THREE.Mesh(barHaloGeo, halo(0.28)); bh.position.copy(b.position); g.add(bh);
      for (const sy of [-1, 1]) { const kn = new THREE.Mesh(knobGeo, metal); kn.position.set(sx * (FW / 2 + 0.1), sy * (FH / 2 + 0.1), 0.06); g.add(kn); }
    }
    for (const sy of [-1, 1]) { const e = new THREE.Mesh(edgeGeo, neon(0.7)); e.position.set(0, sy * (FH / 2 + 0.1), 0.11); g.add(e); }
    const mat = keep(photoMaterial(E));
    mat.uniforms.uSeed.value = k / N;
    const photo = new THREE.Mesh(photoGeo, mat);
    photo.position.z = 0.105; g.add(photo);
    photo.userData.cab = k;
    cabins.add(g);
    const cab = { g, mat, mesh: photo, k, a0: Math.PI / 2 - (k / N) * Math.PI * 2, photo: -1, flip: null, lift: 0, swing: Math.random() * 6 };
    cabs.push(cab);
    show(cab, k % photos.length);
  }
  // les autres photos se chargent ensuite, sans gêner le démarrage
  setTimeout(() => photos.forEach((_, i) => loadPhoto(i)), 1200);

  // ── Défilement des souvenirs : une nacelle se retourne et révèle une nouvelle photo
  let nextPhoto = N % photos.length, nextCab = 0, flipClock = 0;
  const pickNext = () => {
    const shown = new Set(cabs.map(c => c.photo));
    for (let n = 0; n < photos.length; n++) { const i = (nextPhoto + n) % photos.length; if (!shown.has(i)) { nextPhoto = (i + 1) % photos.length; return i; } }
    return -1;
  };

  // ── Interaction
  let W = 1, H = 1, angle = 0, vel = 0, hover = -1, featured = -1;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let drag = null;
  const pick = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(cabs.map(c => c.mesh), false)[0];
    return hit ? hit.object.userData.cab : -1;
  };
  // angle du pointeur autour du centre de la roue, à l'écran
  const center = new THREE.Vector3();
  const pointerAngle = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    center.set(0, 0, 0).applyMatrix4(rig.matrixWorld).project(camera);
    const px = r.left + (center.x + 1) / 2 * r.width, py = r.top + (1 - center.y) / 2 * r.height;
    return Math.atan2(-(cy - py), cx - px);
  };
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (drag) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.moved = true;
      // la roue suit le doigt : on la « prend » et on la fait tourner
      const a = pointerAngle(e.clientX, e.clientY);
      let d = a - drag.a; d = Math.atan2(Math.sin(d), Math.cos(d));
      const nowT = performance.now();
      angle += d; vel = d / Math.max(1 / 120, (nowT - drag.t) / 1000);
      drag.a = a; drag.t = nowT;
      return;
    }
    if (e.pointerType === 'mouse') {
      hover = pick(e.clientX, e.clientY);
      canvas.style.cursor = hover >= 0 ? 'pointer' : 'grab';
    }
  };
  const onDown = (e) => {
    drag = { x0: e.clientX, y0: e.clientY, a: pointerAngle(e.clientX, e.clientY), t: performance.now(), moved: false };
    vel = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignoré */ }
    if (e.pointerType === 'mouse') canvas.style.cursor = 'grabbing';
  };
  const onUp = (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.moved) { const k = pick(e.clientX, e.clientY); if (k >= 0) onOpen(cabs[k].photo); }
    if (performance.now() - d.t > 120) vel = 0;     // relâchée sans élan
    vel = THREE.MathUtils.clamp(vel, -3, 3);
    if (e.pointerType === 'mouse') canvas.style.cursor = hover >= 0 ? 'pointer' : 'grab';
  };
  const onLeave = () => { if (drag) return; hover = -1; pointer.tx = 0; pointer.ty = 0; };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointerleave', onLeave);

  // ── Cadrage
  const fit = () => {
    W = Math.max(1, host.clientWidth); H = Math.max(1, host.clientHeight);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // toute la roue (nacelles comprises) et le socle restent dans le cadre, quelle que soit la forme
    const needH = 11.4, needW = 9.6;
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const distH = (needH / 2) / Math.tan(vfov / 2);
    const distW = (needW / 2) / (Math.tan(vfov / 2) * camera.aspect);
    camera.userData.dist = Math.max(distH, distW);
    camera.updateProjectionMatrix();
  };
  fit();
  const ro = new ResizeObserver(fit); ro.observe(host);

  // ── Boucle
  const clock = new THREE.Timer();
  let t = 0, lastFeature = null;
  const tmp = new THREE.Vector3();
  renderer.setAnimationLoop((now) => {
    clock.update(now);
    const dt = Math.min(0.05, clock.getDelta());
    t += dt;
    // vitesse : rotation de croisière + élan donné à la main, qui s'amortit
    const cruise = reducedMotion ? -TURN * 0.35 : -TURN;
    if (!drag) { vel += (cruise - vel) * Math.min(1, dt * 1.4); angle += vel * dt; }
    wheel.rotation.z = angle;

    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3);
    rig.rotation.y = -0.2 + pointer.x * 0.22 + (reducedMotion ? 0 : Math.sin(t * 0.21) * 0.07);
    rig.rotation.x = 0.03 + pointer.y * 0.05;
    const dist = camera.userData.dist;
    camera.position.set(0, -0.55, dist);
    camera.lookAt(0, -0.75, 0);

    // nacelles : sur la jante, toujours droites, léger balancement
    let top = -1, topY = -1e9;
    for (const c of cabs) {
      const a = c.a0 + angle;
      const sw = reducedMotion ? 0 : Math.sin(t * 0.9 + c.swing) * 0.035 + vel * 0.02;
      c.g.position.set(Math.cos(a) * R, Math.sin(a) * R, ZF);
      c.g.rotation.z = sw;
      const target = c.k === hover ? 1 : 0;
      c.lift += (target - c.lift) * Math.min(1, dt * 8);
      const s = 1 + c.lift * 0.07;
      c.g.scale.setScalar(s);
      c.mat.uniforms.uLift.value = c.lift;
      c.mat.uniforms.uTime.value = t;
      if (c.flip) {
        c.flip.p = Math.min(1, c.flip.p + dt / FLIP_DUR);
        const p = c.flip.p;
        if (p >= 0.5 && !c.flip.swapped) { c.flip.swapped = true; show(c, c.flip.to); }
        const e = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);        // 0 → 1 → 0
        c.g.rotation.y = (p < 0.5 ? 1 : -1) * e * (Math.PI / 2);
        if (p >= 1) { c.flip = null; c.g.rotation.y = 0; }
      }
      c.g.getWorldPosition(tmp);
      if (tmp.y > topY) { topY = tmp.y; top = c.k; }
    }

    flipClock += dt;
    if (flipClock > (reducedMotion ? FLIP_EVERY * 2 : FLIP_EVERY)) {
      flipClock = 0;
      // la nacelle survolée ou « à la une » ne change pas pendant qu'on la regarde
      for (let n = 0; n < N; n++) {
        const c = cabs[(nextCab + n) % N];
        if (c.k === hover || c.k === top || c.flip) continue;
        const to = pickNext();
        if (to >= 0) { if (reducedMotion) show(c, to); else c.flip = { p: 0, to, swapped: false }; }
        nextCab = (c.k + 1) % N;
        break;
      }
    }

    // légende : la photo survolée, sinon celle tout en haut de la roue
    featured = hover >= 0 ? hover : top;
    const ph = cabs[featured]?.photo;
    if (ph != null && ph >= 0 && ph !== lastFeature) { lastFeature = ph; onFeature(photos[ph], ph, hover >= 0); }

    for (const m of neonMats) m.uniforms.uTime.value = t;
    for (const m of haloMats) m.uniforms.uTime.value = t;
    E.uNow.value = t;
    rig.updateMatrixWorld(); camera.updateMatrixWorld();
    E.uInlet.value.set(inletSide * INLET.x, INLET.y, INLET.z).applyMatrix4(rig.matrixWorld);
    const on = THREE.MathUtils.clamp((t - onAt) * 1.6, 0, 1);
    for (const [l, i] of lights) l.intensity = i * (0.18 + 0.82 * on);
    onFrame?.(dt, t);
    renderer.render(scene, camera);
  });

  const proj = new THREE.Vector3();
  return {
    canvas,
    // position à l'écran (px dans le canvas) de la prise du socle, côté -1 (gauche) ou 1 (droite)
    inlet(side) {
      inletSide = side;
      proj.set(side * INLET.x, INLET.y, INLET.z).applyMatrix4(rig.matrixWorld).project(camera);
      return { x: (proj.x + 1) / 2 * W, y: (1 - proj.y) / 2 * H };
    },
    // le courant arrive : allumage depuis la prise (une seule fois), puis une onde de lumière à chaque impulsion
    powerOn() { if (onAt === Infinity) { onAt = t; E.uOnT.value = t; } },
    surge() { E.uSurgeT.value = t; },
    get powered() { return onAt !== Infinity; },
    dispose() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      for (const d of disposables) d.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss?.();
      canvas.remove();
    },
  };
}
