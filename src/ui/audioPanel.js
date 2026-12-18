// Bouton de réglages (bas droite) + panneau de contrôle audio + message d'accueil sonore.
import { sound, TRACKS } from '../audio/sound.js';
import { svgIcon } from '../icons.js';

const $ = (s) => document.querySelector(s);

export function setupAudioUi() {
  const btn = $('#audio-btn'), panel = $('#audio-panel');
  btn.innerHTML = `${svgIcon('gear', 'ico gear')}<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>`;
  panel.innerHTML = `
    <div class="ap-head">
      <p class="ap-title">${svgIcon('waves')}Réglages audio</p>
      <button class="ap-close" aria-label="Fermer les réglages audio">${svgIcon('close')}</button>
    </div>
    <div class="ap-now">
      <button class="ap-toggle" aria-label="Lecture / pause de la musique"></button>
      <div class="ap-meta">
        <p class="ap-status" aria-live="polite"><span class="ap-dot"></span><span class="ap-status-t"></span></p>
        <p class="ap-track"><span class="ap-num"></span><span class="ap-name"></span></p>
      </div>
      <span class="eq ap-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    </div>
    <label class="ap-row" for="ap-music">
      <span class="ap-lbl">${svgIcon('music')}Volume musique</span><output class="ap-val" for="ap-music"></output>
    </label>
    <input id="ap-music" class="ap-range" type="range" min="0" max="100" step="1" />
    <button class="ap-next">${svgIcon('skip')}<span>Changer de musique</span></button>
    <label class="ap-row" for="ap-sfx">
      <span class="ap-lbl">${svgIcon('volume')}Effets sonores</span><output class="ap-val" for="ap-sfx"></output>
    </label>
    <input id="ap-sfx" class="ap-range" type="range" min="0" max="100" step="1" />
    <p class="ap-foot">Un swoosh accompagne chaque déplacement dans la ville. Son volume est indépendant de la musique.</p>`;

  const music = panel.querySelector('#ap-music'), sfx = panel.querySelector('#ap-sfx');
  const setFill = (input) => input.style.setProperty('--v', `${input.value}%`);
  music.addEventListener('input', () => { sound.setMusicVolume(music.value / 100); setFill(music); });
  sfx.addEventListener('input', () => { sound.setSfxVolume(sfx.value / 100); setFill(sfx); });
  panel.querySelector('.ap-next').addEventListener('click', () => sound.next());
  panel.querySelector('.ap-toggle').addEventListener('click', () => sound.toggle());

  const LABEL = { playing: 'Lecture en cours', loading: 'Chargement…', paused: 'Musique en pause', blocked: 'Touchez lecture pour démarrer', idle: 'Musique prête' };
  sound.onChange((s) => {
    const st = s.state;
    const live = st === 'playing' || st === 'loading';
    document.body.classList.toggle('music-on', st === 'playing');
    panel.dataset.state = st;
    panel.querySelector('.ap-status-t').textContent = LABEL[st];
    panel.querySelector('.ap-num').textContent = `Piste ${s.index + 1}/${TRACKS.length}`;
    panel.querySelector('.ap-name').textContent = s.track.title;
    const tg = panel.querySelector('.ap-toggle');
    tg.innerHTML = svgIcon(live ? 'pause' : 'play');
    tg.setAttribute('aria-label', live ? 'Mettre la musique en pause' : 'Lancer la musique');
    if (document.activeElement !== music) { music.value = Math.round(s.musicVolume * 100); setFill(music); }
    if (document.activeElement !== sfx) { sfx.value = Math.round(s.sfxVolume * 100); setFill(sfx); }
    panel.querySelector('output[for="ap-music"]').textContent = `${Math.round(s.musicVolume * 100)} %`;
    panel.querySelector('output[for="ap-sfx"]').textContent = `${Math.round(s.sfxVolume * 100)} %`;
    btn.setAttribute('aria-label', `Réglages audio · ${LABEL[st]} : ${s.track.title}`);
  });

  // Le panneau s'ouvre au-dessus du bouton, ou en dessous s'il manque de place (mobile, quartier ouvert).
  const place = () => {
    const r = btn.getBoundingClientRect();
    const h = panel.offsetHeight || 330;
    panel.style.right = `${Math.max(8, window.innerWidth - r.right)}px`;
    if (r.top - 10 >= h + 8) { panel.style.top = 'auto'; panel.style.bottom = `${window.innerHeight - r.top + 10}px`; panel.dataset.from = 'bottom'; }
    else { panel.style.bottom = 'auto'; panel.style.top = `${Math.min(r.bottom + 10, window.innerHeight - h - 8)}px`; panel.dataset.from = 'top'; }
  };
  const setOpen = (open) => {
    if (open) {
      panel.hidden = false;
      place();
      requestAnimationFrame(() => panel.classList.add('open'));
    } else {
      panel.classList.remove('open');
      setTimeout(() => { if (!panel.classList.contains('open')) panel.hidden = true; }, 300);
    }
    btn.setAttribute('aria-expanded', String(open));
    btn.classList.toggle('active', open);
  };
  const isOpen = () => panel.classList.contains('open');
  btn.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!isOpen()); if (isOpen()) closeWelcome(); });
  panel.querySelector('.ap-close').addEventListener('click', () => { setOpen(false); btn.focus(); });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !panel.contains(e.target) && !btn.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { setOpen(false); btn.focus(); e.stopImmediatePropagation(); } }, true);
  window.addEventListener('resize', () => { if (isOpen()) place(); });
  // le bouton se déplace avec l'interface (panneau de quartier sur mobile) : le panneau suit
  btn.addEventListener('transitionend', () => { if (isOpen()) place(); });

  // Les vidéos qui ont du son font s'effacer la musique pendant leur lecture.
  const audible = (v) => v.dataset.audio === '1' && !v.muted && v.volume > 0;
  const refreshDuck = () => sound.duck([...document.querySelectorAll('video')].some(v => !v.paused && !v.ended && audible(v)));
  ['play', 'playing', 'pause', 'ended', 'volumechange', 'emptied'].forEach(ev => document.addEventListener(ev, (e) => { if (e.target.tagName === 'VIDEO') refreshDuck(); }, true));
  document.addEventListener('panel:closed', refreshDuck);
}

// ── Message d'accueil de l'expérience sonore
let welcomeDone = null;
export function showWelcome() {
  const w = $('#welcome');
  w.innerHTML = `
    <span class="wl-corner tl"></span><span class="wl-corner tr"></span><span class="wl-corner bl"></span><span class="wl-corner br"></span>
    <p class="wl-k" id="welcome-k"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Expérience sonore</p>
    <p class="wl-text" id="welcome-text">J'ai cherché à créer à travers ce portfolio une véritable expérience sensorielle et immersive pour que vous appreniez à mieux me connaître. Vous vous apprêtez à entrer dans la ville représentative de ma vie. Ce site contient une piste musicale, si elle vous dérange, libre à vous de baisser ou d'augmenter son volume dans les réglages en bas à droite.</p>
    <div class="wl-actions">
      <button class="wl-go"><span>Poursuivre l'exploration</span>${svgIcon('next')}</button>
    </div>
    <button class="wl-close" aria-label="Fermer le message">${svgIcon('close')}</button>`;
  w.hidden = false;
  document.body.classList.add('welcome-open');
  requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('open')));
  w.querySelector('.wl-go').addEventListener('click', closeWelcome);
  w.querySelector('.wl-close').addEventListener('click', closeWelcome);
  setTimeout(() => { if (w.classList.contains('open')) w.querySelector('.wl-go').focus({ preventScroll: true }); }, 900);
  return new Promise((res) => { welcomeDone = res; });
}

export function closeWelcome() {
  const w = $('#welcome');
  if (w.hidden || !w.classList.contains('open')) return;
  w.classList.remove('open');
  w.classList.add('closing');
  document.body.classList.remove('welcome-open');
  setTimeout(() => { w.hidden = true; w.classList.remove('closing'); }, 600);
  welcomeDone?.(); welcomeDone = null;
}

export const welcomeOpen = () => { const w = $('#welcome'); return !w.hidden && w.classList.contains('open'); };
