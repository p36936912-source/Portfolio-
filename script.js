const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = Math.min(window.devicePixelRatio || 1, 2);

/* ---------- reveal on scroll ---------- */
const revealIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealIO.unobserve(e.target);
      $$('[data-count]', e.target).forEach(countUp);
    }
  });
}, { threshold: 0.15 });
$$('.reveal').forEach((el) => revealIO.observe(el));

/* ---------- page tracking (side dots + counter) ---------- */
const pages = $$('.page');
const sideLinks = $$('.side-dots a');
const counter = $('#counter');
const pageIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const i = pages.indexOf(e.target);
    sideLinks.forEach((a, j) => a.classList.toggle('active', j === i));
    if (counter) counter.textContent = `${String(i + 1).padStart(2, '0')} / ${String(pages.length).padStart(2, '0')}`;
  });
}, { threshold: 0.55 });
pages.forEach((p) => pageIO.observe(p));

/* ---------- mobile menu ---------- */
const toggle = $('.menu-toggle');
const nav = $('.nav-links');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
$$('a', nav).forEach((a) => a.addEventListener('click', () => {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}));

/* ---------- counters for stats ---------- */
function countUp(el) {
  const target = parseFloat(el.dataset.count);
  if (REDUCED) { el.textContent = target; return; }
  const dur = 1800, t0 = performance.now();
  const decimals = String(target).includes('.') ? 2 : 0;
  (function tick(now) {
    const k = Math.min(1, (now - t0) / dur);
    const v = target * (1 - Math.pow(1 - k, 3));
    el.textContent = v.toFixed(decimals);
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}

/* ---------- shared dot-gathering engine ----------
   Each dot starts at a random spot, then glides into its target.
   Dots gather over `total` ms (about 3.8 s), so the effect lasts 3+ seconds. */
function gather(canvas, pts, W, H, total, instant) {
  const ctx = canvas.getContext('2d');
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';

  const seeds = pts.map(() => ({
    sx: Math.random() * W,
    sy: Math.random() * H,
    d: Math.random() * total * 0.45
  }));
  const dur = total * 0.55;

  function paint(t) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    let done = true;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], s = seeds[i];
      let k = (t - s.d) / dur;
      if (k < 1) done = false;
      k = Math.max(0, Math.min(1, k));
      const e = 1 - Math.pow(1 - k, 4);
      const x = s.sx + (p.x - s.sx) * e;
      const y = s.sy + (p.y - s.sy) * e;
      ctx.globalAlpha = Math.min(1, k * 2) * p.a;
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return done;
  }

  if (instant || REDUCED) { paint(total); return; }
  const start = performance.now();
  (function frame(now) {
    if (!paint(now - start)) requestAnimationFrame(frame);
  })(start);
}

/* ---------- 1. Name made of gathering dots (hero) ---------- */
let nameReady = false;
function nameDots(instant) {
  const canvas = $('#nameDots');
  if (!canvas) return;
  const W = Math.min(canvas.parentElement.clientWidth, 1000);
  const H = Math.round(Math.min(W * 0.42, window.innerHeight * 0.45));

  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  const o = off.getContext('2d');
  const lines = ['LAKSHMI SAI', 'NAGISETTY'];
  const font = (f) => `800 ${f}px Manrope, Arial, sans-serif`;
  const fits = (f) => {
    o.font = font(f);
    const widest = Math.max(...lines.map((l) => o.measureText(l).width));
    return widest <= W * 0.96 && f * 2.1 <= H;
  };
  let fs = Math.round(H / 2.1);
  while (fs > 12 && !fits(fs)) fs--;
  o.font = font(fs);
  o.fillStyle = '#fff';
  const y1 = H / 2 - fs * 0.15;
  const y2 = y1 + fs * 1.02;
  lines.forEach((l, i) => {
    const x = (W - o.measureText(l).width) / 2;
    o.fillText(l, x, i === 0 ? y1 : y2);
  });

  const data = o.getImageData(0, 0, W, H).data;
  const step = Math.max(2, Math.round(W / 240));
  const pts = [];
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      if (data[(y * W + x) * 4 + 3] > 128) {
        pts.push({ x: x + step / 2, y: y + step / 2, r: step * 0.46, a: 1 });
      }
    }
  }
  gather(canvas, pts, W, H, 3800, instant);
  nameReady = true;
}

/* ---------- 2. Portrait made of dots (page 2) ---------- */
const GRID = "00000000000000001111111111111111111111000000|00000000000000001111111111111111111111000000|00000000000000000111111111111111111111100000|00000000000000001111111111111111111111110000|00011111100000000111111111111111111111110000|00011111111000001122221111111111111111110000|00111111111000133322222221111111111111111000|00001111110000365222222222221112111111111000|00000111111011232222222222222222221111111000|00000111111111222222222222222222222111111100|10000011111112222222222222222222222211111101|11111111111112222223333333322222222221111111|11111111111122222233333333333322222221111111|11111111112222222333333333333332222221111111|11111111222222233333444456754333322222111111|11111111222223333444457532357643333222111111|11111111222223334445873000001574333222111111|10011111222223334558820001210167533222211111|10011111122233344589310134441028743222221111|11011112222333445796100234553116643332222111|11111112223334456892013333464204754332222111|11111122223334456971025544641103975433222211|11111122223334468961135776642002996433222111|11111122222334469952235765434001897432211111|11111112222333469931135544444000598522111101|11122222222333469931123455322000389532111101|11222222222333479930012255421000179843111111|11222222222334599931121211101000149976211101|11222222222334699941233211010100147985211111|11222222222234799842345664200010036896311111|11222222222334899753346765300000002798411111|11122222222335997543456654410000000279621111|10112222222367642344455565200000000028942101|10011222223542111134444420000000000003872001|10000112224311000000000000000000000001662011|11001111224000000000000000000000000000374111|11211011233000000000000000000000000000157411|11221011140000000000021100312011000000048631|11221111240000001354486734867445231000027621|11221111240000234674154511524126552000005621|11222112240001432221010000000001011110003101|11221112140011100000000000000000000021002101|11211111130120000000000000000000000023101101|11111110221100000000000000000000000000132101|11111000312100000000000000000000000000012101|11111000312000000001110000000000000000000001|10010000310000000212322211121210000120000001|10000001400000111335554566563532321250000001|10000011400002357767887788887876555662000001|10000013100004678878898888888887676776100011|10001112410004678868898888888877877778611221|10011111330005778778888889888788877777743321|10111111141016777788888898887898877886753321|11111111242236676788888888889888778886643331|11111111322234666788788888998888888866754431|11111000322343446887888888888898888626874331|11100000323341126776654334566777653223885431|11000000323421112222211112222122222222486431|10000001333201112222211213222212222211257431|10000003233201111112111113222212221111125431|10000003233101100112111112111111121111112431|10000003232001000111111112111111111111001331|10000022321000000110111012111110111111110231|10000032320000000101001011100000000000000121";
const ROWS = GRID.split('|').map((r) => r.split('').map(Number));
let photoPlayed = false;
function photoDots(instant) {
  const canvas = $('#photoDots');
  if (!canvas) return;
  const CR = ROWS.length, CC = ROWS[0].length;
  const W = Math.min(canvas.parentElement.clientWidth, 420);
  const H = W * CR / CC;
  const cell = W / CC;
  const pts = [];
  for (let y = 0; y < CR; y++) {
    for (let x = 0; x < CC; x++) {
      const v = ROWS[y][x];
      if (v < 1) continue;
      pts.push({ x: x * cell + cell / 2, y: y * cell + cell / 2, r: cell * 0.44, a: 0.1 + (v / 9) * 0.9 });
    }
  }
  gather(canvas, pts, W, H, 3800, instant);
  photoPlayed = true;
}

/* play each effect when its page comes into view */
const playIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    if (e.target.id === 'p1' && !nameReady) nameDots(false);
    if (e.target.id === 'p2' && !photoPlayed) photoDots(false);
  });
}, { threshold: 0.4 });
playIO.observe($('#p1'));
playIO.observe($('#p2'));

/* run after the Manrope font is ready so the name shape is correct */
const fontReady = document.fonts
  ? Promise.race([document.fonts.load('800 40px Manrope'), new Promise((r) => setTimeout(r, 1500))])
  : Promise.resolve();
fontReady.then(() => {
  if (!nameReady && $('#p1').getBoundingClientRect().top < window.innerHeight * 0.6) nameDots(false);
});

/* on resize, redraw final shapes without replaying the animation */
let rt;
window.addEventListener('resize', () => {
  clearTimeout(rt);
  rt = setTimeout(() => {
    if (nameReady) nameDots(true);
    if (photoPlayed) photoDots(true);
  }, 250);
});
