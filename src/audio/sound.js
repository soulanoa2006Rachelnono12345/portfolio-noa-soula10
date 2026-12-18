// Système sonore du portfolio : musique d'ambiance (3 pistes, une seule à la fois)
// et bruitage de transition (« swoosh ») à chaque déplacement entre les quartiers.
//
//  musique : <audio> → fondu de piste → atténuation (vidéos) → volume musique ┐
//  effets  : swoosh (fichier décodé une fois) + carillon ────→ volume effets ─┴→ sortie

export const TRACKS = [
  { title: 'Chill House', src: 'media/audio/chill-house.mp3' },
  { title: 'OMW to Kick the Big Bad', src: 'media/audio/omw-to-kick-the-big-bad.mp3' },
  { title: 'Deep House Sunset', src: 'media/audio/deep-house-sunset.mp3' },
];

const SWOOSH_SRC = 'media/audio/swoosh.mp3';
const STORE = 'noa-audio-v1';
// niveau du swoosh, calé sur celui de l'ancien bruitage de vol
const SWOOSH_GAIN = 0.16;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// courbe perceptive : le curseur paraît linéaire à l'oreille
const curve = (v) => Math.pow(clamp01(v), 2);

class SoundSystem {
  constructor() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { /* stockage indisponible */ }
    this.musicVolume = typeof saved.music === 'number' ? clamp01(saved.music) : 0.55;
    this.sfxVolume = typeof saved.sfx === 'number' ? clamp01(saved.sfx) : 0.7;
    this.index = 0;
    this.playing = false;      // la musique doit-elle jouer (choix du visiteur) ?
    this.started = false;
    this.ducked = false;
    this.listeners = new Set();
    this._switchToken = 0;
    this._flight = null;
    // le fichier du swoosh (15 Ko) est récupéré dès l'ouverture de la page ; il sera décodé à l'entrée
    this._swooshBytes = fetch(SWOOSH_SRC).then(r => { if (!r.ok) throw new Error('swoosh ' + r.status); return r.arrayBuffer(); });
    this._swooshBytes.catch(() => {});

    // Un seul élément audio pour toute la musique : deux pistes ne peuvent jamais se superposer.
    const el = this.el = new Audio();
    el.preload = 'auto';
    el.src = TRACKS[0].src;
    el.addEventListener('ended', () => this.next({ fade: false }));
    el.addEventListener('playing', () => this._emit());
    el.addEventListener('pause', () => this._emit());
    el.addEventListener('waiting', () => this._emit());
    el.addEventListener('error', () => { if (this.playing) setTimeout(() => this.next({ fade: false }), 400); });

    // onglet masqué → la musique se met en pause, puis reprend au retour
    document.addEventListener('visibilitychange', () => {
      if (!this.started) return;
      if (document.hidden) { this.el.pause(); this.ctx?.suspend?.(); }
      else { this.ctx?.resume?.(); if (this.playing) this._play(); }
    });
  }

  // À appeler dans le gestionnaire du clic « Entrer » : c'est l'interaction qui autorise le son.
  start() {
    if (this.started) return;
    this.started = true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      try {
        const ctx = this.ctx = new AC();
        this.out = ctx.createDynamicsCompressor();
        this.out.threshold.value = -6; this.out.ratio.value = 4;
        this.out.connect(ctx.destination);
        this.musicGain = ctx.createGain();
        this.duckGain = ctx.createGain();
        this.fadeGain = ctx.createGain();
        this.sfxGain = ctx.createGain();
        ctx.createMediaElementSource(this.el).connect(this.fadeGain);
        this.fadeGain.connect(this.duckGain).connect(this.musicGain).connect(this.out);
        this.sfxGain.connect(this.out);
        this.musicGain.gain.value = curve(this.musicVolume);
        this.sfxGain.gain.value = curve(this.sfxVolume) * 0.9;
        this.fadeGain.gain.value = 0;
        this._loadSwoosh();
        ctx.resume?.();
      } catch (err) {
        console.warn('Web Audio indisponible', err);
        this.ctx = null;
      }
    }
    if (!this.ctx) this.el.volume = curve(this.musicVolume);
    this.playing = true;
    this._play(1.6);
  }

  // ── Musique
  get track() { return TRACKS[this.index]; }
  get state() {
    if (!this.started) return 'idle';
    if (!this.playing) return 'paused';
    if (this.el.paused) return this._blocked ? 'blocked' : 'loading';
    if (this.el.readyState < 3) return 'loading';
    return 'playing';
  }

  _play(fadeIn = 0.8) {
    this._blocked = false;
    const p = this.el.play();
    if (p?.catch) p.catch((err) => { if (err?.name === 'NotAllowedError') { this._blocked = true; this._emit(); } });
    this._fadeTo(1, fadeIn);
    this._emit();
  }

  _fadeTo(v, dur) {
    if (!this.ctx) return;
    const g = this.fadeGain.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(v, t + Math.max(0.01, dur));
  }

  toggle() {
    if (!this.started) { this.start(); return; }
    if (this.playing && !this.el.paused) {
      this.playing = false;
      const tok = ++this._switchToken;
      this._fadeTo(0, 0.35);
      setTimeout(() => { if (tok === this._switchToken && !this.playing) this.el.pause(); this._emit(); }, this.ctx ? 360 : 0);
    } else {
      this.playing = true;
      this.ctx?.resume?.();
      this._play(0.6);
    }
    this._emit();
  }

  // Piste suivante (bouton « Changer de musique » ou fin de piste)
  next({ fade = true } = {}) {
    this.index = (this.index + 1) % TRACKS.length;
    this._save();
    if (!this.started) { this.el.src = this.track.src; this._emit(); return; }
    this.playing = true;
    const tok = ++this._switchToken;
    const swap = () => {
      if (tok !== this._switchToken) return; // clics rapides : seule la dernière demande compte
      this.el.src = this.track.src;
      this._play(fade ? 0.9 : 0.25);
    };
    if (fade && this.ctx && !this.el.paused) { this._fadeTo(0, 0.4); setTimeout(swap, 420); }
    else swap();
    this._emit();
  }

  setMusicVolume(v) {
    this.musicVolume = clamp01(v);
    if (this.ctx) this.musicGain.gain.setTargetAtTime(curve(this.musicVolume), this.ctx.currentTime, 0.03);
    else this.el.volume = curve(this.musicVolume);
    this._save(); this._emit();
  }

  setSfxVolume(v) {
    this.sfxVolume = clamp01(v);
    if (this.ctx) this.sfxGain.gain.setTargetAtTime(curve(this.sfxVolume) * 0.9, this.ctx.currentTime, 0.03);
    this._save(); this._emit();
  }

  // Une vidéo avec du son démarre : la musique s'efface, puis revient ensuite.
  duck(on) {
    if (this.ducked === on) return;
    this.ducked = on;
    document.body.classList.toggle('music-ducked', on);
    if (this.ctx) {
      const g = this.duckGain.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(on ? 0.04 : 1, t + (on ? 0.5 : 1.4));
    } else {
      this.el.volume = curve(this.musicVolume) * (on ? 0.05 : 1);
    }
  }

  onChange(fn) { this.listeners.add(fn); fn(this); return () => this.listeners.delete(fn); }
  _emit() { this.listeners.forEach(fn => fn(this)); }
  _save() {
    try { localStorage.setItem(STORE, JSON.stringify({ music: this.musicVolume, sfx: this.sfxVolume })); } catch { /* ignoré */ }
  }

  // ── Bruitages
  // Le swoosh est téléchargé et décodé une seule fois, dès l'entrée dans le site.
  _loadSwoosh() {
    if (this._swooshP) return this._swooshP;
    const ctx = this.ctx;
    this._swooshP = (this._swooshBytes || fetch(SWOOSH_SRC).then(r => r.arrayBuffer()))
      .then(ab => new Promise((res, rej) => ctx.decodeAudioData(ab.slice(0), res, rej)))
      .then(buf => { this._swoosh = buf; return buf; })
      .catch(err => { console.warn('Bruitage indisponible', err); return null; });
    return this._swooshP;
  }

  // Un swoosh par déplacement : il démarre juste après le clic, son pic tombe quand le drone accélère.
  // kind : 'district' (vers un quartier), 'home' (retour), 'intro' (descente), 'view' (recentrage)
  flight(dur, kind = 'district') {
    if (!this.ctx || this.sfxVolume <= 0.001 || this.ctx.state === 'closed' || document.hidden) return;
    if (!this._swoosh) {
      // pas encore décodé (tout premier vol) : on le joue dès qu'il est prêt, s'il n'est pas trop tard
      const asked = performance.now();
      this._swooshP?.then(buf => { if (buf && performance.now() - asked < 300) this.flight(dur - (performance.now() - asked) / 1000, kind); });
      return;
    }
    const ctx = this.ctx, tStart = ctx.currentTime + 0.02, t0 = tStart + Math.min(0.15, dur * 0.06);
    const level = { district: 1, home: 0.65, intro: 0.8, view: 0.36 }[kind] ?? 0.6;
    // le swoosh précédent s'efface s'il n'est pas terminé (jamais deux à la fois)
    if (this._flight) { const g = this._flight.gain; const now = ctx.currentTime; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + 0.08); }

    const bus = ctx.createGain();
    bus.gain.value = SWOOSH_GAIN * level;
    bus.connect(this.sfxGain);
    this._flight = bus;
    const src = ctx.createBufferSource();
    src.buffer = this._swoosh;
    src.connect(bus);
    src.start(t0);
    src.onended = () => { bus.disconnect(); if (this._flight === bus) this._flight = null; };

    // arrivée dans un quartier : carillon holographique discret, à la fin du vol
    if (kind === 'district') this._chime(tStart + dur - 0.12, 0.55);
  }

  _chime(at, level) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(this.sfxGain);
    [[880, 0], [1318.5, 0.09]].forEach(([f, dt]) => {
      const t = at + dt;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2.005;
      const e = ctx.createGain();
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(0.22 * level, t + 0.015);
      e.gain.exponentialRampToValueAtTime(0.0008, t + 1.1);
      const e2 = ctx.createGain(); e2.gain.value = 0.25;
      o.connect(e); o2.connect(e2).connect(e); e.connect(g);
      o.start(t); o2.start(t); o.stop(t + 1.2); o2.stop(t + 1.2);
    });
    g.gain.setValueAtTime(1, at);
    setTimeout(() => g.disconnect(), (at - ctx.currentTime + 1.6) * 1000);
  }
}

export const sound = new SoundSystem();
