import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildCity } from './city.js';
import { DroneDirector } from './director.js';
import { shared } from './materials.js';

export const HOME_VIEW = { pos: new THREE.Vector3(330, 800, 470), target: new THREE.Vector3(-30, 0, -30) };
// Sur écran étroit (portrait), on recule pour faire tenir toute l'île.
export function portraitFactor() {
  const a = window.innerWidth / window.innerHeight;
  return a < 1 ? 1 + (1 - a) * 3.2 : 1;
}
export function homeView() {
  const k = portraitFactor();
  if (k === 1) return { pos: HOME_VIEW.pos.clone(), target: HOME_VIEW.target.clone() };
  // en portrait : vue plus aérienne, l'île remplit mieux la hauteur de l'écran
  const target = new THREE.Vector3(-25, 0, -10);
  const dir = new THREE.Vector3(0.22, 0.93, 0.3).normalize();
  return { pos: target.clone().addScaledVector(dir, 1000 * k), target };
}

export function detectQuality() {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const mem = navigator.deviceMemory || 8;
  const cores = navigator.hardwareConcurrency || 8;
  if (small || mem <= 4 || cores <= 4) return 'low';
  return 'high';
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch { return false; }
}

export class Engine {
  constructor(container, { quality, districts, reducedMotion }) {
    this.container = container;
    this.quality = quality;
    this.reducedMotion = reducedMotion;
    this.frameHooks = [];
    this.listeners = {};
    this.hovered = null;

    const hi = quality === 'high';
    this.maxPR = hi ? 1.75 : 1.25;
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.maxPR));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = shared.uFogColor.value.clone();
    this.scene = scene;

    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 2, 16000);
    camera.position.set(0, 1500, 1500);
    this.camera = camera;

    this.city = buildCity(scene, { quality, districts, pixelRatio: renderer.getPixelRatio() });

    // Post-traitement : halo lumineux (bloom) sur les néons
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: hi ? 4 : 0 });
    const composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), hi ? 0.5 : 0.42, 0.5, 0.52);
    composer.addPass(this.bloom);
    composer.addPass(new OutputPass());
    this.composer = composer;
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(window.innerWidth, window.innerHeight);

    // Navigation libre : glisser pour se déplacer, molette/pincer pour zoomer
    const controls = new MapControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.screenSpacePanning = false;
    controls.minDistance = 70;
    controls.maxDistance = 1250 * portraitFactor();
    controls.maxPolarAngle = 1.22;
    controls.minPolarAngle = 0.12;
    controls.zoomToCursor = true;
    controls.zoomSpeed = 1.1;
    controls.panSpeed = 1.1;
    controls.rotateSpeed = 0.6;
    controls.target.copy(HOME_VIEW.target);
    controls.enabled = false;
    this.controls = controls;

    this.director = new DroneDirector(this);
    shared.uFogDensity.value = 0.00105 / portraitFactor();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this._bindPointer();

    window.addEventListener('resize', () => this.resize());
    this.timer = new THREE.Timer();
    this.timer.connect?.(document);
    this.fps = { frames: 0, time: 0, checked: false };
    renderer.setAnimationLoop(() => this.tick());
  }

  on(evt, fn) { (this.listeners[evt] ||= []).push(fn); }
  once(evt, fn) { const w = (...a) => { this.listeners[evt] = this.listeners[evt].filter(f => f !== w); fn(...a); }; this.on(evt, w); }
  emit(evt, ...a) { [...(this.listeners[evt] || [])].forEach(f => f(...a)); }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.controls.maxDistance = 1250 * portraitFactor();
    shared.uFogDensity.value = 0.00105 / portraitFactor();
  }

  tick() {
    this.timer.update();
    const dt = Math.min(this.timer.getDelta(), 0.1);
    const t = this.timer.getElapsed();
    this.director.update(dt, t);
    if (this.controls.enabled) {
      this.controls.update();
      // garder la caméra au-dessus de la ville
      const tg = this.controls.target;
      const r = Math.hypot(tg.x, tg.z);
      if (r > 620) { tg.x *= 620 / r; tg.z *= 620 / r; }
      tg.y = 0;
    }
    this.city.update(t, dt, this.camera);
    this.composer.render();
    for (const f of this.frameHooks) f(dt, t);
    this._watchPerf(dt);
  }

  // Abaisse la résolution si l'appareil peine (moins de 40 images/s).
  _watchPerf(dt) {
    const f = this.fps;
    if (f.checked) return;
    f.frames++; f.time += dt;
    if (f.time > 4) {
      const fps = f.frames / f.time;
      if (fps < 40) {
        const pr = Math.max(0.75, this.renderer.getPixelRatio() * 0.7);
        this.renderer.setPixelRatio(pr);
        this.composer.setPixelRatio(pr);
        this.resize();
        if (fps < 25) this.bloom.enabled = false;
        f.frames = 0; f.time = 0;
        f.retries = (f.retries || 0) + 1;
        if (f.retries > 2) f.checked = true;
      } else f.checked = true;
    }
  }

  project(v3) {
    const v = v3.clone().project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, behind: v.z > 1, dist: this.camera.position.distanceTo(v3) };
  }

  // Renvoie le quartier visé et, s'il y en a un, l'élément cliquable (bâtiment, écran…)
  _pick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    // les bâtiments ne sont cliquables qu'une fois assez proche pour les distinguer
    const close = this.director.mode === 'district' || this.camera.position.y < 420;
    if (close) {
      const s = this.raycaster.intersectObjects(this.city.spotMeshes, false)[0];
      if (s) return { id: s.object.userData.districtId, spot: s.object.userData.spot };
    }
    const hit = this.raycaster.intersectObjects(this.city.hitMeshes, false)[0];
    return hit ? { id: hit.object.userData.districtId, spot: null } : null;
  }

  _bindPointer() {
    const el = this.renderer.domElement;
    let down = null;
    el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; this.emit('interact'); });
    el.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 8 || this.director.busy) return;
      const p = this._pick(e);
      if (p) this.emit('select', p.id, p.spot);
    });
    el.addEventListener('wheel', () => this.emit('interact'), { passive: true });
    let last = 0;
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      const now = performance.now();
      if (now - last < 60) return;
      last = now;
      const p = this.director.busy ? null : this._pick(e);
      const id = p?.id ?? null, spot = p?.spot ?? null;
      if (id !== this.hovered || spot !== this.hoveredSpot) {
        this.hovered = id;
        this.hoveredSpot = spot;
        el.style.cursor = id ? 'pointer' : '';
        this.emit('hover', id, spot);
      }
      if (spot) this.emit('tip', spot, e.clientX, e.clientY);
    });
    el.addEventListener('pointerleave', () => { if (this.hovered) { this.hovered = null; this.hoveredSpot = null; el.style.cursor = ''; this.emit('hover', null, null); } });
  }

  zoom(factor) {
    if (!this.controls.enabled) return;
    const c = this.controls;
    const off = this.camera.position.clone().sub(c.target);
    const len = THREE.MathUtils.clamp(off.length() * factor, c.minDistance, c.maxDistance);
    this.director.tweenView(c.target.clone().add(off.setLength(len)), c.target.clone(), 0.6, null);
  }
}
