// Circulation d'un quartier : boulevard giratoire (sens antihoraire, circulation à droite),
// avenues d'entrée/sortie, détours pour se garer ou déposer quelqu'un.
//
// Le boulevard est découpé en « créneaux » qui avancent à vitesse constante. Chaque voiture
// possède son propre créneau : elle y entre depuis son avenue, le quitte pour se garer et
// le retrouve exactement à temps en repartant. Deux voitures ne se chevauchent donc jamais.
import { Path, Route } from './core.js';

const TAU = Math.PI * 2;

export class Traffic {
  constructor({ ringR, v = 12, slots = 12, farR = 150, links }) {
    this.ringR = ringR; this.v = v; this.slots = slots; this.farR = farR;
    this.links = links; // [{ ang, lane }]
    this.Lr = TAU * ringR;
    this.P = this.Lr / v;
    this.slotLen = this.Lr / slots;
    this.used = new Set();
  }
  ringPt(a, r = this.ringR) { return [Math.cos(a) * r, Math.sin(a) * r]; }
  // abscisse sur le boulevard dans le sens de circulation (angle décroissant)
  sigma(a) { const s = (-a * this.ringR) % this.Lr; return s < 0 ? s + this.Lr : s; }
  arc(a1, a2) {
    // de a1 vers a2 en décroissant
    while (a2 > a1) a2 -= TAU;
    const pts = [];
    const n = Math.max(2, Math.ceil((a1 - a2) / 0.05));
    for (let i = 0; i <= n; i++) pts.push(this.ringPt(a1 + (a2 - a1) * (i / n)));
    return new Path(pts);
  }
  laneIn(l, r) { const a = l.ang; return [Math.cos(a) * r + l.lane * Math.sin(a), Math.sin(a) * r - l.lane * Math.cos(a)]; }
  laneOut(l, r) { const a = l.ang; return [Math.cos(a) * r - l.lane * Math.sin(a), Math.sin(a) * r + l.lane * Math.cos(a)]; }

  freeSlot(pref) {
    for (let k = 0; k < this.slots; k++) { const s = (pref + k * 5) % this.slots; if (!this.used.has(s)) { this.used.add(s); return s; } }
    return null;
  }

  // Itinéraire complet d'une voiture : avenue → boulevard (→ détour) → avenue
  route({ from, to, detour = null, slot = 0, minHide = 4 }) {
    const v = this.v, R = this.ringR;
    const k = this.freeSlot(slot);
    if (k === null) return null;
    const A = this.links[from], X = this.links[to];
    const aE = A.ang - 0.22, aX = X.ang + 0.22;
    const approach = new Path([this.laneIn(A, this.farR), this.laneIn(A, R + 26), this.laneIn(A, R + 9), this.ringPt(A.ang - 0.1, R), this.ringPt(aE, R)], { smooth: 1.5 });
    const exit = new Path([this.ringPt(aX, R), this.ringPt(X.ang + 0.1, R), this.laneOut(X, R + 9), this.laneOut(X, R + 26), this.laneOut(X, this.farR)], { smooth: 1.5 });
    const legs = [];
    const hide = { type: 'hide', dur: 0, at: [0, 0, 0] };
    legs.push(hide);
    legs.push({ type: 'move', path: approach, v, fadeIn: 12 });
    let aEnd = aX;
    while (aEnd > aE) aEnd -= TAU;
    if (aE - aEnd < 0.5) aEnd -= TAU; // jamais de demi-tour immédiat
    if (detour) {
      let aA = detour.aA, aB = detour.aB;
      while (aA > aE) aA -= TAU;
      while (aB > aA) aB -= TAU;
      if (aB < aEnd) aEnd -= TAU;
      legs.push({ type: 'move', path: this.arc(aE, aA), v });
      const dl = detour.legs.map(l => ({ ...l }));
      const r = new Route(dl);
      const drive = r.period - dl.filter(l => l.type === 'wait' && l.flex).reduce((a, l) => a + l.dur, 0);
      const arcT = ((aA - aB) * R) / v;
      let wait = arcT - drive;
      while (wait < detour.minWait) wait += this.P;
      const flex = dl.filter(l => l.flex);
      flex.forEach(l => { l.dur = wait / flex.length; });
      legs.push(...dl);
      legs.push({ type: 'move', path: this.arc(aB, aEnd), v });
    } else {
      legs.push({ type: 'move', path: this.arc(aE, aEnd), v });
    }
    legs.push({ type: 'move', path: exit, v, fadeOut: 12 });
    const tmp = new Route(legs.map(l => ({ ...l })));
    let rest = tmp.period;
    hide.dur = Math.ceil((rest + minHide) / this.P) * this.P - rest;
    const route = new Route(legs);
    // arrivée sur le boulevard au moment où le créneau k passe au point d'entrée
    const tArr = hide.dur + approach.length / v;
    route.offset = tArr - (this.sigma(aE) - k * this.slotLen) / v;
    return route;
  }
}
