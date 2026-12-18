// Câble d'alimentation de l'écran d'accueil : une prise branchée sur « NOA SOULA »,
// un câble qui descend jusqu'au socle de la grande roue, et des impulsions d'énergie
// qui y circulent. Chaque impulsion qui arrive envoie une onde de lumière dans la roue :
// ses néons sont « produits » par l'énergie du nom.
const NS = 'http://www.w3.org/2000/svg';
const FIRST_SHOT = 0.7;   // première impulsion (s après l'apparition de la roue)
const TRAVEL = 1.25;      // durée du trajet d'une impulsion, prise → roue
const EVERY = 1.6;        // une impulsion toutes les 1,6 s ensuite
const PULSES = 3;

const svgEl = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent?.appendChild(e);
  return e;
};

export function createPowerCable({ intro, title, stage, wheel, reducedMotion = false }) {
  const svg = svgEl('svg', { class: 'intro-power', 'aria-hidden': 'true', focusable: 'false' });
  const defs = svgEl('defs', {}, svg);
  const grad = svgEl('linearGradient', { id: 'pw-grad', gradientUnits: 'userSpaceOnUse' }, defs);
  [['0', '#5fe9ff'], ['0.55', '#3d7bff'], ['1', '#c64dff']].forEach(([o, c]) => svgEl('stop', { offset: o, 'stop-color': c }, grad));
  const body = svgEl('linearGradient', { id: 'pw-body', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
  [['0', '#24345f'], ['0.45', '#111b38'], ['1', '#070c1c']].forEach(([o, c]) => svgEl('stop', { offset: o, 'stop-color': c }, body));
  const path = svgEl('path', { id: 'pw-path', pathLength: '100' }, defs);
  const blur = svgEl('filter', { id: 'pw-blur', x: '-80%', y: '-80%', width: '260%', height: '260%' }, defs);
  svgEl('feGaussianBlur', { stdDeviation: '3.2' }, blur);

  // câble : gaine sombre, reflet, âme lumineuse, impulsions
  const cable = svgEl('g', { class: 'pw-cable' }, svg);
  const use = (cls, extra = {}) => svgEl('use', { href: '#pw-path', class: cls, ...extra }, cable);
  use('pw-sheath');
  use('pw-shine', { transform: 'translate(-0.8 -1.4)' });
  const core = use('pw-core');
  const pulses = [];
  for (let i = 0; i < PULSES; i++) pulses.push([use('pw-pulse-glow', { style: 'visibility:hidden' }), use('pw-pulse', { style: 'visibility:hidden' })]);

  // prise murale (contre le nom) + fiche branchée, dessinées pointe vers la droite, origine = face de la prise
  const plug = svgEl('g', { class: 'pw-plug' }, svg);
  const socketGlow = svgEl('rect', { class: 'pw-socket-glow', x: '-3', y: '-27', width: '15', height: '54', rx: '6', filter: 'url(#pw-blur)' }, plug);
  svgEl('rect', { class: 'pw-socket', x: '0', y: '-24', width: '9', height: '48', rx: '3' }, plug);
  svgEl('circle', { class: 'pw-socket-led', cx: '4.5', cy: '-17', r: '1.6' }, plug);
  for (const y of [-9.6, 6.4]) svgEl('rect', { class: 'pw-prong', x: '9', y: String(y), width: '6', height: '3.2', rx: '0.8' }, plug);
  svgEl('rect', { class: 'pw-body', x: '14', y: '-15', width: '27', height: '30', rx: '6.5' }, plug);
  svgEl('rect', { class: 'pw-band', x: '15.6', y: '-12', width: '2.2', height: '24', rx: '1.1' }, plug);
  for (const x of [25, 29, 33]) svgEl('line', { class: 'pw-grip', x1: String(x), y1: '-8.5', x2: String(x), y2: '8.5' }, plug);
  svgEl('path', { class: 'pw-relief', d: 'M40 -8.5 L53 -4.6 Q54.5 0 53 4.6 L40 8.5 Z' }, plug);

  // arrivée dans le flanc du socle (le câble passe derrière la roue) : éclair quand l'énergie entre
  const inlet = svgEl('g', { class: 'pw-inlet' }, svg);
  const inletFlash = svgEl('circle', { class: 'pw-inlet-flash', r: '16', filter: 'url(#pw-blur)' }, inlet);

  intro.insertBefore(svg, intro.querySelector('.intro-inner'));

  // ── géométrie : mesurée au redimensionnement (pas à chaque image)
  const L = { ok: false };
  const measure = () => {
    const sr = svg.getBoundingClientRect(), cr = stage.getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents(title);
    const lines = [...range.getClientRects()].filter(r => r.width > 4);
    if (!lines.length || !cr.width) { L.ok = false; return; }
    const last = lines.reduce((a, b) => (b.bottom > a.bottom + 2 || (Math.abs(b.bottom - a.bottom) <= 2 && b.right > a.right) ? b : a));
    const fs = parseFloat(getComputedStyle(title).fontSize) || 60;
    const right = last.right - fs * 0.11;                      // l'espacement des lettres déborde après le A
    const s = Math.min(1.35, Math.max(0.68, fs / 82));
    L.s = s;
    L.stage = { x: cr.left - sr.left, y: cr.top - sr.top, w: cr.width, h: cr.height };
    // la roue est à droite du nom (ordinateur, paysage) ou au-dessus (téléphone, tablette en portrait)
    L.vertical = cr.left < last.right - 20;
    if (!L.vertical) {
      L.o = { x: right - sr.left + Math.max(7, fs * 0.08), y: (last.top + last.bottom) / 2 - sr.top + fs * 0.04 };
      L.ang = 0;
    } else {
      L.o = { x: right - sr.left + 10 * s + 24 * s, y: last.bottom - sr.top - fs * 0.16 };
      L.ang = -90;
    }
    const cx = cr.left + cr.width / 2;
    L.side = right + 40 < cx ? -1 : 1;
    L.ok = true;
    plug.setAttribute('transform', `translate(${L.o.x.toFixed(1)} ${L.o.y.toFixed(1)}) rotate(${L.ang}) scale(${s.toFixed(3)})`);
    svg.style.setProperty('--pw-w', (3.6 + 2.4 * s).toFixed(2));
  };
  const ro = new ResizeObserver(measure);
  ro.observe(intro); ro.observe(title); ro.observe(stage);
  document.fonts?.ready.then(measure);
  measure();
  const remeasure = setInterval(measure, 1000);

  // ── énergie
  let fired = -1, arrived = -1, sparkT = -10, hitT = -10;
  if (reducedMotion) wheel.powerOn();

  const update = (dt, t) => {
    if (!L.ok) { svg.style.visibility = 'hidden'; return; }
    svg.style.visibility = '';
    const s = L.s, rad = L.ang * Math.PI / 180;
    const dir = { x: Math.cos(rad), y: Math.sin(rad) };
    const A = { x: L.o.x + dir.x * 54 * s, y: L.o.y + dir.y * 54 * s };
    const p = wheel.inlet(L.side);
    const B = { x: L.stage.x + p.x, y: L.stage.y + p.y };
    const d = Math.hypot(B.x - A.x, B.y - A.y);
    const sway = reducedMotion ? 0 : Math.sin(t * 0.8) * 3;
    let c1, c2;
    if (!L.vertical) {
      // le câble sort de la fiche, retombe sous son poids et rejoint la prise du socle par la gauche
      c1 = { x: A.x + Math.min(60, d * 0.18), y: A.y + d * 0.42 + sway };
      c2 = { x: B.x + L.side * d * 0.34, y: B.y + d * 0.2 - sway * 0.5 };
    } else {
      // fiche dressée : le câble monte vers le socle, juste au-dessus
      c1 = { x: A.x + 4, y: A.y - d * 0.45 };
      c2 = { x: B.x + L.side * (16 + d * 0.3), y: B.y + d * 0.25 + sway * 0.5 };
    }
    path.setAttribute('d', `M${A.x.toFixed(1)} ${A.y.toFixed(1)} C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${B.x.toFixed(1)} ${B.y.toFixed(1)}`);
    grad.setAttribute('x1', A.x.toFixed(1)); grad.setAttribute('y1', A.y.toFixed(1));
    grad.setAttribute('x2', B.x.toFixed(1)); grad.setAttribute('y2', B.y.toFixed(1));
    inlet.setAttribute('transform', `translate(${B.x.toFixed(1)} ${B.y.toFixed(1)}) scale(${s.toFixed(3)})`);

    // impulsions : la n-ième part à FIRST_SHOT + n·EVERY et arrive TRAVEL secondes plus tard
    const e = t - FIRST_SHOT;
    if (!reducedMotion) {
      const nFire = e >= 0 ? Math.floor(e / EVERY) : -1;
      if (nFire > fired) { fired = nFire; sparkT = t; }
      const nHit = e - TRAVEL >= 0 ? Math.floor((e - TRAVEL) / EVERY) : -1;
      if (nHit > arrived) { arrived = nHit; hitT = t; wheel.powerOn(); wheel.surge(); }
      for (let i = 0; i < PULSES; i++) {
        const n = nFire - i;
        const u = n >= 0 ? (e - n * EVERY) / TRAVEL : -1;
        const vis = u >= 0 && u <= 1.06;
        const head = u * 104;
        for (const el of pulses[i]) {
          el.style.visibility = vis ? '' : 'hidden';
          if (vis) el.style.strokeDashoffset = (4 - head).toFixed(2);
        }
      }
    }
    const powered = wheel.powered;
    core.style.opacity = powered ? (0.5 + 0.25 * Math.exp(-(t - hitT) * 4)).toFixed(3) : '0.12';
    const spark = Math.exp(-(t - sparkT) * 5);
    socketGlow.style.opacity = ((powered ? 0.35 : 0.2) + 0.6 * spark).toFixed(3);
    inletFlash.style.opacity = (0.85 * Math.exp(-(t - hitT) * 5)).toFixed(3);
  };

  return {
    update,
    dispose() { ro.disconnect(); clearInterval(remeasure); svg.remove(); },
  };
}
