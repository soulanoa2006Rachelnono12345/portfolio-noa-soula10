import '@fontsource/orbitron/500.css';
import '@fontsource/orbitron/700.css';
import '@fontsource/orbitron/900.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import './style.css';

import { DISTRICTS, ABOUT, PROFILE, WHEEL_PHOTOS } from './content.js';
import { svgIcon } from './icons.js';
import { DISTRICT_LAYOUT } from './world/layout.js';
import { renderPanel, setupLightbox } from './ui/panel.js';
import { Minimap } from './ui/minimap.js';
import { sound } from './audio/sound.js';
import { setupAudioUi, showWelcome, closeWelcome, welcomeOpen } from './ui/audioPanel.js';

const $ = (s) => document.querySelector(s);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isNarrow = () => window.innerWidth < 860;

// Chaque quartier reçoit sa couleur et son numéro.
DISTRICTS.forEach((d, i) => { d.color = DISTRICT_LAYOUT[d.id].color; d.index = i + 1; });
const byId = Object.fromEntries(DISTRICTS.map(d => [d.id, d]));

const state = { current: null, engine: null, entered: false, panelOpen: false };

// ─────────────────────────────────────────── Interface fixe
function buildHud() {
  // Contact
  $('#contact-btn').innerHTML = `<span class="pulse-dot"></span><span>Contact</span>`;
  $('#contact-panel').innerHTML = `
    <p class="cp-title">Restons en contact</p>
    <a class="cp-row" href="${PROFILE.phoneHref}">${svgIcon('phone')}<span><small>Téléphone</small>${PROFILE.phone}</span></a>
    <a class="cp-row" href="mailto:${PROFILE.email}">${svgIcon('mail')}<span><small>E-mail</small>${PROFILE.email}</span></a>
    <div class="cp-socials">${PROFILE.socials.map(s => `<a href="${s.href}" target="_blank" rel="noopener">${svgIcon(s.icon)}<span>${s.handle}</span></a>`).join('')}</div>`;
  const btn = $('#contact-btn'), panel = $('#contact-panel');
  const setContact = (open) => {
    panel.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); setContact(!panel.classList.contains('open')); });
  document.addEventListener('pointerdown', (e) => { if (!panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) setContact(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) { setContact(false); btn.focus(); e.stopImmediatePropagation(); } }, true);

  // Nom → panneau « Qui suis-je ? »
  $('#brand').innerHTML = `<span class="brand-avatar" aria-hidden="true"><img src="media/img/noa-avatar.webp" alt="" width="46" height="46" decoding="async"><b class="brand-q q1">?</b><b class="brand-q q2">?</b><b class="brand-q q3">?</b></span><span class="brand-text"><span class="brand-name">${PROFILE.name}</span><span class="brand-sub">${PROFILE.title} · Qui suis-je ?</span></span>`;
  $('#brand').addEventListener('click', () => openAbout());

  // Barre des quartiers
  $('#dock').innerHTML = DISTRICTS.map(d => `
    <button class="dock-btn" data-id="${d.id}" style="--c:${d.color}" aria-label="Quartier ${d.index} : ${d.name}">
      ${svgIcon(d.icon)}<span class="dock-num">0${d.index}</span><span class="dock-name">${d.name}</span>
    </button>`).join('');
  $('#dock').addEventListener('click', (e) => { const b = e.target.closest('.dock-btn'); if (b) openDistrict(b.dataset.id); });

  // Outils de carte
  $('#zoom-in').innerHTML = svgIcon('plus');
  $('#zoom-out').innerHTML = svgIcon('minus');
  $('#recenter').innerHTML = svgIcon('locate');
  $('#zoom-in').addEventListener('click', () => state.engine?.zoom(0.7));
  $('#zoom-out').addEventListener('click', () => state.engine?.zoom(1.4));
  $('#recenter').addEventListener('click', () => { if (state.current) closePanel(); else state.engine?.director.recenter(); });

  // Étiquettes 3D (boutons HTML projetés sur la ville)
  $('#labels').innerHTML = DISTRICTS.map(d => `
    <button class="label" data-id="${d.id}" style="--c:${d.color}" aria-label="Explorer le quartier ${d.name}">
      <span class="label-arrow" aria-hidden="true"></span>
      <span class="label-icon">${svgIcon(d.icon)}</span>
      <span class="label-text"><span class="label-num">Quartier 0${d.index}</span><span class="label-name">${d.name}</span><span class="label-sum">${d.summary}</span></span>
    </button>`).join('');
  $('#labels').addEventListener('click', (e) => { const b = e.target.closest('.label'); if (b) openDistrict(b.dataset.id); });
  $('#labels').addEventListener('pointerover', (e) => { const b = e.target.closest('.label'); if (b) highlight(b.dataset.id); });
  $('#labels').addEventListener('pointerout', (e) => { const b = e.target.closest('.label'); if (b) highlight(null); });

  setupAudioUi();
  setLocation(null);
}

function setLocation(d) {
  const el = $('#location');
  if (!d) {
    el.style.setProperty('--c', '#5fe9ff');
    el.innerHTML = `<span class="loc-dot"></span><span class="loc-k">Position</span><span class="loc-v">Vue d'ensemble de la ville</span>`;
  } else {
    el.style.setProperty('--c', d.color);
    el.innerHTML = `<span class="loc-dot"></span><span class="loc-k">${d.index ? 'Quartier 0' + d.index : 'Profil'}</span><span class="loc-v">${d.name}</span>`;
  }
  document.querySelectorAll('.dock-btn').forEach(b => b.setAttribute('aria-current', d && b.dataset.id === d.id ? 'true' : 'false'));
}

let hl = null;
function highlight(id) {
  if (hl === id) return;
  const e = state.engine;
  if (e && hl && hl !== state.current) e.city.districts[hl].setHighlight(0);
  hl = id;
  if (e && id) e.city.districts[id].setHighlight(1);
  document.querySelectorAll('.label').forEach(l => l.classList.toggle('hover', l.dataset.id === id));
  document.querySelectorAll('.dock-btn').forEach(l => l.classList.toggle('hover', l.dataset.id === id));
}

// ─────────────────────────────────────────── Navigation entre quartiers
function openDistrict(id, { focus = null } = {}) {
  const d = byId[id];
  if (!d || !state.entered) return;
  closeWelcome();
  const e = state.engine;
  if (e?.director.busy) { state.pending = id; state.pendingFocus = focus; return; }
  if (state.current === id && state.panelOpen) { if (focus) focusBlock(focus); return; }
  state.focus = focus;
  $('#hint').classList.remove('show');
  hidePanel();
  if (state.current && state.current !== id && e) e.city.districts[state.current].setHighlight(0);
  state.current = id;
  setLocation(d);
  document.body.classList.add('in-district');
  history.replaceState(null, '', '#' + id);
  if (!e) { showPanel(d); return; }
  e.city.districts[id].setHighlight(1);
  showArrivalTitle(d);
  e.director.flyToDistrict(e.city.districts[id], { panelSide: isNarrow() ? 'bottom' : 'right' });
}

// Un bâtiment, un écran ou un élément du décor ouvre la partie du portfolio qui lui correspond.
function activateSpot(id, spot) {
  hideTip();
  if (!spot) { openDistrict(id); return; }
  if (spot.action === 'video' && spot.video) { openVideo(spot.video, spot.label); return; }
  openDistrict(spot.district || id, { focus: spot.key });
}

// clé « type|mot » : premier bloc de ce type dont le texte contient le mot
function focusBlock(key) {
  const panel = $('#panel');
  const body = panel.querySelector('.panel-body');
  if (!body || !key) return;
  const [type, match = ''] = key.split('|');
  const blk = [...panel.querySelectorAll('.blk')].find(b => (!type || b.classList.contains('blk-' + type)) && b.textContent.toLowerCase().includes(match.toLowerCase()));
  if (!blk) return;
  blk.classList.add('in');
  const top = blk.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 16;
  body.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
  blk.classList.remove('flash');
  void blk.offsetWidth;
  blk.classList.add('flash');
}

// Info-bulle qui suit le pointeur au-dessus des bâtiments cliquables
const tip = document.createElement('div');
tip.id = 'tip';
tip.setAttribute('aria-hidden', 'true');
document.body.appendChild(tip);
function showTip(spot, x, y) {
  const d = byId[spot.district];
  tip.style.setProperty('--c', d?.color || '#5fe9ff');
  const html = `<span class="tip-k">${d ? d.name : ''}</span><span class="tip-v">${spot.label}</span><span class="tip-cta">${spot.action === 'video' ? 'Cliquer pour regarder' : 'Cliquer pour découvrir'}</span>`;
  if (tip._html !== html) { tip.innerHTML = html; tip._html = html; }
  tip.style.transform = `translate3d(${Math.round(x + 18)}px, ${Math.round(y + 14)}px, 0)`;
  tip.classList.add('show');
}
function hideTip() { tip.classList.remove('show'); }

// Lecteur vidéo plein écran (écrans géants du quartier Compétences)
const vmodal = document.createElement('div');
vmodal.id = 'vmodal';
vmodal.hidden = true;
vmodal.setAttribute('role', 'dialog');
vmodal.setAttribute('aria-label', 'Lecteur vidéo');
vmodal.innerHTML = `<button class="vm-close" aria-label="Fermer la vidéo">${svgIcon('close')}</button><figure><video playsinline controls loop controlslist="nodownload" data-audio="1"></video><figcaption></figcaption></figure>`;
document.body.appendChild(vmodal);
const vmVideo = vmodal.querySelector('video');
let vmOpener = null, vmOpenedAt = 0, vmWanted = false;
function openVideo(v, label) {
  vmOpener = document.activeElement;
  vmOpenedAt = performance.now(); vmWanted = true;
  vmVideo.src = v.src;
  vmVideo.poster = v.poster || '';
  vmodal.querySelector('figcaption').textContent = v.caption || label || '';
  vmodal.hidden = false;
  requestAnimationFrame(() => { if (vmWanted) vmodal.classList.add('open'); });
  vmVideo.currentTime = 0;
  vmVideo.play().catch(() => {});
  vmodal.querySelector('.vm-close').focus();
}
function closeVideo() {
  if (vmodal.hidden) return;
  vmWanted = false;
  vmVideo.pause();
  vmodal.classList.remove('open');
  setTimeout(() => { if (!vmodal.classList.contains('open')) { vmodal.hidden = true; vmVideo.removeAttribute('src'); vmVideo.load(); } }, 300);
  vmOpener?.focus?.();
}
vmodal.querySelector('.vm-close').addEventListener('click', closeVideo);
// sur écran tactile, le « clic fantôme » qui suit le toucher ne doit pas refermer le lecteur aussitôt
vmodal.addEventListener('click', (e) => { if (e.target === vmodal && performance.now() - vmOpenedAt > 600) closeVideo(); });

function openAbout() {
  if (!state.entered) return;
  if (state.engine?.director.busy) return;
  $('#hint').classList.remove('show');
  hidePanel();
  showPanel(ABOUT);
  setLocation(ABOUT);
  document.body.classList.add('in-about');
}

function closePanel() {
  const e = state.engine;
  if (e?.director.busy) return;
  const wasDistrict = !!state.current;
  hidePanel();
  document.body.classList.remove('in-about');
  history.replaceState(null, '', location.pathname + location.search);
  if (!wasDistrict) { setLocation(null); return; }
  if (e) e.city.districts[state.current].setHighlight(0);
  state.current = null;
  setLocation(null);
  if (e) e.director.flyHome();
  else document.body.classList.remove('in-district');
}

function showPanel(d) {
  const panel = $('#panel');
  const order = DISTRICTS.map(x => x.id);
  const i = order.indexOf(d.id);
  const prev = i >= 0 ? byId[order[(i + order.length - 1) % order.length]] : null;
  const next = i >= 0 ? byId[order[(i + 1) % order.length]] : null;
  panel.style.setProperty('--c', d.color);
  panel.innerHTML = renderPanel(d, { prev, next, total: DISTRICTS.length });
  panel.hidden = false;
  panel.scrollTop = 0;
  requestAnimationFrame(() => panel.classList.add('open'));
  state.panelOpen = true;
  panel.querySelector('[data-action="close"]').addEventListener('click', closePanel);
  panel.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => openDistrict(b.dataset.goto)));
  setTimeout(() => panel.querySelector('.panel-title')?.focus({ preventScroll: true }), 50);
  // apparition progressive des blocs
  const io = new IntersectionObserver((entries) => entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { root: panel.querySelector('.panel-body'), threshold: 0.08 });
  panel.querySelectorAll('.blk').forEach((b, k) => { b.style.setProperty('--d', `${Math.min(k, 4) * 70}ms`); io.observe(b); });
}

function hidePanel() {
  const panel = $('#panel');
  panel.querySelectorAll('video').forEach(v => v.pause());
  document.dispatchEvent(new Event('panel:closed'));
  panel.classList.remove('open');
  state.panelOpen = false;
  setTimeout(() => { if (!state.panelOpen) panel.hidden = true; }, 450);
}

function showArrivalTitle(d) {
  const t = $('#arrival');
  t.style.setProperty('--c', d.color);
  t.innerHTML = `<span class="arr-k">Approche · Quartier 0${d.index}</span><span class="arr-name" data-text="${d.name}">${d.name}</span><span class="arr-line"></span>`;
  t.classList.remove('show');
  void t.offsetWidth;
  t.classList.add('show');
}

// ─────────────────────────────────────────── Démarrage
async function boot() {
  buildHud();
  setupLightbox();
  const wheel = startPhotoWheel();
  const status = $('#boot-status');
  const bar = $('#boot-bar');
  const steps = ['Initialisation du moteur 3D', 'Génération des quartiers', 'Allumage des néons', 'Synchronisation des 6 zones'];
  let k = 0;
  const stepTimer = setInterval(() => { if (k < steps.length) { status.textContent = steps[k]; bar.style.width = `${(++k / steps.length) * 90}%`; } }, 380);

  const { webglAvailable, detectQuality, Engine } = await import('./world/engine.js');
  let engine = null;
  if (webglAvailable()) {
    try {
      await new Promise(r => setTimeout(r, 60));
      engine = new Engine($('#scene'), { quality: detectQuality(), districts: DISTRICTS, reducedMotion });
    } catch (err) {
      console.error(err);
      engine = null;
    }
  }
  if (!engine) {
    document.body.classList.add('no-webgl');
    $('#fallback-bg').style.backgroundImage = 'url(media/img/ville-reference.webp)';
  }
  state.engine = engine;
  if (engine && location.search.includes('debug')) window.__noa = { engine, state, openDistrict };

  await new Promise(r => setTimeout(r, Math.max(0, steps.length * 380 - 200)));
  clearInterval(stepTimer);
  bar.style.width = '100%';
  status.textContent = 'Ville prête';
  $('#enter').hidden = false;
  $('#enter').focus();

  if (engine) wireEngine(engine);

  const enter = () => {
    if (state.entered) return;
    state.entered = true;
    // le clic d'entrée est l'interaction qui autorise le son : la musique démarre ici
    sound.start();
    $('#intro').classList.add('gone');
    document.body.classList.add('entered');
    // la grande roue libère sa mémoire graphique une fois l'écran d'accueil effacé
    setTimeout(() => wheel.then(w => w?.dispose()), 1400);
    const deep = location.hash.slice(1);
    // message d'accueil sonore, affiché pendant la descente du drone
    const welcomed = new Promise(r => setTimeout(r, 700)).then(() => (state.current ? null : showWelcome()));
    const landed = engine ? new Promise(r => engine.once('idle', r)) : Promise.resolve();
    Promise.all([welcomed, landed]).then(() => {
      if (state.current) return;
      if (byId[deep]) openDistrict(deep);
      else $('#hint').classList.add('show');
    });
    if (engine) {
      engine.on('home', () => document.body.classList.remove('in-district'));
      engine.director.intro();
    }
  };
  $('#enter').addEventListener('click', enter);
}

// Grande roue de photos de l'écran d'accueil (canvas 3D séparé, chargé à part)
async function startPhotoWheel() {
  const fig = $('#intro-wheel');
  const shots = fig.querySelector('.wheel-shots');
  // chaque photo a son entrée dans la visionneuse (précédent / suivant)
  shots.innerHTML = WHEEL_PHOTOS.map(p => `<button class="shot" tabindex="-1" data-gallery="roue" data-src="${p.src}" data-caption="${p.caption}"><img alt="${p.alt}"></button>`).join('');
  try {
    const { webglAvailable } = await import('./world/engine.js');
    if (!webglAvailable()) throw new Error('WebGL indisponible');
    const [{ createPhotoWheel }, { createPowerCable }] = await Promise.all([import('./intro/photoWheel.js'), import('./intro/powerCable.js')]);
    if (state.entered) return null;
    const stage = fig.querySelector('.wheel-stage');
    let cable = null;
    const wheel = createPhotoWheel(stage, WHEEL_PHOTOS, {
      reducedMotion,
      onOpen: (i) => shots.children[i]?.click(),
      onFrame: (dt, t) => cable?.update(dt, t),
    });
    // la roue est alimentée par « NOA SOULA » : prise, câble et impulsions d'énergie
    try { cable = createPowerCable({ intro: $('#intro'), title: $('.intro-name'), stage, wheel, reducedMotion }); }
    catch (err) { console.warn(err); wheel.powerOn(); }
    return { dispose() { cable?.dispose(); wheel.dispose(); } };
  } catch (err) {
    console.warn(err);
    $('#intro').classList.add('no-wheel');
    return null;
  }
}

function wireEngine(engine) {
  const labels = [...document.querySelectorAll('.label')];
  window.addEventListener('resize', () => labels.forEach(l => { l._w = 0; l._h = 0; }));
  const place = labels.map(() => ({}));
  const anchors = labels.map(l => engine.city.districts[l.dataset.id].labelAnchor);
  const minimap = new Minimap($('#minimap'), engine, DISTRICTS, (id) => openDistrict(id));

  engine.on('select', (id, spot) => activateSpot(id, spot));
  engine.on('idle', () => {
    const id = state.pending, focus = state.pendingFocus;
    state.pending = null; state.pendingFocus = null;
    if (id && (id !== state.current || focus)) openDistrict(id, { focus });
  });
  engine.on('hover', (id, spot) => { highlight(id); if (!spot) hideTip(); });
  engine.on('tip', (spot, x, y) => showTip(spot, x, y));
  engine.on('interact', () => { $('#hint').classList.remove('show'); hideTip(); });
  engine.on('arrived', (id) => {
    if (state.current !== id) return;
    showPanel(byId[id]);
    if (state.focus) { const f = state.focus; state.focus = null; setTimeout(() => focusBlock(f), 520); }
  });
  engine.on('flight', ({ kind, dur }) => sound.flight(dur, kind));
  engine.on('speed', (s) => document.documentElement.style.setProperty('--speed', s.toFixed(3)));

  const margin = 56;
  engine.frameHooks.push((dt, t) => {
    const W = window.innerWidth, H = window.innerHeight;
    const topSafe = isNarrow() ? 120 : 90, botSafe = isNarrow() ? 150 : 130;
    labels.forEach((l, i) => {
      const p = engine.project(anchors[i]);
      let x = p.x, y = p.y;
      if (p.behind) { x = W - x; y = H - y; }
      const hx = 24;
      const off = p.behind || x < hx || x > W - hx || y < topSafe + 50 || y > H - botSafe;
      if (off) {
        // hors champ : l'étiquette se range au bord et pointe vers le quartier
        const cx = W / 2, cy0 = (topSafe + H - botSafe) / 2;
        const dx = x - cx, dy = y - cy0;
        const s = Math.min((W / 2 - margin) / Math.max(Math.abs(dx), 1e-3), ((H - topSafe - botSafe) / 2) / Math.max(Math.abs(dy), 1e-3));
        x = cx + dx * s; y = cy0 + dy * s;
        l.style.setProperty('--ang', `${Math.atan2(dy, dx)}rad`);
      }
      const sc = off ? 0.82 : THREE_clamp(900 / p.dist, 0.78, 1.12);
      l.classList.toggle('edge', off);
      const it = place[i];
      it.off = off; it.x = x; it.y = it.y0 = y; it.sc = sc; it.dist = p.dist;
      if (!off) {
        // l'étiquette reste entièrement à l'écran ; sa tige vise le monument
        // une étiquette survolée s'élargit (résumé) : on la mesure en direct
        const live = l.classList.contains('hover');
        it.w = (live ? l.offsetWidth : (l._w ||= l.offsetWidth)) * sc; it.h = (live ? l.offsetHeight : (l._h ||= l.offsetHeight)) * sc;
        it.bx = THREE_clamp(x - it.w / 2, 8, W - 8 - it.w);
      }
    });
    // deux étiquettes qui se chevauchent (petit écran) : la plus haute à l'écran remonte d'autant
    const vis = place.filter(it => !it.off).sort((a, b) => a.y - b.y);
    for (let pass = 0; pass < 2; pass++) {
      for (let a = 0; a < vis.length; a++) for (let b = a + 1; b < vis.length; b++) {
        const A = vis[a], B = vis[b];
        const ox = Math.min(A.bx + A.w, B.bx + B.w) - Math.max(A.bx, B.bx);
        const oy = Math.min(A.y, B.y) - Math.max(A.y - A.h, B.y - B.h);
        if (ox > 0 && oy > 0) A.y -= oy + 4;
      }
    }
    place.forEach((it, i) => {
      const l = labels[i];
      if (it.off) {
        l.style.transform = `translate3d(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${it.sc.toFixed(3)})`;
      } else {
        l.style.setProperty('--tail', `${((it.x - it.bx) / it.sc).toFixed(1)}px`);
        l.style.setProperty('--lift', `${((it.y0 - it.y) / it.sc).toFixed(1)}px`);
        l.style.transform = `translate3d(${it.bx.toFixed(1)}px, ${it.y.toFixed(1)}px, 0) translate(0, -100%) scale(${it.sc.toFixed(3)})`;
      }
      l.style.zIndex = String(Math.round(10000 - it.dist));
    });
    minimap.draw(t);
  });
}
const THREE_clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ─────────────────────────────────────────── Clavier
document.addEventListener('keydown', (e) => {
  if ($('#lightbox').classList.contains('open')) return;
  if (!state.entered) { if (e.key === 'Enter' && !$('#enter').hidden) $('#enter').click(); return; }
  if (!vmodal.hidden) { if (e.key === 'Escape') closeVideo(); return; }
  if (welcomeOpen() && e.key === 'Escape') { closeWelcome(); return; }
  if (e.key === 'Escape') { if (state.panelOpen || state.current) closePanel(); return; }
  if (e.target.closest('input, textarea')) return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= DISTRICTS.length) openDistrict(DISTRICTS[n - 1].id);
  if (state.panelOpen && state.current && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const order = DISTRICTS.map(x => x.id);
    const i = order.indexOf(state.current);
    openDistrict(order[(i + (e.key === 'ArrowRight' ? 1 : order.length - 1)) % order.length]);
  }
});

boot();
