import { svgIcon } from '../icons.js';

const esc = (s = '') => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const img = (src, alt, cls = '') => `<img class="${cls}" src="${src}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
const title = (t, k) => (t ? `<h3 class="blk-title">${k ? `<span class="blk-kicker">${esc(k)}</span>` : ''}${esc(t)}</h3>` : '');

let galleryId = 0;

const BLOCKS = {
  hero(b) {
    return `<div class="hero">
      ${b.image ? `<div class="hero-portrait">${img(b.image, 'Portrait de Noa Soula')}</div>` : ''}
      ${b.logo ? `<div class="hero-logo ${b.logoDark ? 'dark' : ''}">${img(b.logo, 'Logo')}</div>` : ''}
      <div class="hero-text">
        <p class="hero-title">${esc(b.title)}</p>
        ${b.subtitle ? `<p class="hero-sub">${esc(b.subtitle)}</p>` : ''}
        ${b.chips ? `<div class="chips">${b.chips.map(c => `<span class="chip">${esc(c)}</span>`).join('')}</div>` : ''}
      </div>
    </div>`;
  },
  text(b) {
    return `${title(b.title, b.kicker)}${b.paragraphs.map(p => `<p class="para">${esc(p)}</p>`).join('')}`;
  },
  list(b) {
    return `${title(b.title)}<ul class="list">${b.items.map(i => `<li><span class="li-mark"></span>${esc(i)}</li>`).join('')}</ul>`;
  },
  quote(b) {
    return `<blockquote class="quote"><span class="q-mark">“</span>${esc(b.text)}</blockquote>`;
  },
  tags(b) {
    return `${title(b.title)}<div class="chips big">${b.items.map(c => `<span class="chip">${esc(c)}</span>`).join('')}</div>`;
  },
  cards(b) {
    return `${title(b.title)}${b.intro ? `<p class="para muted">${esc(b.intro)}</p>` : ''}
      <div class="cards">${b.items.map(c => `
        <article class="card" tabindex="0">
          <div class="card-ico">${svgIcon(c.icon || 'spark')}</div>
          <h4>${esc(c.title)}</h4>
          <p>${esc(c.text)}</p>
        </article>`).join('')}</div>`;
  },
  timeline(b) {
    return `${title(b.title)}<ol class="timeline">${b.items.map(i => `
      <li class="${i.current ? 'current' : ''}">
        <span class="tl-node"></span>
        <span class="tl-date">${esc(i.date)}</span>
        <h4>${esc(i.title)}</h4>
        <span class="tl-place">${esc(i.place)}</span>
        <p>${esc(i.text)}</p>
      </li>`).join('')}</ol>`;
  },
  gallery(b) {
    const gid = `g${galleryId++}`;
    return `${title(b.title)}${b.note ? `<p class="para muted">${esc(b.note)}</p>` : ''}
      <div class="gallery ${b.layout || ''} n${b.items.length}">${b.items.map((it, k) => `
        <button class="shot" data-gallery="${gid}" data-index="${k}" data-src="${it.src}" data-caption="${esc(it.caption || '')}" aria-label="Agrandir : ${esc(it.alt)}">
          ${img(it.src, it.alt)}
          ${it.caption ? `<span class="shot-cap">${esc(it.caption)}</span>` : ''}
        </button>`).join('')}</div>`;
  },
  video(b) {
    return `${title(b.title)}<figure class="video ${b.featured ? 'featured' : ''}">
        <div class="video-frame">
          <video src="${b.src}" poster="${b.poster}" preload="none" playsinline controls controlslist="nodownload"${b.loop ? ' loop' : ''}${b.silent ? ' muted' : ''} data-audio="${b.silent ? '0' : '1'}"></video>
          <button class="video-play" aria-label="Lire la vidéo : ${esc(b.title || b.caption)}">${svgIcon('play')}</button>
        </div>
        ${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''}
      </figure>`;
  },
  feature(b) {
    return `<div class="feature">
      <h3 class="blk-title feature-title"><span class="feature-ico">${svgIcon(b.icon)}</span>${esc(b.title)}</h3>
      ${b.stat ? `<div class="stat-strip"><span class="stat-v">${esc(b.stat.value)}</span><span class="stat-l">${esc(b.stat.label)}</span></div>` : ''}
      ${b.paragraphs.map(p => `<p class="para">${esc(p)}</p>`).join('')}
      ${b.image ? `<button class="shot single" data-gallery="f${galleryId}" data-index="0" data-src="${b.image.src}" data-caption="${esc(b.image.caption || b.image.alt)}" aria-label="Agrandir : ${esc(b.image.alt)}">${img(b.image.src, b.image.alt)}${b.image.caption ? `<span class="shot-cap">${esc(b.image.caption)}</span>` : ''}</button>` : ''}
      ${b.badge ? `<div class="badge">${img(b.badge.logo, b.badge.alt || 'Logo Basic-Fit')}<span>${esc(b.badge.label)}</span></div>` : ''}
      ${b.link ? `<a class="link-btn" href="${b.link.href}" target="_blank" rel="noopener">${svgIcon(b.link.icon || 'tiktok')}${esc(b.link.label)}</a>` : ''}
    </div>`;
  },
  books(b) {
    return `${title(b.title)}<div class="books">${b.items.map(it => `
      <figure class="book" tabindex="0">
        <div class="book-cover">${img(it.src, `Couverture de « ${it.title} »`)}</div>
        <figcaption><strong>${esc(it.title)}</strong><span>${esc(it.author)}</span></figcaption>
      </figure>`).join('')}</div>`;
  },
  experience(b) {
    const gid = `x${galleryId++}`;
    return `<article class="exp">
      <header class="exp-head">
        ${b.logo ? `<div class="exp-logo">${img(b.logo, 'Logo ' + b.org)}</div>` : `<div class="exp-logo ico">${svgIcon('building')}</div>`}
        <div>
          <span class="exp-date">${esc(b.date)}</span>
          <h3 class="exp-title">${esc(b.title)}</h3>
          <p class="exp-org">${esc(b.org)}</p>
          <p class="exp-ctx">${esc(b.context)}</p>
        </div>
      </header>
      <div class="chips">${b.missions.map(m => `<span class="chip">${esc(m)}</span>`).join('')}</div>
      ${b.paragraphs.map(p => `<p class="para">${esc(p)}</p>`).join('')}
      ${b.gallery?.length ? `<div class="gallery n${b.gallery.length}">${b.gallery.map((it, k) => `
        <button class="shot" data-gallery="${gid}" data-index="${k}" data-src="${it.src}" data-caption="${esc(it.caption || '')}" aria-label="Agrandir : ${esc(it.alt)}">
          ${img(it.src, it.alt)}<span class="shot-cap">${esc(it.caption || '')}</span>
        </button>`).join('')}</div>` : ''}
    </article>`;
  },
  skills(b) {
    return `<div class="skills">${b.groups.map(g => `
      <section class="skill-group">
        <h3 class="blk-title feature-title"><span class="feature-ico">${svgIcon(g.icon)}</span>${esc(g.title)}</h3>
        <ul>${g.items.map(i => `<li class="skill" tabindex="0"><span class="skill-name">${esc(i.name)}</span><span class="skill-proof">${svgIcon('pin')}${esc(i.proof)}</span></li>`).join('')}</ul>
      </section>`).join('')}</div>`;
  },
  // Bloc spécifique : niveau d'anglais (CECRL + TOEIC)
  english() {
    const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    const score = 810, max = 990;
    const pct = score / max;
    const R = 54, C = 2 * Math.PI * R;
    return `<div class="english">
      <div class="gauge" role="img" aria-label="Score TOEIC : ${score} sur ${max}">
        <svg viewBox="0 0 140 140">
          <circle cx="70" cy="70" r="${R}" class="g-bg"/>
          <circle cx="70" cy="70" r="${R}" class="g-fg" style="--len:${C.toFixed(1)};--off:${(C * (1 - pct)).toFixed(1)}"/>
        </svg>
        <div class="g-val"><strong>${score}</strong><span>/ ${max}</span><em>TOEIC</em></div>
      </div>
      <div class="cefr">
        <p class="cefr-k">Niveau CECRL</p>
        <div class="cefr-scale" role="img" aria-label="Niveau B2 sur l'échelle CECRL">${levels.map(l => `<span class="${l === 'B2' ? 'on' : ''} ${levels.indexOf(l) < 3 ? 'past' : ''}">${l}</span>`).join('')}</div>
        <p class="cefr-v">B2 · Utilisateur indépendant</p>
        <p class="para muted">Je comprends et je m'exprime avec aisance à l'oral comme à l'écrit, y compris dans un contexte professionnel.</p>
      </div>
    </div>`;
  },
};

export function renderPanel(d, { prev, next, total }) {
  galleryId = 0;
  const isDistrict = !!d.index;
  return `
    <div class="panel-glow"></div>
    <header class="panel-head">
      <button class="back-btn" data-action="close">${svgIcon('back')}<span>${isDistrict ? 'Retour à la ville' : 'Fermer'}</span></button>
      ${isDistrict ? `<span class="panel-count">0${d.index}<i>/0${total}</i></span>` : ''}
    </header>
    <div class="panel-body">
      <div class="panel-intro blk in">
        <div class="pi-ico">${svgIcon(d.icon)}</div>
        <p class="pi-kicker">${esc(d.kicker)}</p>
        <h2 class="panel-title" tabindex="-1">${esc(d.name)}</h2>
        ${d.summary ? `<p class="pi-sum">${esc(d.summary)}</p>` : ''}
      </div>
      ${d.blocks.map(b => `<section class="blk blk-${b.type}">${BLOCKS[b.type](b)}</section>`).join('')}
      ${isDistrict ? `<nav class="panel-nav" aria-label="Autres quartiers">
        <button data-goto="${prev.id}" style="--c2:${prev.color}">${svgIcon('prev')}<span><small>Quartier précédent</small>${esc(prev.name)}</span></button>
        <button data-goto="${next.id}" style="--c2:${next.color}"><span><small>Quartier suivant</small>${esc(next.name)}</span>${svgIcon('next')}</button>
      </nav>` : ''}
      <p class="panel-foot">Noa Soula · Portfolio 2027</p>
    </div>`;
}

// Visionneuse plein écran pour les photos + lecture des vidéos.
export function setupLightbox() {
  const lb = document.getElementById('lightbox');
  lb.innerHTML = `
    <button class="lb-close" aria-label="Fermer">${svgIcon('close')}</button>
    <button class="lb-prev" aria-label="Photo précédente">${svgIcon('prev')}</button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button class="lb-next" aria-label="Photo suivante">${svgIcon('next')}</button>`;
  const im = lb.querySelector('img'), cap = lb.querySelector('figcaption');
  let list = [], idx = 0, opener = null;
  const show = (i) => {
    idx = (i + list.length) % list.length;
    const b = list[idx];
    im.src = b.dataset.src;
    im.alt = b.querySelector('img')?.alt || '';
    cap.textContent = b.dataset.caption;
    lb.classList.toggle('single', list.length < 2);
  };
  const close = () => { lb.classList.remove('open'); setTimeout(() => { if (!lb.classList.contains('open')) lb.hidden = true; }, 300); opener?.focus(); };
  document.addEventListener('click', (e) => {
    const shot = e.target.closest('.shot');
    if (shot) {
      opener = shot;
      list = [...document.querySelectorAll(`.shot[data-gallery="${shot.dataset.gallery}"]`)];
      show(list.indexOf(shot));
      lb.hidden = false;
      requestAnimationFrame(() => lb.classList.add('open'));
      lb.querySelector('.lb-close').focus();
      return;
    }
    const play = e.target.closest('.video-play');
    if (play) {
      const v = play.parentElement.querySelector('video');
      document.querySelectorAll('#panel video').forEach(o => { if (o !== v) o.pause(); });
      play.classList.add('gone');
      v.play();
    }
  });
  document.addEventListener('play', (e) => {
    if (e.target.tagName === 'VIDEO') e.target.parentElement.querySelector('.video-play')?.classList.add('gone');
  }, true);
  lb.querySelector('.lb-close').addEventListener('click', close);
  lb.querySelector('.lb-prev').addEventListener('click', () => show(idx - 1));
  lb.querySelector('.lb-next').addEventListener('click', () => show(idx + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  let sx = null;
  lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); sx = null; });
}
