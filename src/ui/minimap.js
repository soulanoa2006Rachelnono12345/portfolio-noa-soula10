import { isWater, DISTRICT_LAYOUT } from '../world/layout.js';

// Mini-carte « radar » : terre, quartiers, position et direction du drone.
export class Minimap {
  constructor(canvas, engine, districts, onSelect) {
    this.c = canvas;
    this.e = engine;
    this.districts = districts;
    this.onSelect = onSelect;
    this.size = 168;
    this.extent = 640;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.height = this.size * dpr;
    canvas.style.width = canvas.style.height = this.size + 'px';
    this.g = canvas.getContext('2d');
    this.g.scale(dpr, dpr);
    this.base = this._bake();
    this.last = 0;
    canvas.addEventListener('click', (ev) => this._click(ev));
  }

  toMap(x, z) { const s = this.size / (this.extent * 2); return [(x + this.extent) * s, (z + this.extent) * s]; }
  toWorld(px, py) { const s = (this.extent * 2) / this.size; return [px * s - this.extent, py * s - this.extent]; }

  _bake() {
    const N = 112;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    const img = g.createImageData(N, N);
    const land = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i / N) * this.extent * 2 - this.extent, z = (j / N) * this.extent * 2 - this.extent;
      land[j * N + i] = isWater(x, z) ? 0 : 1;
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, o = k * 4;
      const l = land[k];
      const edge = l && (!land[k - 1] || !land[k + 1] || !land[k - N] || !land[k + N]);
      const [r, g2, b, a] = edge ? [95, 233, 255, 230] : l ? [18, 40, 84, 230] : [4, 12, 30, 150];
      img.data.set([r, g2, b, a], o);
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  draw(t) {
    if (t - this.last < 1 / 20) return;
    this.last = t;
    const g = this.g, S = this.size;
    g.clearRect(0, 0, S, S);
    g.save();
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2); g.clip();
    g.imageSmoothingEnabled = true;
    g.drawImage(this.base, 0, 0, S, S);
    // balayage radar
    const a = (t * 0.8) % (Math.PI * 2);
    const grd = g.createConicGradient ? g.createConicGradient(a, S / 2, S / 2) : null;
    if (grd) {
      grd.addColorStop(0, 'rgba(95,233,255,0.28)');
      grd.addColorStop(0.12, 'rgba(95,233,255,0)');
      grd.addColorStop(1, 'rgba(95,233,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, S, S);
    }
    for (const d of this.districts) {
      const L = DISTRICT_LAYOUT[d.id];
      const [x, y] = this.toMap(L.x, L.z);
      const pulse = 4 + Math.sin(t * 3 + d.index) * 1.2;
      g.fillStyle = d.color; g.shadowColor = d.color; g.shadowBlur = 8;
      g.beginPath(); g.arc(x, y, pulse, 0, Math.PI * 2); g.fill();
      g.shadowBlur = 0;
      g.fillStyle = '#04101f';
      g.font = '700 7px Orbitron, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(d.index), x, y + 0.5);
    }
    // drone (caméra)
    const cam = this.e.camera.position;
    const look = this.e.director.look;
    const [cx, cy] = this.toMap(cam.x, cam.z);
    const ang = Math.atan2(look.z - cam.z, look.x - cam.x);
    g.save();
    g.translate(cx, cy); g.rotate(ang);
    const fov = g.createRadialGradient(0, 0, 0, 0, 0, 40);
    fov.addColorStop(0, 'rgba(255,255,255,0.35)'); fov.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = fov;
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 40, -0.45, 0.45); g.closePath(); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -4); g.lineTo(-2, 0); g.lineTo(-4, 4); g.closePath(); g.fill();
    g.restore();
    g.restore();
    g.strokeStyle = 'rgba(95,233,255,0.5)'; g.lineWidth = 1;
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2); g.stroke();
  }

  _click(ev) {
    const r = this.c.getBoundingClientRect();
    const px = ev.clientX - r.left, py = ev.clientY - r.top;
    let best = null, bd = 16;
    for (const d of this.districts) {
      const L = DISTRICT_LAYOUT[d.id];
      const [x, y] = this.toMap(L.x, L.z);
      const dd = Math.hypot(px - x, py - y);
      if (dd < bd) { bd = dd; best = d; }
    }
    if (best) { this.onSelect(best.id); return; }
    const e = this.e;
    if (e.director.mode !== 'free') return;
    const [wx, wz] = this.toWorld(px, py);
    const tgt = e.controls.target.clone();
    const off = e.camera.position.clone().sub(tgt);
    tgt.set(wx, 0, wz);
    e.director.tweenView(tgt.clone().add(off), tgt, 1.2);
  }
}
