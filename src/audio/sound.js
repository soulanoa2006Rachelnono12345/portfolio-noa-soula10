// Système sonore du portfolio : musique d'ambiance (3 pistes, une seule à la fois)
// et bruitages de vol synthétisés en direct (aucun fichier, aucune latence).
//
//  musique : <audio> → fondu de piste → atténuation (vidéos) → volume musique ┐
//  effets  : synthèse Web Audio ─────────────────────────────→ volume effets ─┴→ sortie

export const TRACKS = [
  { title: 'Chill House', src: 'media/audio/chill-house.mp3' },
  { title: 'OMW to Kick the Big Bad', src: 'media/audio/omw-to-kick-the-big-bad.mp3' },
  { title: 'Deep House Sunset', src: 'media/audio/deep-house-sunset.mp3' },
];

const STORE = 'noa-audio-v1';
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
        this._noise = this._makeNoise();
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
  _makeNoise() {
    const ctx = this.ctx, len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.35 + b * 2.2; }
    return buf;
  }

  // Un seul bruitage par déplacement, calé sur la durée réelle du vol du drone.
  // kind : 'district' (vers un quartier), 'home' (retour), 'intro' (descente), 'view' (recentrage)
  flight(dur, kind = 'district') {
    if (!this.ctx || this.sfxVolume <= 0.001 || this.ctx.state === 'closed' || document.hidden) return;
    const ctx = this.ctx, t0 = ctx.currentTime + 0.02;
    const level = { district: 0.55, home: 0.42, intro: 0.5, view: 0.22 }[kind] ?? 0.4;
    // le bruitage précédent s'efface s'il n'est pas terminé (jamais deux à la fois)
    if (this._flight) { const g = this._flight.gain; g.cancelScheduledValues(t0); g.setValueAtTime(g.value, t0); g.linearRampToValueAtTime(0, t0 + 0.12); }

    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(this.sfxGain);
    this._flight = bus;
    const end = t0 + dur;
    // enveloppe qui suit le profil de vitesse du drone (lent → rapide → lent)
    bus.gain.setValueAtTime(0, t0);
    bus.gain.linearRampToValueAtTime(level * 0.35, t0 + dur * 0.12);
    bus.gain.linearRampToValueAtTime(level, t0 + dur * 0.5);
    bus.gain.linearRampToValueAtTime(level * 0.3, t0 + dur * 0.85);
    bus.gain.linearRampToValueAtTime(0, end + 0.25);

    // 1. souffle de l'air : bruit filtré dont le filtre s'ouvre avec la vitesse
    const air = ctx.createBufferSource();
    air.buffer = this._noise; air.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(380, t0);
    bp.frequency.exponentialRampToValueAtTime(kind === 'home' ? 1500 : 2300, t0 + dur * 0.5);
    bp.frequency.exponentialRampToValueAtTime(320, end + 0.2);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const airGain = ctx.createGain(); airGain.gain.value = 0.55;
    air.connect(bp).connect(airGain);
    if (pan) {
      pan.pan.setValueAtTime(-0.35, t0);
      pan.pan.linearRampToValueAtTime(0.35, end);
      airGain.connect(pan).connect(bus);
    } else airGain.connect(bus);

    // 2. rotors du drone : deux oscillateurs légèrement désaccordés, filtrés
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 2;
    lp.frequency.setValueAtTime(260, t0);
    lp.frequency.linearRampToValueAtTime(900, t0 + dur * 0.5);
    lp.frequency.linearRampToValueAtTime(240, end);
    const hum = ctx.createGain(); hum.gain.value = 0.16;
    lp.connect(hum).connect(bus);
    const base = kind === 'home' ? 70 : 82;
    const oscs = [0, 7].map((det) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(base, t0);
      o.frequency.linearRampToValueAtTime(base * (kind === 'home' ? 1.35 : 1.7), t0 + dur * 0.5);
      o.frequency.linearRampToValueAtTime(base * 1.05, end);
      o.detune.value = det;
      o.connect(lp);
      return o;
    });

    const stopAt = end + 0.35;
    air.start(t0); air.stop(stopAt);
    oscs.forEach(o => { o.start(t0); o.stop(stopAt); });
    air.onended = () => { bus.disconnect(); if (this._flight === bus) this._flight = null; };

    // 3. arrivée dans un quartier : carillon holographique, fondu dans la fin du vol
    if (kind === 'district') this._chime(end - 0.12, level);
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
