import * as THREE from 'three';
import { homeView } from './engine.js';

const UP = new THREE.Vector3(0, 1, 0);
const easeInOutCubic = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const smooth = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Pilote de caméra « drone » : vols le long de courbes, plongée vers le
// quartier, inclinaison dans les virages, accélération perçue (FOV).
export class DroneDirector {
  constructor(engine) {
    this.e = engine;
    this.cam = engine.camera;
    this.anim = null;
    this.mode = 'intro';
    this.look = new THREE.Vector3();
    this.roll = 0;
    this.fov = 48;
    this.speed = 0;
    this.orbit = null;
    this.freeView = null;
    this._lastPos = new THREE.Vector3();
  }

  get busy() { return !!this.anim; }

  // ── Boucle
  update(dt, t) {
    const cam = this.cam;
    this._lastPos.copy(cam.position);
    if (this.anim) {
      const a = this.anim;
      a.p = Math.min(1, a.p + dt / a.dur);
      const u = a.ease(a.p);
      cam.position.copy(a.curve.getPointAt(u));
      a.lookFn(u, this.look);
      cam.up.copy(UP);
      cam.lookAt(this.look);
      if (!this.e.reducedMotion) {
        // inclinaison dans les virages
        const t1 = a.curve.getTangentAt(Math.min(0.999, u));
        const t2 = a.curve.getTangentAt(Math.min(1, u + 0.03));
        const turn = Math.atan2(t1.x * t2.z - t1.z * t2.x, t1.x * t2.x + t1.z * t2.z);
        const target = THREE.MathUtils.clamp(-turn * 6, -0.32, 0.32) * Math.sin(Math.PI * u);
        this.roll += (target - this.roll) * Math.min(1, dt * 4);
        cam.rotateZ(this.roll);
      }
      if (a.p >= 1) {
        this.anim = null;
        this.roll = 0;
        a.onDone?.();
        if (!this.anim) this.e.emit('idle');
      }
    } else if (this.mode === 'district' && this.orbit) {
      // lente orbite cinématique autour du monument
      // lent balancement face au quartier : la scène reste toujours vue de face
      const o = this.orbit;
      o.t = (o.t || 0) + dt;
      o.angle = o.base + Math.sin(o.t * 0.085) * 0.5;
      const bob = Math.sin(t * 0.6) * 3;
      cam.position.set(o.center.x + Math.cos(o.angle) * o.radius, o.height + bob, o.center.z + Math.sin(o.angle) * o.radius);
      const off = o.lookOffset;
      const right = new THREE.Vector3(-Math.sin(o.angle + Math.PI), 0, Math.cos(o.angle + Math.PI));
      this.look.copy(o.focus).addScaledVector(right, off);
      cam.up.copy(UP);
      cam.lookAt(this.look);
    } else if (this.mode === 'free') {
      this.look.copy(this.e.controls.target);
    }

    // vitesse → champ de vision et effet de vitesse
    const v = cam.position.distanceTo(this._lastPos) / Math.max(dt, 1e-3);
    this.speed += (v - this.speed) * Math.min(1, dt * 5);
    const targetFov = this.e.reducedMotion ? 48 : 48 + THREE.MathUtils.clamp(this.speed / 38, 0, 17);
    this.fov += (targetFov - this.fov) * Math.min(1, dt * 3);
    if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    this.e.emit('speed', THREE.MathUtils.clamp((this.speed - 90) / 500, 0, 1));
  }

  _fly(points, lookFn, dur, onDone, kind = 'view') {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    if (curve.getLength() < 0.5) { this.anim = null; onDone?.(); return; }
    if (this.e.reducedMotion) dur = Math.min(dur, 0.9);
    this.anim = { curve, lookFn, dur, p: 0, ease: easeInOutCubic, onDone };
    // un vol = un bruitage, calé sur sa durée réelle (le zoom reste silencieux)
    if (kind) this.e.emit('flight', { kind, dur });
  }

  // ── Introduction : descente depuis la stratosphère
  intro(onDone) {
    const H = homeView();
    const start = new THREE.Vector3(-900, 1800, 1500);
    this.cam.position.copy(start);
    const lookStart = new THREE.Vector3(0, 0, 0);
    this.look.copy(lookStart);
    this.mode = 'flying';
    this._fly(
      [start, new THREE.Vector3(-650, 1250, 1150), new THREE.Vector3(-250, 950, 850), H.pos],
      (u, out) => out.copy(lookStart).lerp(H.target, smooth(0.2, 1, u)),
      4.6,
      () => this._enterFree(H.target),
      'intro',
    );
  }

  _enterFree(target) {
    this.mode = 'free';
    this.e.controls.target.copy(target);
    this.e.controls.enabled = true;
    this.e.controls.update();
  }

  // ── Vol vers un quartier
  flyToDistrict(d, { panelSide = 'right' } = {}) {
    const cam = this.cam.position.clone();
    if (this.mode === 'free') this.freeView = { pos: cam.clone(), target: this.e.controls.target.clone() };
    this.e.controls.enabled = false;
    this.orbit = null;
    this.mode = 'flying';

    const center = d.center;
    let dirH = new THREE.Vector3(center.x - cam.x, 0, center.z - cam.z);
    const D = dirH.length();
    if (D < 40) this.cam.getWorldDirection(dirH).setY(0);
    dirH.normalize();
    // chaque quartier a son angle de vue : on arrive face à sa façade principale
    if (d.viewAngle != null) dirH.set(-Math.cos(d.viewAngle), 0, -Math.sin(d.viewAngle));

    const vd = d.viewDist;
    const endH = vd * 0.5 + d.focus.y * 0.35;
    const end = center.clone().addScaledVector(dirH, -vd).setY(endH);
    const right = new THREE.Vector3(-dirH.z, 0, dirH.x);
    const lookOffset = panelSide === 'right' ? vd * 0.3 : panelSide === 'bottom' ? 0 : 0;
    const finalLook = d.focus.clone().addScaledVector(right, lookOffset);
    if (panelSide === 'bottom') finalLook.y -= vd * 0.18;

    const pts = [cam];
    const startLook = this.look.clone();
    if (cam.y < 260) {
      // depuis un quartier : on reprend de l'altitude pour survoler la ville
      const apex = cam.clone().lerp(end, 0.4);
      apex.y = Math.max(cam.y, endH) + THREE.MathUtils.clamp(D * 0.28, 70, 220);
      pts.push(apex);
    } else {
      const p1 = cam.clone().lerp(end, 0.32);
      p1.y = THREE.MathUtils.lerp(cam.y, endH, 0.45);
      pts.push(p1);
    }
    if (D > vd * 2.1) {
      // passage en rase-mottes au-dessus des toits avant l'arrivée
      const skim = center.clone().addScaledVector(dirH, -vd * 1.75);
      skim.y = Math.max(78, endH * 0.75);
      pts.push(skim);
    }
    pts.push(end);

    const dur = THREE.MathUtils.clamp(2.1 + D / 850, 2.4, 3.8);
    const tmp = new THREE.Vector3();
    let curveRef = null;
    this._fly(pts, (u, out) => {
      curveRef ||= this.anim.curve;
      tmp.copy(curveRef.getPointAt(Math.min(1, u + 0.12)));
      tmp.y -= 30;
      out.copy(startLook).lerp(tmp, smooth(0.0, 0.3, u));
      out.lerp(finalLook, smooth(0.55, 1.0, u));
    }, dur, () => {
      this.mode = 'district';
      const off = new THREE.Vector3().subVectors(end, center);
      this.orbit = {
        center, focus: d.focus.clone(),
        radius: Math.hypot(off.x, off.z),
        angle: Math.atan2(off.z, off.x),
        base: Math.atan2(off.z, off.x),
        height: end.y,
        lookOffset,
      };
      if (panelSide === 'bottom') this.orbit.focus.y -= vd * 0.18;
      this.e.emit('arrived', d.id);
    }, 'district');
    this.e.emit('departed', d.id);
  }

  // ── Retour à la vue d'ensemble : le drone reprend de l'altitude
  flyHome() {
    const cam = this.cam.position.clone();
    const dest = this.freeView || homeView();
    this.orbit = null;
    this.mode = 'flying';
    const back = new THREE.Vector3(cam.x - this.look.x, 0, cam.z - this.look.z).normalize();
    const rise = cam.clone().addScaledVector(back, 70);
    rise.y += 110;
    const startLook = this.look.clone();
    this._fly([cam, rise, dest.pos.clone()], (u, out) => out.copy(startLook).lerp(dest.target, smooth(0.1, 0.9, u)), 2.4, () => {
      this._enterFree(dest.target);
      this.e.emit('home');
    }, 'home');
  }

  // ── Vue d'ensemble immédiate (bouton recentrer)
  recenter() {
    this.freeView = null;
    if (this.mode !== 'free') return;
    const H = homeView();
    this.tweenView(H.pos, H.target, 1.6);
  }

  // Transition courte (zoom, recentrage) en mode libre
  tweenView(pos, target, dur, kind = 'view') {
    const cam = this.cam.position.clone();
    const startT = this.e.controls.target.clone();
    this.e.controls.enabled = false;
    this.mode = 'flying';
    const mid = cam.clone().lerp(pos, 0.5);
    this._fly([cam, mid, pos], (u, out) => out.copy(startT).lerp(target, u), dur, () => this._enterFree(target), kind);
  }
}
