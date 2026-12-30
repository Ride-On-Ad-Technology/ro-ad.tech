// Road landing — scroll-driven video stage + reveals. Vanilla, no deps.
'use strict';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// smooth 0..1 ramp between edges e0 and e1
const step = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

/* ---- scroll stage: car reveals to full screen -> "Not only cars." -> CNG film ---- */
const wrap = document.querySelector('.stage-wrap');
const frame = document.querySelector('.phase-car .frame');
const phaseCar = document.querySelector('.phase-car');
const phaseStmt = document.querySelector('.phase-statement');
const phaseCng = document.querySelector('.phase-cng');
const stmtText = document.querySelector('.statement-text');
const cap1 = document.querySelector('.cap-1');
const cap2 = document.querySelector('.cap-2');
const vCar = document.querySelector('.phase-car .v');
const vCng = document.querySelector('.phase-cng .v');

// opacity for something that fades in over [a,b] and out over [c,d]
const capOpacity = (p, a, b, c, d) => step(a, b, p) * (1 - step(c, d, p));
const safePlay = (v) => { const pr = v && v.play(); if (pr) pr.catch(() => {}); };
const playPause = (v, on) => { if (!v) return; if (on) { if (v.paused) safePlay(v); } else if (!v.paused) v.pause(); };

let ticking = false;
function update() {
  ticking = false;
  if (!wrap || reducedMotion.matches) { playPause(vCar, false); playPause(vCng, false); return; }
  const len = wrap.offsetHeight - window.innerHeight;
  const p = clamp((window.scrollY - wrap.offsetTop) / (len || 1), 0, 1);

  // 1 · car: reveal rounded->full, hold, then fade out
  frame.style.setProperty('--r', step(0, 0.12, p));
  const carOut = step(0.27, 0.35, p);
  phaseCar.style.opacity = 1 - carOut;
  const o1 = capOpacity(p, 0.14, 0.20, 0.26, 0.32);
  cap1.style.opacity = o1; cap1.style.transform = `translateY(${(1 - o1) * 22}px)`;

  // 2 · statement: fade + subtle zoom
  const so = capOpacity(p, 0.30, 0.38, 0.52, 0.60);
  phaseStmt.style.opacity = so;
  stmtText.style.transform = `scale(${0.92 + so * 0.08})`;

  // 3 · CNG film
  const cIn = step(0.56, 0.64, p);
  phaseCng.style.opacity = cIn;
  const o2 = capOpacity(p, 0.70, 0.76, 0.93, 0.99);
  cap2.style.opacity = o2; cap2.style.transform = `translateY(${(1 - o2) * 22}px)`;

  playPause(vCar, 1 - carOut > 0.05);
  playPause(vCng, cIn > 0.05);
}
function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
reducedMotion.addEventListener('change', onScroll);

// pause both clips while the stage is off screen (saves battery); update() starts the right one
if (wrap) {
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) update(); else { vCar && vCar.pause(); vCng && vCng.pause(); }
  }, { threshold: 0.01 }).observe(wrap);
}

/* ---- product films: play while in view, still picture with reduced motion ---- */
const filmIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => playPause(e.target, e.isIntersecting && !reducedMotion.matches));
}, { threshold: 0.3 });
document.querySelectorAll('.product-media video').forEach((v) => filmIO.observe(v));

/* ---- reveal-on-scroll ---- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

/* ---- nav border once scrolled past the top ---- */
const nav = document.getElementById('nav');
const navIO = new IntersectionObserver(([e]) => nav.classList.toggle('scrolled', !e.isIntersecting),
  { rootMargin: '-60px 0px 0px 0px' });
const topMarker = document.getElementById('top');
if (topMarker) navIO.observe(topMarker); else nav.classList.add('scrolled');

/* ---- contact form: prepare a draft in the visitor’s email program ---- */
const form = document.getElementById('contactForm');
if (form) form.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const f = new FormData(form);
  const body = `Name: ${f.get('name')}\nEmail: ${f.get('email')}\n\n${f.get('message') || ''}`;
  const btn = form.querySelector('button');
  btn.textContent = 'Opening email…'; btn.classList.add('sent');
  document.getElementById('formStatus').textContent = 'Your email program should open a draft. Review it and send it there, or email business@ro-ad.tech directly.';
  window.location.href = `mailto:business@ro-ad.tech?subject=${encodeURIComponent('Campaign enquiry')}&body=${encodeURIComponent(body)}`;
  setTimeout(() => { btn.textContent = 'Open email draft'; btn.classList.remove('sent'); }, 2500);
});

/* ---- stagger: number the reveal children of each .stagger container ---- */
document.querySelectorAll('.stagger').forEach((c) =>
  c.querySelectorAll('.reveal').forEach((el, i) => el.style.setProperty('--i', i)));

update();
