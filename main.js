(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a)*t;
const ease = t => t*t*t*(t*(t*6 - 15) + 10);
const mixv = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const span = (p, a, b) => clamp((p - a)/(b - a));

/* where things are on the page. Measured once, kept until the page changes shape */
let SY = scrollY, DH = 0, spots = new Map();
const at0 = el => { let o = spots.get(el); if (!o) { const r = el.getBoundingClientRect(); spots.set(el, o = { t: r.top + scrollY, l: r.left, w: r.width, h: r.height }); } return { top: o.t - SY, bottom: o.t + o.h - SY, left: o.l, right: o.l + o.w, width: o.w, height: o.h }; };
const deep = () => DH || (DH = root.scrollHeight), forget = () => { spots = new Map(); DH = 0; };

/* ---------- menu ---------- */
const nav = $('#nav'), menu = $('#menu');
const setMenu = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; };
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
$('#links').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
matchMedia('(min-width:901px)').addEventListener('change', () => setMenu(false));

/* ---------- colours and patterns ---------- */
/* the film keeps its own shades. Make it yours uses Cass's: each is its first shade, with the rest and how it's dyed alongside */
const P = { Cream:[238,223,206], Truffle:[158,134,120], Red:[150,24,30], Sage:[156,164,150], Teal:[16,86,97], Grey:[112,112,116] };
const C = {}, KIN = window.YARN.list.split(';').map(r => { const [n, k, v] = r.split(':'), m = v.split(',').map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))), c = m[0].slice(); c.m = m; c.t = +k.slice(-1); C[n] = c; return { n, f: +k[0], l: k.includes('L') }; });
const BLACK = [24,23,23], THREAD = [.305,.0091,.013];
const pattern = (n, kind, main, acc, base = C['Vintage White']) => Array.from({ length: n }, (_, i) => {
  const e = Math.min(i, n - 1 - i), k = e/n;
  if (kind === 'Pop of Colour') return e === 5 || e === 6 ? acc : e === 4 ? acc.map((v, j) => Math.round(lerp(v, main[j], .55))) : main;
  if (kind === 'Cabin Sock') return k > .28 ? main : e >= 4 && e <= 5 ? acc : base;
  if (kind === 'Team stripes') { const b = (i + 2) % 19; return b < 8 ? main : b === 10 || b === 11 || b === 15 || b === 16 ? acc : base; }
  return main;
});
/* checkers: blocks four stitches wide, about as tall, the two colours swapping every block of rows */
const checks = (n, a, b) => { const nb = Math.max(1, Math.round(n/5)); return Array.from({ length: n }, (_, i) => { const o = Math.floor(i*nb/n) % 2 ? [b, a] : [a, b], c = o[0].slice(); c.m = o; c.t = 6; return c; }); };

/* ---------- 3D ---------- */
const canvas = $('#knit'), phone = Math.min(innerWidth, innerHeight) < 600, M = window.YarnMath;
let k = null;
const off = e => { k = null; root.classList.remove('gl'); $$('.film .beat, .biglogo').forEach(b => b.removeAttribute('style')); $('#yarn').style.display = 'none'; if (e) console.warn('3D off:', e.message); };
try { if (!RM && window.Yarn && root.classList.contains('gl')) k = new Yarn(canvas, phone ? { cols: 16, rows: 30, seg: 18, ring: 8, shadow: 1024, fine: false, threadSeg: 260, ballSeg: 36, ballRing: 7 } : { threadSeg: 420 }); else off(); } catch (e) { off(e); }
const R = k ? k.rows : 38, flat = c => Array(R).fill(c);
if (k) canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); off(); });

const SHOW = [
  ['Cabin Sock', pattern(R, 'Cabin Sock', P.Grey, P.Red, P.Cream), [228,224,220]],
  ['Vintage White', flat(P.Cream), [233,224,211]],
  ['Misty Green', flat(P.Sage), [214,221,209]],
  ['Checkers', checks(R, BLACK, P.Cream), [226,223,218]]
];
const NIGHT = [20,16,13];
/* light through a window, by the visitor's own clock: hour, sun, its colour, sky, ground, page, window, where it falls, lamp glow */
const SKY = [[6,[-.86,.42,.5],[1.42,1.1,.82],[.3,.32,.4],[.17,.14,.12],[241,230,217],.9,-.6,.4],[10,[-.5,.7,.55],[1.54,1.36,1.12],[.31,.34,.4],[.17,.15,.13],[240,233,223],.95,-.25,.38],[13,[-.12,.86,.55],[1.5,1.42,1.24],[.33,.36,.41],[.18,.16,.14],[242,236,227],.9,.06,.34],[17,[.7,.5,.5],[1.7,1.16,.72],[.3,.29,.34],[.18,.14,.11],[241,226,205],1,.5,.44],[19.5,[.5,.72,.5],[1.5,1.08,.7],[.25,.24,.26],[.16,.12,.1],[235,219,196],0,.4,0],[23,[.5,.72,.5],[1.42,1,.63],[.22,.21,.23],[.15,.11,.09],[229,211,187],0,.4,0]];
const DAY = (() => { const d = new Date(), ask = parseFloat(new URLSearchParams(location.search).get('hour')); let h = ask >= 0 ? ask : d.getHours() + d.getMinutes()/60; if (h < 5) h = 23; const K = SKY, i = Math.max(0, K.findIndex((k, j) => j === K.length - 1 || h < K[j + 1][0])), a = K[i], b = K[Math.min(i + 1, K.length - 1)], t = span(h, a[0], b[0] + (a === b ? 1 : 0)), g = j => Array.isArray(a[j]) ? mixv(a[j], b[j], t) : lerp(a[j], b[j], t); return { sun: g(1), col: g(2), sky: g(3), ground: g(4), page: g(5), win: g(6), x: g(7), pane: g(8) }; })();
const LINEN = DAY.page;
/* colours are chosen in one even light, whatever the hour. The swatches were matched in this light */
const TRUE = { sun: [-.38, .62, .7], sunCol: [1.62, 1.5, 1.36], sky: [.37, .38, .42], ground: [.23, .2, .18], exp: .8, deep: .6, shadow: .72, gobo: [0, 0, 0, 1] };
const windowLight = (s, w, drift = 0) => { s.sun = mixv(s.sun, DAY.sun, w); s.sunCol = mixv(s.sunCol, DAY.col, w); s.sky = mixv(s.sky, DAY.sky, w); s.ground = mixv(s.ground, DAY.ground, w); s.gobo = [DAY.win*w, DAY.x + drift, .12, 1.75]; s.pane = DAY.pane*w; };
/* camera film: p is scroll through the first section. c is how close we are */
const KF = [
  { p: 0,    eye:[0,1.6,3.95],   tgt:[0,1.06,-.2], fov:40, rot:[-1.18,0,.24],  wave:.2,  sun:[.5,.72,.5],  i:1.5,  exp:.8,  shift:[.05,0], floor:.5,  roll:0,   fit:.55, c:0 },
  { p: .06,  eye:[0,1.55,3.8],   tgt:[0,.96,-.2],  fov:40, rot:[-1.14,0,.18],  wave:.2,  sun:[.5,.72,.5],  i:1.5,  exp:.8,  shift:[.03,0], floor:.5,  roll:0,   fit:.55, c:0 },
  { p: .2,   eye:[.14,.24,1.36], tgt:[-.06,1.5,0], fov:34, rot:[0,0,0],        wave:.1,  sun:[-.5,.55,.7], i:1.36, exp:.66, shift:[0,0],   floor:0,   roll:0,   fit:.5, c:1 },
  { p: .405, eye:[-.2,.32,1.3],  tgt:[-.24,1.53,0],fov:34, rot:[-.04,.05,.03], wave:.1,  sun:[-.42,.6,.68],i:1.36, exp:.66, shift:[0,0],   floor:0,   roll:0,   fit:.5, c:1 },
  { p: .53,  eye:[0,0,7.5],      tgt:[0,0,0],      fov:38, rot:[-.22,-.5,.06], wave:.24, sun:[.62,.62,.5], i:1.5,  exp:.8,  shift:[.42,0], floor:0,   roll:0,   fit:.72, c:0 },
  { p: .82,  eye:[0,0,7.2],      tgt:[0,0,0],      fov:38, rot:[-.16,.34,-.05],wave:.24, sun:[.5,.66,.56], i:1.5,  exp:.8,  shift:[.4,0],  floor:0,   roll:0,   fit:.72, c:0 },
  { p: .885, eye:[.2,2.5,6],     tgt:[0,.95,0],    fov:38, rot:[-1.3,0,.3],    wave:.05, sun:[.4,.8,.45],  i:1.45, exp:.8,  shift:[0,0],   floor:.55, roll:0,   fit:.8,  c:0 },
  { p: .934, eye:[.36,2.35,5],   tgt:[.36,.74,.3], fov:39, rot:[-1.38,0,.36],  wave:0,   sun:[-.45,.78,.46],i:1.45,exp:.8,  shift:[0,0],   floor:.55, roll:.9,  fit:1.15,c:0 },
  { p: 1,    eye:[.3,2.35,4.9],  tgt:[.3,.74,.3],  fov:39, rot:[-1.38,0,.3],   wave:0,   sun:[-.45,.78,.46],i:1.45,exp:.8,  shift:[0,0],   floor:.55, roll:.9,  fit:1.15,c:0 }
];
const at = p => {
  let i = 0; while (i < KF.length - 2 && p > KF[i + 1].p) i++;
  const a = KF[i], b = KF[i + 1], t = ease(span(p, a.p, b.p)), o = {};
  for (const key in a) o[key] = Array.isArray(a[key]) ? mixv(a[key], b[key], t) : lerp(a[key], b[key], t);
  return o;
};
/* keep the subject the same width on tall screens */
const fitFov = (fov, f) => { const as = innerWidth/innerHeight, m = lerp(1, clamp(1.5/as, 1, 2.3), f); return 2*Math.atan(Math.tan(fov*Math.PI/360)*m)*180/Math.PI; };

/* ---------- a length of yarn that behaves like one: hangs, swings, settles, lies on things ---------- */
class Rope {
  constructor(n) { this.n = n; this.p = new Float64Array(n*3); this.q = new Float64Array(n*3); this.z = new Float64Array(n); this.live = false; this.acc = 0; }
  lay(a, b, sag = [0, 0, 0]) { for (let i = 0; i < this.n; i++) { const t = i/(this.n - 1), w = Math.sin(t*Math.PI); for (let j = 0; j < 3; j++) this.p[i*3+j] = this.q[i*3+j] = lerp(a[j], b[j], t) + sag[j]*w; } this.live = true; }
  step(dt, a, b, seg, g, { floor, damp = .985, iters = 22, from } = {}) {
    const { n, p, q, z } = this, h = 1/120, lead = from ? 2 : 1; this.acc = Math.min(this.acc + dt, .05);
    const pin = () => { for (let j = 0; j < 3; j++) { p[j] = a[j]; if (from) p[3+j] = a[j] + from[j]*seg; p[(n-1)*3+j] = b[j]; } };
    while (this.acc >= h) {
      this.acc -= h;
      for (let i = 1; i < n; i++) { const e = i*3; for (let j = 0; j < 3; j++) { const v = (p[e+j] - q[e+j])*damp; q[e+j] = p[e+j]; p[e+j] += v + g[j]*h*h; } if (floor) z[i] = floor(p[e], p[e+1]); }
      for (let it = 0; it < iters; it++) {
        pin();
        for (let i = 0; i < n - 1; i++) { const e = i*3, f = e + 3, dx = p[f]-p[e], dy = p[f+1]-p[e+1], dz = p[f+2]-p[e+2], d = Math.hypot(dx, dy, dz) || 1e-6, wa = i < lead ? 0 : 1, wb = i + 1 < lead || i === n - 2 ? 0 : 1, k = wa + wb ? (d - seg)/d/(wa + wb) : 0; p[e] += dx*k*wa; p[e+1] += dy*k*wa; p[e+2] += dz*k*wa; p[f] -= dx*k*wb; p[f+1] -= dy*k*wb; p[f+2] -= dz*k*wb; }
        if (it % 3 === 0) for (let i = 0; i < n - 2; i++) { const e = i*3, f = e + 6, dx = p[f]-p[e], dy = p[f+1]-p[e+1], dz = p[f+2]-p[e+2], d = Math.hypot(dx, dy, dz) || 1e-6; if (d < seg*1.72) { const k = (d - seg*1.72)/d*.18; if (i >= lead) { p[e] += dx*k; p[e+1] += dy*k; p[e+2] += dz*k; } if (i < n - 3) { p[f] -= dx*k; p[f+1] -= dy*k; p[f+2] -= dz*k; } } }
        if (floor) for (let i = lead; i < n - 1; i++) { const e = i*3; if (p[e+2] < z[i]) { p[e+2] = z[i]; q[e] += (p[e] - q[e])*.12; q[e+1] += (p[e+1] - q[e+1])*.12; } }
      }
    }
    pin();
  }
}
const turn = (m, ax, a) => { const [x, y, z] = M.norm(ax), c = Math.cos(a), s = Math.sin(a), t = 1 - c, r = [t*x*x+c, t*x*y+s*z, t*x*z-s*y, t*x*y-s*z, t*y*y+c, t*y*z+s*x, t*x*z+s*y, t*y*z-s*x, t*z*z+c], o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i*3+j] = r[j]*m[i*3] + r[3+j]*m[i*3+1] + r[6+j]*m[i*3+2]; return o; };
const ID = [.36,.48,-.8, -.8,.6,0, .48,.64,.6];
const curve = (P, n) => { const m = P.length - 1, D = P[0].length, A = [], L = [0], N = Math.max(160, m*24); for (let j = 0; j <= N; j++) { const x = j/N*m, i = Math.min(Math.floor(x), m - 1), f = x - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(m, i + 2)], o = []; for (let k = 0; k < D; k++) o.push(.5*(2*b[k] + (c[k] - a[k])*f + (2*a[k] - 5*b[k] + 4*c[k] - d[k])*f*f + (3*b[k] - a[k] - 3*c[k] + d[k])*f*f*f)); if (j) L.push(L[j - 1] + Math.hypot(...o.map((v, k) => v - A[j - 1][k]))); A.push(o); } const len = L[N], Q = []; let j = 0; for (let i = 0; i < n; i++) { const v = len*i/(n - 1); while (j < N - 1 && L[j + 1] < v) j++; const t = clamp((v - L[j])/(L[j + 1] - L[j] || 1)); Q.push(A[j].map((q, k) => lerp(q, A[j + 1][k], t))); } return { Q, ds: len/(n - 1) }; };
/* where a line crosses itself, the later part goes over the top */
const over = (Q, r) => { const z = new Float32Array(Q.length).fill(r*.95); for (let i = 0; i < Q.length; i += 2) for (let j = 0; j < i - 14; j += 2) { const e = (Q[i][0] - Q[j][0])**2 + (Q[i][1] - Q[j][1])**2; if (e < r*r*8) { const v = z[j] + r*2.1*Math.exp(-e/(r*r*4)); z[i] = Math.max(z[i], v); if (i + 1 < Q.length) z[i + 1] = Math.max(z[i + 1], v); } } for (let t = 0; t < 8; t++) for (let i = 1; i < Q.length - 1; i++) z[i] = (z[i - 1] + 2*z[i] + z[i + 1])/4; return z; };
const yarn = (o, r) => ({ per: 1/(6.2832*r), twist: .33/r, ply: .34, cap: 2, col: THREAD, bias: 0, bump: .22, nap: 1.5, grow: .22, hair: .14, ...o });
const ropeA = new Rope(60), swing = { a: 0, b: 0, w: 0 }, pts = new Float32Array(1024*4);
let spinA = ID, spinB = ID, headWas = 0, lenWas = 0;
const HAND = .982, laneR = () => phone ? 34 : clamp(innerWidth*.036, 36, 62), laneX = (w, h) => w < h ? (w < 760 ? .965 : .9) : .905;

const bg = $('#bg'), beats = $$('.film .beat'), cname = $('#cname'), big1 = $('.biglogo'), brand = $('.brand');
let bgWas = ''; const setBg = c => { const v = `rgb(${c.map(Math.round)})`; if (v !== bgWas) bg.style.backgroundColor = bgWas = v; };
const beat = (el, o, y, blur = 0) => { if (phone) blur = 0; const key = o <= .004 ? 0 : o.toFixed(3) + y.toFixed(1) + blur.toFixed(1); if (el.was === key) return; el.was = key; el.style.visibility = o > .004 ? 'visible' : 'hidden'; el.style.opacity = o; el.style.transform = `translate3d(0,${y}px,0)`; el.style.filter = blur > .2 ? `blur(${blur}px)` : 'none'; };
const inout = (p, a, b, c, d) => [span(p, a, b), span(p, c, d)];

const film = $('.film'), design = $('.design');
let sp = -1, born = 0, t0 = performance.now(), mx = 0, my = 0, tx = 0, ty = 0, lastName = '', dark = false, vScroll = 0;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX/innerWidth - .5; ty = e.clientY/innerHeight - .5; } }, { passive: true });

const cta = $('.b0 .cta'); let ctaY = 0; const ctaEnd = () => ctaY || (ctaY = cta.offsetTop + cta.offsetHeight);
/* her logo opens big in the middle, then glides up into the header */
let dock = null;
const measure = () => { if (!k) return; const w = big1.offsetWidth, h = big1.offsetHeight, b = brand.getBoundingClientRect(); dock = h && b.height ? { x: b.left - (root.clientWidth - w)/2, y: b.top - big1.offsetTop, s: b.height/h } : null; };
let glideWas = -1; const glide = q => { const gk = Math.min(q, .0625) + (dock ? 1 : 0); if (gk === glideWas) return; glideWas = gk; if (!dock) measure(); const t = ease(span(q, .012, .062)); if (dock) big1.style.transform = `translate(${dock.x*t}px,${dock.y*t}px) scale(${lerp(1, dock.s, t)})`; big1.style.visibility = q >= .062 ? 'hidden' : 'visible'; };

function sceneFilm(now, dt) {
  const r = at0(film), p = clamp(-r.top/(r.height - innerHeight));
  sp = sp < 0 ? p : lerp(sp, p, 1 - Math.exp(-dt*(p > .999 ? 22 : 9))); if (Math.abs(sp - p) < .00004) sp = p;
  const q = sp, f = at(q), s = k.s, W = innerWidth, H = canvas.clientHeight || innerHeight, tall = W < H, c = f.c;
  born = Math.max(born, clamp((now - t0 - 350)/3000)); if (q > .06) born = Math.min(1, born + dt*1.8);
  // most of it knits itself on arrival. The red row is laid stitch by stitch as you scroll. The rest follows
  const P0 = (R - 5)/R, P1 = (R - 4)/R;
  s.prog = q < .41 ? P0*(1 - Math.pow(1 - born, 2.1)) + (P1 - P0)*span(q, .165, .405) : lerp(P1, 1, ease(span(q, .41, .5)));
  const cp = span(q, .52, .84)*(SHOW.length - 1), n = Math.min(SHOW.length - 2, Math.floor(cp)), fr = cp - n, m = ease(span(fr, .28, .82));
  k.pair(SHOW[n][1], SHOW[n + 1][1]);
  Object.assign(s, { wave: f.wave, sun: f.sun, exp: f.exp, roll: f.roll, floor: f.floor*span(born, .1, .6), floorZ: lerp(-.26, -.07, span(q, .84, .885)), scale: [1, 1], lift: .18*(1 - span(q, .08, .18)), mix: m, gust: fr > .12 && fr < .94 && q > .52 && q < .84 ? span(fr, .12, .94) : 0, pos: [0, 0, 0], blanket: true, knit: -1, tapes: null, pane: 0, gobo: [0, 0, 0, 1],
    sunCol: mixv([1.08*f.i, .96*f.i, .84*f.i], [1.15*f.i, .98*f.i, .83*f.i], c), sky: mixv([.3,.33,.4], [.5,.46,.44], c), ground: mixv([.17,.14,.12], [.3,.25,.22], c),
    close: c > .3 && !phone, fat: lerp(.287, .295, c), deep: 1, fuzz: c > .25 ? (phone ? 3 : 4) : 2, hair: lerp(.1, .26, c), grow: lerp(.034, .05, c), nap: lerp(.75, 1.3, c), bump: lerp(0, .3, c), rowsIn: c > .97 ? [Math.round(R*.62), R] : null });
  windowLight(s, 1 - ease(span(q, .05, .13)), Math.sin(tick*.00012)*.05); k.t = tick/1000; s.rot = [f.rot[0] + my*.07*(1 - c*.8), f.rot[1] + mx*.16*(1 - c*.8), f.rot[2]];
  const tip = k.tip(Math.min(k.head(), P1*k.cols*R)), follow = ease(span(q, .09, .2))*(1 - ease(span(q, .405, .49))), ox = (tip.p[0]*.88 + (tall ? .13 : 0))*follow;
  Object.assign(s, { eye: [f.eye[0] + ox, f.eye[1], f.eye[2]], target: [f.tgt[0] + ox, f.tgt[1], f.tgt[2]], fov: fitFov(f.fov, f.fit), reach: lerp(3.1, 1.3, c), focus: [(f.tgt[0] + ox)*c, f.tgt[1]*c, 0] });
  const down = (1 - span(q, .06, .2))*(clamp(tall ? ctaEnd()/H - (H < 720 ? .61 : .65) : (ctaEnd() + 28)/H - .563, 0, .25)*2 + (tall ? .25 : 0));
  s.shift = !tall ? [f.shift[0], f.shift[1] - down] : q < .41 ? [0, -down] : [0, .34*f.shift[0]/.42];
  thread(q, dt, tip, W, H, tall, c, now); bow(q); dent(dt, q < .085 || (q > .52 && q < .85 && c < .05));
  // backdrop and words
  const dim = ease(span(q, .1, .185))*(1 - ease(span(q, .405, .47))); let col = mixv(LINEN, NIGHT, dim);
  if (q > .5) { const w = span(q, .5, .56), here = mixv(SHOW[n][2], SHOW[n + 1][2], m); col = mixv(mixv(LINEN, here, w), [226,218,207], span(q, .82, .87)); }
  setBg(col); dark = dim > .5; if (q > .42) fetchRail();
  const name = SHOW[m > .5 ? n + 1 : n][0]; if (name !== lastName) cname.textContent = lastName = name;
  { const o = clamp(Math.abs(m - .5)*5); cname.style.opacity = o; cname.style.transform = `translateY(${(m > .5 ? 1 : -1)*(1 - o)*18}px)`; }
  let [a, b] = [1, span(q, .016, .082)]; beat(beats[0], 1 - b, -b*innerHeight*.2, b*9);
  [a, b] = inout(q, .19, .235, .365, .405); beat(beats[1], a*(1 - b), (1 - ease(a))*80 - b*80, (1 - a)*10 + b*9);
  [a, b] = inout(q, .505, .56, .79, .835); beat(beats[2], a*(1 - b), (1 - ease(a))*90 - b*80, (1 - a)*12 + b*10);
  [a, b] = inout(q, .9, .94, 1.1, 1.2); beat(beats[3], a, (1 - ease(a))*80, (1 - a)*12);
  glide(q);
}
/* the headline's last word, written in yarn. Points are in pixels on the pinned first screen */
const cz = $('.cz'), RAW = [196,122,194,92,160,76,104,106,72,172,84,232,134,252,200,226,252,160,306,92,300,80,262,110,238,172,258,234,310,252,366,216,388,152,366,98,322,84,322,108,366,124,424,106,470,84,520,92,566,88,560,108,520,160,468,222,458,248,498,240,560,240,604,216,634,150,652,104,663,90,668,104,657,140,643,190,662,236,712,226,758,158,778,104,790,90,795,105,783,140,752,226,716,330,668,384,626,372,636,320,716,260,800,214];
let word = null, wt = 0, landed = 0;
function makeWord(W, H, E, b) {
  const r = cz.getBoundingClientRect(), pin = film.firstElementChild.getBoundingClientRect().top, F = parseFloat(getComputedStyle(cz).fontSize), tall = W < H, s = r.width/752, x0 = r.left - 58*s, top = r.top - pin + b*H*.2, y0 = tall ? top - 44*s : top + F*.8 - 250*s, P = []; for (let i = 0; i < RAW.length; i += 2) P.push([x0 + RAW[i]*s, y0 + RAW[i + 1]*s]);
  const e = P[P.length - 1], m = P.length, low = cta.getBoundingClientRect().bottom - pin + b*H*.2; if (tall) P.push([W*.955, e[1] + 26], [W*.966, lerp(e[1], low, .6)], [W*.9, Math.max(low + 6, lerp(low, E[1], .35))]); else P.push([e[0] + 62*s, e[1] - 10*s], [lerp(e[0], E[0], .62), lerp(e[1], E[1], .16)], [lerp(e[0], E[0], .96), lerp(e[1], E[1], .6)]); P.push(E);
  const n = phone ? 330 : 520, c = curve(P, n); let tail = n - 1, far = 1e9; for (let i = 0; i < n; i++) { const d = (c.Q[i][0] - e[0])**2 + (c.Q[i][1] - e[1])**2; if (d < far) { far = d; tail = i; } } return { Q: c.Q, ds: c.ds, n, tail, E, r: (tall ? 14 : 12.8)*s, z: over(c.Q, (tall ? 14 : 12.8)*s), key: W + '/' + H };
}
function writeWord(q, dt, W, H, rest, br, now) {
  const s = k.s, e0 = k.project(rest, W, H), E = [e0.x*W, e0.y*H], b = span(q, .016, .082); wt = Math.max(wt, clamp((now - t0 - 450)/2300)); if (q > .04) wt = Math.min(1, wt + dt*2.5);
  if (!word || word.key !== W + '/' + H) word = makeWord(W, H, E, b);
  const w = word, e = wt*wt*(3 - 2*wt), gone = ease(span(q, .014, .075)), i0 = Math.floor(gone*(w.n - 1)), i1 = Math.round(e*(w.n - 1)), dx = E[0] - w.E[0], dy = E[1] - w.E[1], at = i => { const t = ease(span(i, w.tail, w.n - 1)); return [w.Q[i][0] + dx*t, w.Q[i][1] + dy*t - b*H*.2*(1 - t)]; };
  if (gone < 1 && i1 - i0 > 3) { const g = k.glass(1, W, H), u = k.perPx(1, H), ax = M.norm(M.sub(s.eye, s.target)), o = g(0, 0), sh = M.sub(g(w.r*.5, w.r*.95), o); let n = 0; for (let i = i0; i <= i1; i++, n++) { const [x, v] = at(i), p = g(x, v), z = w.z[i]*u; pts[n*4] = p[0] + ax[0]*z; pts[n*4+1] = p[1] + ax[1]*z; pts[n*4+2] = p[2] + ax[2]*z; pts[n*4+3] = w.r*u; } k.points(pts, n, 1); s.threads.push(yarn({ row: 1, n, ds: w.ds*u, s0: i0*w.ds*u, ref: ax, top: true, glow: { w: w.r*u*2.5, o: sh, k: .3*(1 - b) } }, w.r*u)); }
  if (wt < 1) { const [x, v] = at(i1), t = ease(span(wt, .7, 1)), d = lerp(1, e0.w, t), R = lerp(Math.max(w.r*3.4, br*e0.k*.8), br*e0.k, t), g = k.glass(d, W, H); return { p: g(x, v), r: R*k.perPx(d, H), top: t < .9, roll: e }; }
  if (!landed) landed = now; return null;
}
/* the red thread ties the rolled blanket */
let bowQ = null;
function bow(q) {
  const e = ease(span(q, .925, .985)); if (e <= 0) return; const s = k.s, hy = R*.78*k.unit/2, y0 = hy*1.01 + (-hy*.8 - hy*1.01)*.9, Ro = Math.sqrt(.012 + (hy - y0)*.2/Math.PI), r = Ro + .082*k.unit/.13;
  if (!bowQ) { const on = (x, n, t) => { const a = Math.PI + .62 + t/r; return [x + .05, y0 + (r + n)*Math.sin(a), Ro - (r + n)*Math.cos(a)]; }, P = [on(-.52,.035,.66), on(-.44,.04,.5), on(-.26,.05,.25), on(-.06,.06,.03)]; for (let i = 1; i < 22; i++) P.push(on(-.03 + i*.0028, 0, i/22*Math.PI*2*r)); for (const a of [[0,.12,.03],[-.14,.2,-.1],[-.36,.25,-.24],[-.58,.2,-.26],[-.66,.12,-.1],[-.54,.06,.04],[-.28,.06,.06],[-.04,.1,.02],[.06,.15,-.02],[.2,.2,-.12],[.42,.25,-.26],[.63,.2,-.25],[.7,.12,-.08],[.56,.06,.06],[.28,.06,.07],[.02,.12,.06],[-.06,.14,-.03],[0,.16,-.09],[.08,.12,0],[.06,.08,.1],[.24,.05,.28],[.42,.04,.5],[.6,.035,.62]]) P.push(on(...a)); bowQ = curve(P, phone ? 300 : 460); }
  const m = k.model(), N = bowQ.Q.length, n = Math.max(4, Math.round(e*(N - 1)) + 1), w = .042; for (let i = 0; i < n; i++) { const p = M.apply(m, bowQ.Q[i]); pts[i*4] = p[0]; pts[i*4+1] = p[1]; pts[i*4+2] = p[2]; pts[i*4+3] = w; } k.points(pts, n, 2); s.threads.push(yarn({ row: 2, n, ds: bowQ.ds, bias: .008, ref: [m[8], m[9], m[10]], top: false }, w));
}
/* the wool dents under a finger or the mouse, and springs back */
const press = { x: 0, y: 0, down: false, mouse: false, d: 0, v: 0, at: [0, 0] };
const poke = (x, v) => { press.x = x; press.y = v; };
addEventListener('pointerdown', e => { if (e.target.closest?.('a,button,label,dialog')) return; poke(e.clientX, e.clientY); press.down = true; press.mouse = e.pointerType === 'mouse'; }, { passive: true });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { press.mouse = true; poke(e.clientX, e.clientY); } else if (press.down) poke(e.clientX, e.clientY); }, { passive: true });
addEventListener('touchmove', e => { if (press.down && e.touches[0]) poke(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
for (const n of ['pointerup', 'touchend', 'touchcancel']) addEventListener(n, () => press.down = false, { passive: true });
function dent(dt, ok) {
  const on = ok && (press.down || press.mouse) && press.x ? k.under(press.x, press.y, innerWidth, canvas.clientHeight || innerHeight) : null, want = on ? (press.down ? .3 : .13) : 0;
  if (on) { const f = Math.abs(press.d) < .015 ? 1 : 1 - Math.exp(-dt*20); press.at = [lerp(press.at[0], on[0], f), lerp(press.at[1], on[1], f)]; }
  for (let i = 0, h = dt/3; i < 3; i++) { press.v += ((want - press.d)*190 - press.v*15)*h; press.d += press.v*h; } if (!want && Math.abs(press.d) < .002 && Math.abs(press.v) < .02) press.d = press.v = 0;
  k.s.dent = [press.at[0], press.at[1], press.d, .31];
}
/* the working thread: on the table while it knits, then hanging in front of you */
function thread(q, dt, tip, W, H, tall, c, now) {
  const s = k.s, yr = s.fat*k.unit*.94; s.thread = s.ball = null; s.threads = []; s.front = false; s.wall = null; s.paneC = [.5, .37, .27]; s.shadow = 1;
  if (q < .47) {
    swing.a = swing.b = swing.w = 0;
    const br = yr/k.thin, hero = tall ? [.34, .5] : [1.96 - clamp(1.8 - W/H, 0, .5)*.85, -.42], away = tall ? [tip.p[0] + .6, 1.92] : [tip.p[0] + 1.1, 2.15], g1 = ease(span(q, .05, .17)), g2 = ease(span(q, .41, .47)), bp = mixv(mixv(hero, [2.3, 1.2], Math.min(1, g1*2)), away, g1), ball = [bp[0] + g2*2.2, bp[1] + g2*2.6, lerp(s.floorZ, tall ? k.sheet(hero[0], hero[1])[2] + (.22 + s.fat)*k.unit : s.floorZ, 1 - g1) + br], end = [ball[0] - br*.62, ball[1] + br*.25, ball[2] - br*.1];
    const top = s.prog*R*.78*k.unit - R*.39*k.unit, lie = (.22 + s.fat)*k.unit + yr*.8, grown = ease(span(born, .8, 1))*(cz ? ease(span(now, landed + 60, landed + 620))*(landed ? 1 : 0) : 1), len = Math.hypot(tip.p[0] - end[0], tip.p[1] - end[1], tip.p[2] - end[2])*lerp(1.22, 1.07, c) + lerp(.28, .02, c), to = M.norm(M.sub(end, tip.p));
    if (!ropeA.live) ropeA.lay(tip.p, end, [.5, .2, .1]);
    // it leaves the stitch, then lies down on the table or the blanket
    ropeA.step(dt, tip.p, end, len/(ropeA.n - 1), [0, 0, -5.5], { damp: .955, iters: 16, from: M.norm([lerp(tip.d[0], to[0]*1.2, c), lerp(tip.d[1], to[1]*1.2, c), lerp(tip.d[2], to[2], c) + .45]), floor: (x, y) => Math.abs(x) < 1.35 && y < top && y > -1.96 ? k.sheet(x, y)[2] + lie : s.floorZ + yr });
    const m = k.model(), n = ropeA.n, w = yr*grown*(1 - ease(span(q, .425, .465)));
    if (w > .0005) { for (let i = 0; i < n; i++) { const P = M.apply(m, [ropeA.p[i*3], ropeA.p[i*3+1], ropeA.p[i*3+2]]); pts[i*4] = P[0]; pts[i*4+1] = P[1]; pts[i*4+2] = P[2]; pts[i*4+3] = w; } k.points(pts, n); s.thread = { n, ds: len/(n - 1), per: 1/(6.2832*yr), twist: .33/yr, ply: .3, cap: 0, col: THREAD, bias: .006, bump: .22, nap: 1.4, grow: lerp(.18, .26, c), hair: lerp(.14, .3, c), ref: [m[8], m[9], m[10]] }; }
    const head = s.prog*k.cols*R; spinA = turn(spinA, [.25, 1, .3], clamp((head - headWas)*.011, -.5, .5)); headWas = head;
    const pen = cz && q < .1 ? writeWord(q, dt, W, H, M.apply(m, ball), br, now) : (wt = 1, landed = landed || 1, null); if (pen) spinA = turn(ID, [.3, 1, 0], -pen.roll*16);
    s.ball = { p: pen ? pen.p : M.apply(m, ball), top: pen ? pen.top : false, spin: spinA, r: pen ? pen.r : br, col: THREAD, bias: .008, nap: 1.4, ply: .3, grow: lerp(.16, .24, c), hair: lerp(.14, .3, c) };
  } else {
    const rb = laneR(), rs = rb*k.thin, ax = laneX(W, H)*W, L = H*lerp((tall ? .44 : .6)*ease(span(q, .47, .57)), 1.36, ease(span(q, .915, .975))), len = Math.max(20, L + 60 - rb);
    const push = -(s.gust ? Math.sin(s.gust*Math.PI)*(420 + 320*Math.sin(k.t*2.3)) : 0) - clamp(vScroll*15, -420, 1200), hold = Math.pow(ease(span(q, .9, .978)), 2);
    for (let i = 0, h = dt/4; i < 4; i++) { swing.w += (-8200/len*Math.sin(swing.a) - 1.7*swing.w + push/len*Math.cos(swing.a))*h; swing.a = clamp(swing.a + swing.w*h, -.6, .6); }
    swing.a *= 1 - hold; swing.b = lerp(swing.b, swing.a, 1 - Math.exp(-dt*5)); if (q >= HAND) return; // from here the thread on the page takes over
    const n = 64, d = 1, z = M.norm(M.sub(s.eye, s.target)), u = k.perPx(d, H), E = [ax + Math.sin(swing.a)*len, -60 + Math.cos(swing.a)*len], C = [ax + Math.sin(swing.b)*len*.55, -60 + Math.cos(swing.b)*len*.55];
    for (let i = 0; i < n; i++) { const t = i/(n - 1), v = 1 - t, f = (1 - t)*len, wob = (Math.sin(f*.019)*2.6 + Math.sin(f*.043 + 1)*1.2)*clamp(f/90)*clamp(t*8)*(1 - hold), P = k.place((v*v*ax + 2*v*t*C[0] + t*t*E[0] + wob)/W, (v*v*-60 + 2*v*t*C[1] + t*t*E[1])/H, d, W, H); pts[i*4] = P[0]; pts[i*4+1] = P[1]; pts[i*4+2] = P[2]; pts[i*4+3] = rs*u; }
    const dir = unit(E[0] - C[0], E[1] - C[1]), B = [E[0] + dir[0]*rb*.9, E[1] + dir[1]*rb*.9];
    k.points(pts, n); s.front = true;
    s.thread = { n, ds: len/(n - 1)*u, s0: -len*u, per: 1/(6.2832*rs*u), twist: .33/(rs*u), ply: .34, cap: 0, col: THREAD, bias: 0, bump: .22, nap: 1.5, grow: .22, hair: .14, ref: z };
    spinB = turn(spinB, [.2, 1, .1], clamp((L - lenWas)*.004, -.3, .3)); lenWas = L;
    s.ball = { p: k.place(B[0]/W, B[1]/H, d, W, H), spin: turn(spinB, [0, 0, 1], -swing.a), r: rb*u, col: THREAD, bias: 0, nap: 1.4, ply: .3, grow: .2, hair: .14 };
  }
}

/* ---------- design your own ---------- */
const pick = { style: 'Cabin Sock', c1: 'Grey', c2: 'Rich Burgundy', size: 1 };
const STYLES = ['Solid', 'Pop of Colour', 'Cabin Sock', 'Team stripes'];
const SIZES = [['30 x 50 in', 120, .8, .86, 'Baby'], ['40 x 60 in', 140, 1, 1, 'Most popular'], ['50 x 70 in', 200, 1.18, 1.12, 'Large throw']];
const radio = (box, name, list, on, make) => { box.innerHTML = list.map((v, i) => make(v, i, `<input type="radio" name="${name}" value="${i}"${i === on ? ' checked' : ''}>`)).join(''); };
const names = KIN.map(y => y.n), kin = n => KIN[names.indexOf(n)], slug = n => n.toLowerCase().replace(/[ -]/g, '_');
/* names the site used before Cass's own list */
const WAS = { vintage: 'Vintage White', cream: 'Vintage White', oat: 'Bone', truffle: 'Taupe Grey', blush: 'Chalk Pink', red: 'Rich Burgundy', sage: 'Misty Green', forest: 'Malachite', teal: 'Blue Spruce', charcoal: 'Black' };
radio($('#styles'), 'style', STYLES, 2, (v, i, inp) => `<label>${inp}${v}</label>`);
const ballAt2 = i => '--x:' + i % 12 + ';--y:' + Math.floor(i/12);
for (const id of ['c1', 'c2']) radio($('#' + id), id, KIN, names.indexOf(pick[id]), (y, i, inp) => `<label title="${y.n}" data-f="${y.f}"${y.l ? ' class="lim"' : ''} style="${ballAt2(i)};--c:rgb(${C[y.n]})">${inp.replace('>', ` aria-label="${y.n}${y.l ? ', while it lasts' : ''}">`)}<span>${y.n}</span></label>`);
/* ten families: a tap runs the wall to that family, and the wall lights the family it's on */
for (const id of ['c1', 'c2']) {
  const w = $('#' + id), bar = w.previousElementSibling.lastElementChild, first = f => [...w.children].find(l => +l.dataset.f === f && !l.hidden); bar.previousElementSibling.textContent = 'All ' + KIN.length; bar.innerHTML = window.YARN.families.map((f, i) => `<button type="button" data-f="${i}" aria-pressed="false">${f}</button>`).join(''); const bs = [...bar.children]; let on = -1, t = 0;
  const lit = f => { if (f === on) return; on = f; bs.forEach((b, i) => b.setAttribute('aria-pressed', i === f)); const b = bs[f]; if (b) bar.scrollTo({ left: b.offsetLeft - bar.offsetLeft - 16, behavior: RM ? 'auto' : 'smooth' }); };
  const spot = () => { t = 0; if (!w.clientWidth) return; const l = w.scrollLeft, v = w.scrollTop, flat = w.scrollWidth > w.clientWidth + 4; let f = 0; if (flat && l + w.clientWidth > w.scrollWidth - 6 || !flat && v + w.clientHeight > w.scrollHeight - 6) f = on > 0 ? on : 9; else for (const b of w.children) { if (b.hidden) continue; if (flat ? b.offsetLeft <= l + w.clientWidth/2 : b.offsetTop <= v + w.clientHeight/2 - 20) f = +b.dataset.f; else break; } lit(f); };
  w.addEventListener('scroll', () => { if (!t) t = requestAnimationFrame(spot); }, { passive: true }); bs.forEach((b, i) => b.addEventListener('click', () => { wake(); const l = first(i); if (!l) return; w.scrollTo({ left: l.offsetLeft - 14, top: l.offsetTop - 8, behavior: RM ? 'auto' : 'smooth' }); lit(i); })); w.see = () => { const l = w.querySelector(':checked')?.closest('label'); if (l && w.clientWidth) { w.scrollTo({ left: l.offsetLeft - w.clientWidth/2 + 40, top: l.offsetTop - w.clientHeight/2 + 34, behavior: 'instant' }); lit(+l.dataset.f); } };
}
for (const b of $$('.which button')) b.addEventListener('click', () => { wake(); which(b.dataset.w); });
function which(w) { panel.dataset.w = w; for (const b of $$('.which button')) b.setAttribute('aria-pressed', b.dataset.w === w); $('#' + w).see(); }
radio($('#sizes'), 'size', SIZES, 1, (v, i, inp) => `<label>${inp}<span>${v[0]}</span><em>${v[4]}</em><small>$${v[1]}</small></label>`);
let stage = .4, dScale = [1, 1], spin = 0, tilt = 0, vSpin = 0, drag = null, kn = 1, knFrom = null, knCol = THREAD, rowsNow = null, rowsOld = null, tapeTo = 0, tapeOn = 0, tapePic = null;
const lin = c => c.map(v => Math.pow(v/255, 2.2)), panel = $('#panel'), dh = $('#dh'), navH = () => at0(nav).height, sheetUp = () => innerWidth <= 900 && innerHeight > innerWidth;
const words = () => `${pick.style === 'Solid' ? pick.c1 : `${pick.style} in ${pick.c1}${pick.c1 === pick.c2 ? '' : ' and ' + pick.c2}`}, ${SIZES[pick.size][0].replace(/ /g, ' ')}`;
function refresh(instant) {
  const striped = pick.style !== 'Solid';
  $('#f2').hidden = !striped; $('[data-tab=c2]').disabled = $('[data-w=c2]').disabled = !striped; if (!striped && panel.dataset.tab === 'c2') tab('c1'); if (!striped && panel.dataset.w === 'c2') which('c1'); $('#o1').textContent = pick.c1; $('#o2').textContent = pick.c2; $('#price').textContent = '$' + SIZES[pick.size][1]; $('#line').textContent = words(); $('#pat').textContent = $('#patf').textContent = striped ? 'Patterns can cost extra.' : ''; $('#mini').innerHTML = [pick.c1, ...(striped ? [pick.c2] : []), ...(/Cabin|Team/.test(pick.style) ? ['Vintage White'] : [])].filter((n, i, a) => a.indexOf(n) === i).map(n => '<i style="' + ballAt2(names.indexOf(n)) + ';--c:rgb(' + C[n] + ')"></i>').join(''); { const l = [pick.c1, striped ? pick.c2 : ''].filter((n, i, a) => n && kin(n).l && a.indexOf(n) === i); $('#lim').textContent = l.length ? l.join(' and ') + (l.length > 1 ? ': while they last.' : ': while it lasts.') : ''; }
  panel.dispatchEvent(new Event('design'));
  const rows = pattern(R, pick.style, C[pick.c1], C[pick.c2]);
  if (instant === true || !rowsNow) { rowsNow = rowsOld = rows; kn = 1; return; }
  if (String(rows) === String(rowsNow)) return; const f = kn < 1 ? Math.floor(kn*R) : R; rowsOld = rowsNow.map((v, i) => i < f ? v : rowsOld[i]); rowsNow = rows; kn = 0;
}
panel.addEventListener('change', e => { wake(); const i = +e.target.value, b = e.target.closest('label').getBoundingClientRect(); knFrom = [b.left + b.width/2, b.top + b.height/2]; if (e.target.name === 'c1' || e.target.name === 'c2') knCol = lin(C[names[i]]); else knCol = lin(C[pick.c1]); if (e.target.name === 'size') tapeTo = performance.now() + 6000; pick[e.target.name] = e.target.name === 'style' ? STYLES[i] : e.target.name === 'size' ? i : names[i]; refresh(); });
$('#panel').addEventListener('submit', e => e.preventDefault());
for (const b of $$('.tabs button')) b.addEventListener('click', () => { wake(); tab(b.dataset.tab); });
function tab(t) { panel.dataset.tab = t; for (const b of $$('.tabs button')) b.setAttribute('aria-pressed', b.dataset.tab === t); if (t === 'c1' || t === 'c2') $('#' + t).see(); }
const choose = (st, a, b, z) => { if (st) pick.style = st; if (C[a]) pick.c1 = a; if (C[b]) pick.c2 = b; if (z >= 0) pick.size = z; for (const [n, v] of [['style', STYLES.indexOf(pick.style)], ['c1', names.indexOf(pick.c1)], ['c2', names.indexOf(pick.c2)], ['size', pick.size]]) $('input[name=' + n + '][value="' + v + '"]').checked = true; knFrom = null; refresh(); for (const id of ['c1', 'c2']) $('#' + id).see(); };
/* a shared link opens on that blanket */
{ const m = (new URLSearchParams(location.search).get('b') || '').split('-'), n = v => names.find(x => slug(x) === v) || WAS[v], st = { solid: 0, pop: 1, cabin: 2, team: 3 }[m[0]]; if (st >= 0 && n(m[1]) && n(m[2]) && /^[012]$/.test(m[3])) choose(STYLES[st], n(m[1]), n(m[2]), +m[3]); }
refresh(true);
let toastT; const toast = m => { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); };
$('#order').addEventListener('click', () => { const msg = `Hi Cass! I'd like a blanket: ${words()}.`; navigator.clipboard?.writeText(msg).then(() => toast('Copied. Paste it in your message.'), () => toast(words())); });
const view = $('#view');
view.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag = [e.clientX, e.clientY]; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', e => { if (!drag) return; vSpin = (e.clientX - drag[0])*.007; spin += vSpin; tilt = clamp(tilt + (e.clientY - drag[1])*.004, -.5, .5); drag = [e.clientX, e.clientY]; });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => drag = null);
function sceneDesign(now, dt) {
  const s = k.s, r = at0(design), wide = innerWidth > 900, v = sheetUp() ? at0(view) : view.getBoundingClientRect();
  if (!drag) { spin += vSpin; vSpin *= Math.exp(-dt*3.2); spin = lerp(spin, clamp(spin, -.9, .9), 1 - Math.exp(-dt*3)); tilt *= Math.exp(-dt*1.2); }
  kn = Math.min(1, kn + dt/1.9); k.pair(rowsOld, rowsNow);
  const z = SIZES[pick.size], W = innerWidth, H = canvas.clientHeight || innerHeight; dScale = mixv(dScale, [z[2], z[3]], 1 - Math.exp(-dt*6));
  const come = ease(clamp(1 - r.top/innerHeight));
  Object.assign(s, { eye: [0, .1, 7.3], target: [0, 0, 0], wave: .2, sun: [.55,.66,.55], exp: .8, roll: 0, floor: 0, scale: dScale, lift: .15, prog: 1, mix: 1, knit: kn < 1 ? kn*k.cols*R : -1, gust: 0, reach: 3.2, focus: null, rowsIn: null, close: false, fat: .287, deep: 1, fuzz: 2, hair: .1, grow: .034, nap: .75, bump: 0, thread: null, threads: [], ball: null, front: false, blanket: true, pane: 0 });
  s.fov = wide ? fitFov(43, .35) : 46 + 22*clamp(.62 - innerWidth/innerHeight, 0, .5);
  s.shift = [wide ? ((v.left + v.right)/innerWidth - 1) : 0, wide ? -.02 : 1 - (v.top + v.bottom + 28)/innerHeight];
  s.rot = [-.2 + tilt + my*.08, -.32 + spin + mx*.2 + (1 - come)*1.1, .05]; s.pos = [0, 0, 0];
  if (!wide) s.eye = [0, .1, 8.6];
  if (sheetUp()) { const h2 = at0(dh), top = Math.max(navH(), h2.bottom) + 6, bot = at0(panel).top, room = Math.max(90, bot - top); s.fov = 38; s.eye = [0, .1, Math.max(4.7*H/(2*Math.tan(.3316)*room*.97), 3.9*H/(2*Math.tan(.3316)*W*.86))]; s.shift = [tapeOn*.05, 1 - (top + bot)/H]; s.target = [0, 0, 0]; }
  Object.assign(s, TRUE); s.wall = [.85, DAY.x*.5, .12, 1.75]; s.pane = .13; s.paneC = [.4, .37, .34]; k.t = tick/1000;
  dent(dt, true);
  // the new colour comes off its own ball, through the working stitch
  if (kn < 1 && knFrom) { const tip = k.tip(kn*k.cols*R), T = M.apply(k.model(), tip.p), w = k.project(T, W, H).w, py = sheetUp() ? at0(panel).top + 14 : knFrom[1], g = k.glass(w*.82, W, H), A = g(knFrom[0], py), r = s.fat*k.unit*.94*ease(span(kn, 0, .06))*(1 - ease(span(kn, .94, 1))), c = curve([A, mixv(A, T, .35).map((v, i) => i === 1 ? v - .12 : v), mixv(A, T, .72).map((v, i) => i === 2 ? v + .34 : v), T], 110); for (let i = 0; i < 110; i++) { pts[i*4] = c.Q[i][0]; pts[i*4+1] = c.Q[i][1]; pts[i*4+2] = c.Q[i][2]; pts[i*4+3] = Math.max(1e-4, r); } k.points(pts, 110, 3); s.threads.push(yarn({ row: 3, n: 110, ds: c.ds, cap: 0, col: knCol, bias: .006, s0: -kn*6, ref: M.norm(M.sub(s.eye, s.target)), top: false }, s.fat*k.unit*.94)); }
  const sizing = sheetUp() ? panel.dataset.tab === 'size' : now < tapeTo; tapeOn = lerp(tapeOn, sizing ? 1 : 0, 1 - Math.exp(-dt*7)); if (Math.abs(tapeOn - (sizing ? 1 : 0)) < .004) tapeOn = sizing ? 1 : 0; s.tapes = tapeOn > .01 && k.tape(tapePic = tapePic || tapeArt()) ? tape(z) : null;
  /* pale yarn gets a deeper wall, dark yarn a lighter one, so either stands out */
  { const c = C[pick.c1], l = (c[0]*.3 + c[1]*.59 + c[2]*.11)/255; stage = lerp(stage, ease(span(l, .5, .84)), 1 - Math.exp(-dt*4)); setBg(mixv([237, 232, 224], [219, 213, 204], stage)); } dark = false;
}

/* a still of any blanket with nothing behind it, drawn into a corner of the canvas and copied out */
function snap(rows, o, w, h) {
  const s = k.s, keep = { ...s }, c = k.canvas, f = Math.min(1, c.width/w, c.height/h), W = Math.round(w*f), H = Math.round(h*f), out = document.createElement('canvas');
  Object.assign(s, { eye: [0, 0, 7.4], target: [0, 0, 0], fov: 38, rot: [0, 0, 0], pos: [0, 0, 0], scale: [1, 1], shift: [0, 0], wave: .16, roll: 0, gust: 0, lift: .12, prog: 1, mix: 1, knit: -1, ...TRUE, fat: .287, fuzz: 3, hair: .12, grow: .036, nap: .75, bump: 0, close: false, rowsIn: null, floor: 0, pane: 0, wall: null, dent: [0, 0, 0, 1], bend: [0, 0, 9, 9], thread: null, threads: [], ball: null, front: false, tapes: null, blanket: true, reach: 3.2, focus: null }, o);
  k.pair(rows, rows); k.W = W; k.H = H; k.draw(3.2); out.width = W; out.height = H; out.getContext('2d').drawImage(c, 0, c.height - H, W, H, 0, 0, W, H); Object.assign(s, keep); k.W = 0; wake(); return out;
}

/* a printed tape, 72 inches of it */
function tapeArt() { const c = document.createElement('canvas'), L = phone ? 2048 : 4096, h = L/64, x = (c.width = L, c.height = h, c.getContext('2d')), u = L/72, f = h/64; x.fillStyle = '#F2D272'; x.fillRect(0, 0, L, h); x.fillStyle = '#272724'; for (let i = 0; i < 576; i++) x.fillRect(i*u/8, 0, (i % 8 ? 1 : 1.7)*f, (i % 8 === 0 ? 27 : i % 4 === 0 ? 19 : i % 2 === 0 ? 13 : 8)*f); x.font = '700 ' + 27*f + 'px Quicksand,sans-serif'; x.textAlign = 'center'; for (let i = 1; i < 72; i++) { x.fillStyle = i % 12 ? '#272724' : '#A41017'; x.fillText(i, i*u - 15*f, 55*f); } x.fillStyle = '#C9C4BA'; x.fillRect(0, 0, 9*f, h); return c; }
const tapeD = new Float32Array(2*42*2*8);
function tape(z) { const s = k.s, m = k.model(), [w, h] = z[0].split(' x ').map(parseFloat), hx = 1.3, hy = R*.78*k.unit/2, sx = s.scale[0], sy = s.scale[1], N = M.norm([m[8], m[9], m[10]]); let o = 0; const run = (len, at) => { for (let i = 0; i <= 41; i++) { const t = i/41*tapeOn, a = at(t), b = at(t + .01), T = M.norm(M.sub(b, a)), S = M.norm(M.cross(N, T)); for (const e of [-1, 1]) { tapeD.set([a[0] + S[0]*.1*e, a[1] + S[1]*.1*e, a[2] + S[2]*.1*e, ...N, t*len/72, e < 0 ? .02 : .98], o); o += 8; } } }; run(h + 1, t => M.apply(m, [-hx - .2/sx, -hy + t*2*hy*(h + 1)/h, .05 + .03*Math.sin(t*8)])); run(w + 1, t => M.apply(m, [-hx + t*2*hx*(w + 1)/w, -hy - .24/sy, .05 + .02*Math.sin(t*7)])); return { d: tapeD, r: [[0, 84], [84, 84]] }; }

/* ---------- the thread down the page ---------- */
const tc = $('#thread'), tw = $('#yarn');
let y = null, path = null, sNow = -1, sWas = -1, vel = 0, spinP = ID, lastKey = '';
const lane = { r: 0, rb: 0 };
const unit = (x, v) => { const l = Math.hypot(x, v) || 1; return [x/l, v/l]; };
/* a pen that draws in long easy curves, curls and rings */
function pen(x, v) {
  const P = [[x, v]]; let cur = [x, v], dir = [0, 1];
  return { P,
    to(x, v, dx, dv, a = .42, b = a) { const d = unit(dx, dv), D = Math.hypot(x - cur[0], v - cur[1]), p = [cur[0] + dir[0]*D*a, cur[1] + dir[1]*D*a], q = [x - d[0]*D*b, v - d[1]*D*b], n = Math.max(8, Math.ceil(D/3)); for (let i = 1; i <= n; i++) { const t = i/n, u = 1 - t; P.push([u*u*u*cur[0] + 3*u*u*t*p[0] + 3*u*t*t*q[0] + t*t*t*x, u*u*u*cur[1] + 3*u*u*t*p[1] + 3*u*t*t*q[1] + t*t*t*v]); } cur = [x, v]; dir = d; return this; },
    curl(r, side, slide = 1.3) { const nx = -dir[1]*side, ny = dir[0]*side, c = cur, n = Math.ceil(r*2.4); for (let i = 1; i <= n; i++) { const f = i/n*Math.PI*2, e = i/n; P.push([c[0] + nx*r*(1 - Math.cos(f)) + dir[0]*(r*Math.sin(f) + slide*r*e), c[1] + ny*r*(1 - Math.cos(f)) + dir[1]*(r*Math.sin(f) + slide*r*e)]); } cur = P[P.length - 1].slice(); return this; },
    ring(cx, cy, r0, r1, a0, turns) { const n = Math.ceil(Math.abs(turns)*r0*2.2); for (let i = 1; i <= n; i++) { const t = i/n, a = a0 + turns*Math.PI*2*t, r = lerp(r0, r1, t); P.push([cx + Math.cos(a)*r, cy + Math.sin(a)*r]); } const a = a0 + turns*Math.PI*2, s = Math.sign(turns); cur = P[P.length - 1].slice(); dir = unit(-Math.sin(a)*s, Math.cos(a)*s); return this; } };
}
function route() {
  const W = root.clientWidth, vh = bg.clientHeight, small = W < 760, box = e => { const el = $(e), w = el.offsetWidth, h = el.offsetHeight; let l = 0, t = 0; for (let n = el; n; n = n.offsetParent) { l += n.offsetLeft; t += n.offsetTop; } return { l, t, w, h, r: l + w, b: t + h, cx: l + w/2, cy: t + h/2 }; };
  lane.rb = laneR(); lane.r = lane.rb*.15;
  const G = box('.gallery'), gt = box('.gallery .top'), gh = box('.gallery h2'), gc = box('.ctrl'), rl = box('.rail'), wd = box('.words'), bb = box('.big'), ex = box('.expand'), de = box('.design'), ig = box('.insta'), it = box('.insta .top'), ih = box('.insta h2'), il = box('.insta .top .text'), st = box('.strip'), la = box('.last'), ba = box('.last .badge');
  const textEnd = q => { const r = document.createRange(); r.selectNodeContents($(q)); let m = 0; for (const b of r.getClientRects()) m = Math.max(m, b.right); return m; };
  const hl = $('.homes') && box('.homes .line'), hs = hl && box('.homes'), nx = hs || ig, nt = box(hl ? '.homes .top' : '.insta .top'), nh = box(hl ? '.homes h2' : '.insta h2'); const X = f => f*W, edge = small ? X(.03) : X(.042), x0 = X(laneX(W, vh)), between = (a, b, f) => b.l - a.r > 34 && b.t < a.b ? (a.r + b.l)/2 : X(f), cw = small ? 22 : W < 1100 ? 28 : 42;
  // hangs down the end of the film, over the edge, past the heading and behind the blankets
  const d = pen(x0, G.t - vh*1.35).to(x0, G.t + 10, 0, 1, .33).to(x0 - X(.012), G.t + (gt.t - G.t)*.34, -.25, 1);
  if (small) { const clear = gh.w ? Math.min(W - lane.r - 3, Math.max(X(.86), textEnd('.gallery h2') + lane.r*2.4)) : X(.86); d.to(clear, gh.cy, 0, 1).to(X(.8), rl.t + 60, -.5, 1); } else d.to(X(.73), G.t + (gt.t - G.t)*.6, -1, .1).curl(cw, -1).to(between(gh, gc, .64), gt.cy, -.12, 1);
  if (!small && gc.h && gc.l < X(.6)) d.to(Math.max(edge + 20, gc.l - lane.r*3 - 14), gc.cy, -.1, 1);
  d.to(X(small ? .2 : .42), rl.cy, -.3, 1).to(X(.3), rl.b + (G.b - rl.b)*.34, .7, 1).to(X(.55), rl.b + (G.b - rl.b)*.62, 1, -.05).curl(small ? 22 : 40, -1).to(X(.935), wd.t + 20, .1, 1);
  // the words: down the side, then under the last line
  d.to(X(small ? 1 : .965), bb.cy, -.05, 1).to(X(.78), bb.b + (wd.b - bb.b)*.5, -1, .1).curl(small ? 22 : 38, 1).to(X(.2), wd.b - (wd.b - bb.b)*.28, -1, .35);
  // down the margin beside the photo row
  if ($('.made')) { const mk = box('.made'), tr = box('.trio'); d.to(edge, mk.t, 0, 1).to(edge*.6, tr.b, 0, 1); }
  d.to(X(.09), ex.t + 30, 0, 1);
  // round behind the photo of Cass
  d.to(X(.14), ex.t + vh*.34, .9, 1).to(X(.5), ex.t + vh*.62, 1, .1).to(X(.9), ex.t + vh*.86, .2, 1).to(X(.5), ex.t + vh*1.3, -1, .2).to(X(.08), ex.t + vh*1.62, -.1, 1).to(X(.05), ex.b - vh*.3, 0, 1).to(edge, de.t + 30, 0, 1);
  // beside the blanket you design
  if (small) { const pt = sheetUp() && box('.panel').t > de.t + 60 ? box('.panel').t : de.t + de.h*.5; d.to(lane.r + 4, de.t + (pt - de.t)*.5, 0, 1).to(lane.r + 4, pt + 30, 0, 1).to(X(.5), pt + (de.b - pt)*.55, 1, .15).to(X(.965), nx.t + (nt.t - nx.t)*.25, 0, 1); } else d.to(edge + 8, de.t + de.h*.4, .05, 1).to(edge - 4, de.b - 60, -.05, 1).to(edge, nx.t + (nt.t - nx.t)*.2, .1, 1);
  // the next part down: over its heading, then on to the pictures
  if (small) { if (hl) d.to(X(.6), nt.t - (nt.t - nx.t)*.4, -1, .2).to(lane.r + 2, nt.t, 0, 1).to(lane.r + 2, hl.t - 46, 0, 1).to(X(.5), hl.t + 30, 1, .02, .5, .42).to(W - lane.r - 3, hl.t + 80, .1, 1, .36, .3).to(W - lane.r - 3, hs.b - 10, 0, 1); d.to(W - lane.r - 3, it.t - 8, 0, 1).to(X(.94), st.t - 10, -.4, 1); }
  else { d.to(X(.07), nt.t - (nt.t - nx.t)*.46, 1, .12).to(Math.max(X(.46), Math.min(nh.r + 16, X(.62))), nt.t - (nt.t - nx.t)*.5, 1, 0).curl(cw + 4, 1, 1.35); if (hl) d.to(X(.965), nt.cy, .05, 1).to(X(.972), hl.t - 60, 0, 1).to(X(.78), hl.t + 22, -1, .06, .5, .3).to(X(.5), hl.t + 34, -1, 0).to(X(.2), hl.t + 22, -1, -.06).to(X(.04), hl.t + 120, 0, 1, .4, .4).to(X(.04), hs.b - 30, 0, 1).to(X(.3), hs.b + (it.t - hs.b)*.4, 1, .1).curl(cw, -1, 1.35).to(between(ih, il, .7), it.cy, .2, 1); else d.to(between(ih, il, .7), it.cy, .05, 1); }
  // behind the pictures, and round her logo
  const rr = ba.w/2 + lane.r*2.1, far = Math.min(W - lane.r - 6, ba.cx + rr + Math.min(X(small ? .13 : .16), 250)); d.to(X(small ? .4 : .5), st.cy, -.5, 1).to(X(small ? .42 : .52), st.b + (la.t - st.b)*.55, 1, .5).to(far, la.t + (ba.t - la.t)*.42, -.05, 1, .5, .4).to(ba.cx + rr, ba.cy - rr*.02, 0, 1, .5, .42).ring(ba.cx, ba.cy, rr, rr, 0, 1).ring(ba.cx, ba.cy, rr, rr + lane.r*.5, 0, .055);
  // even spacing
  const P = d.P, ds = phone ? 2.4 : 3, Q = [P[0]]; let acc = 0; for (let i = 1; i < P.length; i++) { const a = P[i-1], b = P[i], L = Math.hypot(b[0]-a[0], b[1]-a[1]); let e = ds - acc; while (e <= L) { Q.push([a[0] + (b[0]-a[0])*e/L, a[1] + (b[1]-a[1])*e/L]); e += ds; } acc = L - (e - ds); }
  const n = Q.length, rad = lane.r, o = { n, ds, len: (n-1)*ds, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n).fill(rad*.92), top: new Float32Array(n), low: new Float32Array(n), W, ring: rr*Math.PI*2.5 };
  // never quite straight: a slow wander, kept out of the first few steps so it meets the thread above
  for (let i = 0; i < n; i++) { const a = Q[Math.max(0, i-2)], b = Q[Math.min(n-1, i+2)], e = unit(b[0]-a[0], b[1]-a[1]), s = i*ds, w = (Math.sin(s*.0113)*3.4 + Math.sin(s*.0277 + 1.7)*1.7)*(small ? .6 : 1)*clamp(s/260)*clamp((n-1-i)*ds/300); o.x[i] = Q[i][0] - e[1]*w; o.y[i] = Q[i][1] + e[0]*w; }
  // where it crosses itself, the later part goes over the top
  const cell = rad*4, grid = new Map(), key = (a, b) => a*100003 + b;
  for (let i = 0; i < n; i += 3) { const gx = Math.floor(o.x[i]/cell), gy = Math.floor(o.y[i]/cell); let z = o.z[i]; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const l = grid.get(key(gx+u, gy+v)); if (l) for (const j of l) if (i - j > 46) { const d2 = (o.x[i]-o.x[j])**2 + (o.y[i]-o.y[j])**2; if (d2 < rad*rad*9) z = Math.max(z, rad*.92 + rad*2.15*Math.exp(-d2/(rad*rad*4.4))); } } for (let j = i; j < Math.min(n, i + 3); j++) o.z[j] = z; const kk = key(gx, gy); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(i); }
  for (let t = 0; t < 12; t++) for (let i = 1; i < n-1; i++) o.z[i] = (o.z[i-1] + 2*o.z[i] + o.z[i+1])/4;
  let m = -1e9; for (let i = 0; i < n; i++) { m = Math.max(m, o.y[i]); o.top[i] = m; } m = 1e9; for (let i = n-1; i >= 0; i--) { m = Math.min(m, o.y[i]); o.low[i] = m; }
  path = o; lastKey = '';
}
/* last index whose value is not past v, in a list that only rises */
const find = (a, v) => { let lo = 0, hi = a.length - 1; if (a[0] > v) return -1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= v) lo = m; else hi = m - 1; } return lo; };
const make = () => { if (y === null) try { y = new Yarn(tc, { page: true, threadSeg: phone ? 520 : 1000, shadow: phone ? 1024 : 1536, ballSeg: phone ? 36 : 52 }); tc.addEventListener('webglcontextlost', () => { y = false; tc.style.display = 'none'; root.classList.add('noyarn'); }); } catch (e) { y = false; } if (!y) root.classList.add('noyarn'); return y; };
function pageThread(now, dt) {
  const vh = innerHeight, sc = scrollY, begin = film.offsetTop + film.offsetHeight - vh;
  if (sc < begin - vh || (sp < HAND && sc < begin + vh*.4)) { if (tc.style.display !== 'none') tc.style.display = 'none'; sNow = sWas = -1; return; }
  if (!make()) return; if (!y.ok) { try { if (!y.ready()) return; } catch (e) { y = false; return; } }
  if (!path || path.W !== root.clientWidth) route();
  if (tc.style.display === 'none') tc.style.display = '';
  // how far it has run: the ball keeps just below the middle of the screen, and is home by the end of the page
  const max = deep() - vh, rho = lerp(1.14, .62, ease(span(sc - begin, 0, vh*.62))); let goal = Math.max(0, find(path.top, sc + vh*rho))*path.ds; goal = lerp(goal, path.len, ease(span(sc, max - vh*.46, max - 8)));
  if (sNow < 0) sNow = sWas = Math.max(goal - vh*2.2, Math.min(goal, vh*1.6));
  if (Math.abs(goal - sNow) > vh*2.2) sNow = goal - Math.sign(goal - sNow)*vh*2.2;
  sNow = lerp(sNow, goal, 1 - Math.exp(-dt*6.5)); if (Math.abs(goal - sNow) < .4) sNow = goal;
  vel = lerp(vel, clamp((sNow - sWas)/Math.max(dt, .004)*.011, -13, 13), 1 - Math.exp(-dt*7)); if (Math.abs(vel) < .02) vel = 0;
  const pad = 70, H = bg.clientHeight + pad*2, top = Math.round(clamp(sc - pad, 0, Math.max(0, tw.clientHeight - H))), key = [top, sNow.toFixed(1), vel.toFixed(2), innerWidth, vh].join();
  if (key === lastKey) { sWas = sNow; return; } lastKey = key;
  paint(now, top, H, ease(span(sc - begin, -vh*.12, vh*.02)));
}
/* the thread as it is once sNow of it has run out, for a window whose top edge is at top */
function paint(now, top, H, shade) {
  const W = path.W; tc.style.height = H + 'px'; tc.style.transform = `translate3d(0,${top}px,0)`; y.size(W, H, Math.min(own, phone ? 2 : 1.5));
  const iT = sNow/path.ds, on = iT > 2, get = (i, arr) => { const f = clamp(i, 0, path.n - 1.001), j = Math.floor(f); return lerp(arr[j], arr[j+1], f - j); };
  // only what is on screen: back from the ball to the last point that could still be in view
  let a = Math.max(0, Math.min(find(path.top, top - 220), Math.floor(iT) - 4)), step = 1; while ((iT - a)/step > 1008) step++;
  const n = Math.max(2, Math.floor((iT - a)/step) + 1), first = iT - (n - 1)*step;
  if (on) { for (let c = 0; c < n; c++) { const i = first + c*step, d = (iT - i)*path.ds, w = vel*Math.sin(d*.021 - now*.011)*Math.exp(-d/170)*clamp((d - 30)/70), x = get(i, path.x), v = get(i, path.y), e = unit(get(i + 2, path.x) - x + 1e-5, get(i + 2, path.y) - v); pts[c*4] = x - e[1]*w; pts[c*4+1] = -(v + e[0]*w - top); pts[c*4+2] = get(i, path.z); pts[c*4+3] = lane.r; } y.points(pts, n); }
  // the ball is used up on the ring round her logo
  const bx = get(iT, path.x), by = get(iT, path.y), left = clamp((path.len - sNow)/path.ring), done = path.len - sNow < 1.5, R0 = Math.max(lane.r*1.02, lane.rb*lerp(1, .66, clamp(sNow/path.len))*Math.pow(left, .42)), gx = bx - get(sWas/path.ds, path.x), gy = by - get(sWas/path.ds, path.y), gd = Math.hypot(gx, gy); if (gd > .05 && gd < 500) spinP = turn(spinP, [gy, gx, 0], gd/R0); sWas = sNow;
  Object.assign(y.s, { blanket: false, vp: M.mul(M.ortho(W/2, H/2, -600, 600), new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, -W/2,H/2,0,1])), eye: [W/2, -H/2, 60000], sun: [.42,.56,.8], sunCol: [1.42,1.25,1.08], sky: [.3,.31,.36], ground: [.17,.14,.12], exp: .86, rim: .55, fuzz: 3, shadow: 1, focus: [W/2, -H/2, 0], reach: [W/2 + 130, H/2 + 170], wide: lane.r*3.6 + 16, pageShadow: .4*shade, blur: .0105,
    thread: on ? { n, ds: path.ds*step, s0: first*path.ds, per: 1/(6.2832*lane.r), twist: .33/lane.r, ply: .34, cap: done ? 1 : 0, col: THREAD, bias: 1.1, bump: .22, nap: 1.5, grow: .22, hair: .14 } : null,
    ball: on && !done ? { p: [bx, -(by - top), R0*.9 + lane.r*.5], spin: spinP, r: R0, col: THREAD, bias: 1.3, nap: 1.4, ply: .3, grow: .2, hair: .14 } : null });
  y.draw(0);
}
let alive = performance.now(), tick = 0, rested = 0; const wake = () => { alive = performance.now(); };
for (const n of ['scroll', 'pointermove', 'pointerdown', 'touchmove', 'keydown', 'resize', 'focusin', 'visibilitychange']) addEventListener(n, wake, { passive: true, capture: true });
const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 900 }) : setTimeout(f, 80);
let rt, shape = ''; const again = () => { wake(); forget(); clearTimeout(rt); rt = setTimeout(() => { forget(); glideWas = -1; dock = null; ctaY = 0; word = null; measure(); const now = [root.clientWidth, root.scrollHeight, bg.clientHeight].join(); if (now !== shape) { shape = now; path = null; lastKey = ''; idle(() => { if (y && y.ok && !path) route(); }); } }, 160); };
addEventListener('resize', again); new ResizeObserver(again).observe($('main')); document.fonts?.ready.then(again);

/* ---------- scroll-tied pieces ---------- */
const big = $('.big'); big.innerHTML = big.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
const bw = [...big.children], exp = $('.expand'), frame = $('.frame'), strip = $('.run'), rail = $('.rail'), cards = $$('.card'), tiles = $$('.t');
if (RM) exp.classList.add('still');
const vis = el => { const r = at0(el); return r.bottom > -80 && r.top < innerHeight + 80 ? r : null; };
function pieces() {
  if (RM) return;
  let r = vis(big);
  if (r) { const p = span(innerHeight*.82 - r.top, 0, r.height + innerHeight*.3)*(bw.length + 3); bw.forEach((w, i) => { const o = lerp(.16, 1, clamp(p - i, 0, 1)).toFixed(2); if (w.o !== o) w.style.opacity = w.o = o; }); }
  r = vis(exp);
  if (r) { const p = clamp(-r.top/(r.height - innerHeight)), e = ease(span(p + clamp(1 - r.top/innerHeight, 0, 1)*.12 - .12, -.1, .5)), st = frame.style, w = innerWidth, h = innerHeight, tall = w < h;
    st.setProperty('--x', (1 - e)*(tall ? .14 : .33)*w + 'px'); st.setProperty('--y', (1 - e)*(tall ? .2 : .16)*h + 'px'); st.setProperty('--r', (1 - e)*40 + 'px'); st.setProperty('--s', lerp(1.22, 1, e)); st.setProperty('--ty', (1 - e)*(tall ? .06 : .13)*h + 'px'); st.setProperty('--d', span(p, .4, .62)); exp.classList.toggle('full', p > .5); }
  r = vis(strip);
  if (r) { const p = clamp(1 - (r.top + r.height*.5)/innerHeight); strip.style.setProperty('--x', (-p*Math.max(0, stripW() - innerWidth)).toFixed(1) + 'px'); }
  const sl = vis(rail) ? rail.scrollLeft : railWas; if (sl !== railWas) { railWas = sl; cards.forEach(c => { const l = c.offsetLeft - sl, b = { left: l, right: l + c.offsetWidth, width: c.offsetWidth }; if (b.right > 0 && b.left < innerWidth) c.style.setProperty('--px', (clamp((b.left + b.width/2)/innerWidth - .5, -1, 1)*-22).toFixed(1) + 'px'); }); }
  tiles.forEach(t => { const b = vis(t); if (b && t.firstElementChild.tagName === 'IMG') t.style.setProperty('--py', ((b.top + b.height/2)/innerHeight - .5)*-26 + 'px'); });
}
const themed = $$('[data-nav]');
function navTheme(scene) {
  const v = navH()/2; let d = scene === film ? dark : false;
  for (const el of themed) { const r = at0(el); if (r.top <= v && r.bottom > v) d = el.dataset.nav === 'dark'; }
  nav.classList.toggle('dark', d); const fb = at0(film).bottom; nav.classList.toggle('on', k ? fb < innerHeight - 4 : scrollY > innerHeight*.3); nav.classList.toggle('at-top', k ? fb > v && sp < .062 : scrollY < innerHeight*.12);
}

/* ---------- loop. Full resolution first; only a machine that really can't keep up gets a little less ---------- */
const own = devicePixelRatio || 1, most = Math.min(Math.max(own, phone ? 1 : 1.25), 2), least = Math.min(most, Math.max(1, own*.85));
let prev = performance.now(), dpr = most, slow = 0, fast = 0, warm = 0, yWas = scrollY;
function tune(ms) {
  if (++warm < 40 || ms > 160) return;
  slow = ms > 21 ? slow + 1 : Math.max(0, slow - .6); fast = ms < 17.6 ? fast + 1 : 0;
  if (slow > 14 && dpr > least) { dpr = Math.max(least, dpr*.9); slow = 0; } else if (fast > 420 && dpr < most) { dpr = Math.min(most, dpr*1.08); fast = 0; }
}
const SC = [[film, sceneFilm], [design, sceneDesign]];
let on = false, asked = 0, syWas = -1, shapeWas = null, railWas = -1, stripWW = null; const stripW = () => { const o = spots; if (!stripWW || stripWW[0] !== o) stripWW = [o, strip.scrollWidth]; return stripWW[1]; };
/* nothing starts until the driver has both scenes ready. Then one unseen rehearsal, so no shader and no route is met for the first time mid-scroll */
function boot(now) {
  if (!k.ready()) return false;
  sceneFilm(now, 0); for (let i = 0; i < 8; i++) pts.set([0, 0, -30 - i*.1, .01], i*4);
  k.points(pts, 8); k.s.threads = []; k.s.thread = { n: 8, ds: .1, per: 1, twist: 1, ply: .3, cap: 0, col: THREAD, bias: 0, hair: .1 }; k.size(innerWidth, canvas.clientHeight || innerHeight, dpr, most); k.draw(now/1000);
  return true;
}
/* the page's own thread: made while nothing moves, drawn once unseen, so it is ready before anyone gets there */
let warmed = 0, idleNow = 0;
function warmUp(now) {
  if (warmed > 1 || (!landed && sp < .06) || now - (landed || now) < 300 && sp < .06) return; if (!warmed) { warmed = 1; make(); return; } if (!y) { warmed = 2; return; } try { if (!y.ready()) return; } catch (e) { y = false; warmed = 2; return; } warmed = 2;
  { route(); sNow = sWas = path.len*.4; tc.style.display = ''; paint(now, Math.round(path.y[Math.floor(path.n*.4)] - innerHeight*.6), bg.clientHeight + 140, 1); tc.style.display = 'none'; sNow = sWas = -1; lastKey = ''; }
}
function frameLoop(now) {
  SY = scrollY; const ms = now - prev, dt = Math.min(.05, ms/1000); prev = now;
  mx = lerp(mx, tx, 1 - Math.exp(-dt*4)); my = lerp(my, ty, 1 - Math.exp(-dt*4)); vScroll = lerp(vScroll, scrollY - yWas, .3); yWas = scrollY;
  /* the blanket comes to rest a few seconds after the last touch or scroll. Then nothing is drawn, and the phone stays cool */
  const busy = wt < 1 || born < 1 || kn < 1 || press.d || (tapeOn > 0 && tapeOn < 1), live = busy ? 1 : 1 - ease(span(now - alive, 2800, 4400)); tick += ms*live; rested = live > 0 ? 0 : rested + 1; const still = rested > 2;
  let scene = null;
  if (k && !on) { t0 = now; try { on = boot(now); } catch (e) { off(e); } }
  if (k && !document.hidden) {
    const hit = SC.find(([el]) => { const r = at0(el); return r.bottom > 0 && r.top < innerHeight; });
    canvas.classList.toggle('show', !!hit);
    if (hit && !(still && on)) { scene = hit[0]; hit[1](now, dt); if (on) { const cap = k.s.close ? Math.max(1, Math.min(dpr, 1.3)) : dpr; k.size(innerWidth, canvas.clientHeight || innerHeight, cap, most); k.draw(tick/1000); tune(ms); } } else if (hit) scene = hit[0];
    if (on && warmed < 2) idleNow ? 0 : (idleNow = 1, idle(() => { idleNow = 0; try { warmUp(performance.now()); } catch (e) { console.warn(e.message); warmed = 2; } })); if (on) pageThread(now, dt);
  }
  if (SY !== syWas || shapeWas !== spots) { syWas = SY; shapeWas = spots; progress(); } pieces(); navTheme(scene); requestAnimationFrame(frameLoop);
}
if (k) canvas.classList.add('show');
requestAnimationFrame(frameLoop);

/* ---------- reveals ---------- */
const shy = $$('.t, .up'), show = el => { el.classList.add(el.classList.contains('t') ? 'seen' : 'in'); io.unobserve(el); };
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) for (const el of shy) if (el === e.target || el.compareDocumentPosition(e.target) & 4) show(el); }), { threshold: .16 });
tiles.forEach((t, i) => { t.style.setProperty('--w', (i % 3)*.09 + 's'); io.observe(t); }); $$('.up').forEach(e => io.observe(e));
if (!RM && matchMedia('(hover:hover)').matches) tiles.forEach(t => {
  t.addEventListener('pointermove', e => { const r = t.getBoundingClientRect(); t.style.setProperty('--ry', ((e.clientX - r.left)/r.width - .5)*9 + 'deg'); t.style.setProperty('--rx', -((e.clientY - r.top)/r.height - .5)*9 + 'deg'); });
  t.addEventListener('pointerleave', () => { t.style.setProperty('--ry', '0deg'); t.style.setProperty('--rx', '0deg'); });
});

/* ---------- gallery ---------- */
const dots = $('.dots'), play = $('.play'); let cur = 0, auto = !RM, inView = false, clock = 0, held = false;
dots.innerHTML = cards.map(c => `<button type="button" aria-label="${c.querySelector('h3').textContent}"><i></i></button>`).join('');
const db = [...dots.children];
const go = i => { cur = (i + cards.length) % cards.length; clock = 0; rail.scrollTo({ left: cards[cur].offsetLeft - cards[0].offsetLeft, behavior: RM ? 'auto' : 'smooth' }); mark(); };
const nth = $('.nth'), mark = () => { db.forEach((b, i) => b.setAttribute('aria-current', i === cur)); nth.textContent = (cur + 1) + ' of ' + cards.length; };
db.forEach((b, i) => b.addEventListener('click', () => go(i)));
const setAuto = o => { auto = o; play.classList.toggle('off', !o); play.setAttribute('aria-label', o ? 'Pause' : 'Play'); if (!o) db.forEach(b => b.style.setProperty('--t', 1)); };
play.addEventListener('click', () => setAuto(!auto));
rail.addEventListener('pointerdown', () => setAuto(false)); rail.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) setAuto(false); }, { passive: true }); rail.addEventListener('keydown', () => setAuto(false));
let settle; rail.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => { const l = rail.scrollLeft, end = l + rail.clientWidth >= rail.scrollWidth - 4; const n = cards.reduce((b, c, i) => Math.abs(c.offsetLeft - cards[0].offsetLeft - l) < Math.abs(cards[b].offsetLeft - cards[0].offsetLeft - l) ? i : b, 0); if (!auto || Math.abs(n - cur) > 0) { if (!(end && cur > n)) { cur = n; mark(); } } }, 120); }, { passive: true });
new IntersectionObserver(e => inView = e[0].isIntersecting, { threshold: .4 }).observe(rail);
rail.addEventListener('focusin', () => held = true); rail.addEventListener('focusout', () => held = false);
mark(); setAuto(auto);
// fetch the whole row one at a time before it comes into view, so auto-play never lands on a blank card
let fetched = false; async function fetchRail() { if (fetched) return; fetched = true; for (const c of cards) { const i = c.querySelector('img'); i.loading = 'eager'; try { await i.decode(); } catch (e) {} } }
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { fetchRail(); o.disconnect(); } }, { rootMargin: '120% 0px' }).observe(rail);
setInterval(() => { if (!auto || !inView || held || document.hidden) return; clock += 50; db[cur].style.setProperty('--t', Math.min(1, clock/4200)); if (clock >= 4200) { const n = cur; go(cur + 1); db[n].style.setProperty('--t', 0); db[cur].style.setProperty('--t', 0); } }, 50);

/* ---------- a blanket's own page ---------- */
const one = $('#one'), ph = one.querySelector('.ph'), phi = ph.querySelector('img'), card = id => cards.find(c => c.dataset.id === id); let showing = null;
const fill = c => { const d = c.dataset, i = c.querySelector('img'); showing = c; phi.src = i.src; phi.alt = i.alt; $('#on').textContent = c.querySelector('h3').textContent; one.querySelector('.say1').textContent = c.querySelector('p').textContent; one.querySelector('.bl').innerHTML = d.balls.split(',').map(n => '<i style="' + ballAt2(names.indexOf(n)) + ';--c:rgb(' + C[n] + ')"></i>').join(''); const pr = one.querySelector('.pr'); pr.hidden = !d.style; pr.innerHTML = SIZES.slice(0, d.baby ? 1 : 3).map(z => '<li>' + z[0].replace(/ /g, '\u00a0') + '<small>' + z[4] + '</small><b>$' + z[1] + '</b></li>').join(''); one.querySelector('.pat').hidden = d.style === 'Solid'; $('#omake').textContent = d.style ? 'Make this one' : 'Design yours'; };
const openCard = (c, from) => { if (!c || one.open) return; fill(c); const a = (from || c).getBoundingClientRect(); hold(); one.showModal(); one.scrollTop = 0; root.style.overflow = 'hidden'; try { if (history.state?.card !== c.dataset.id) history.pushState({ card: c.dataset.id }, '', '#blanket-' + c.dataset.id); } catch (e) {} if (RM) return; const b = ph.getBoundingClientRect(), o = { duration: 460, easing: 'cubic-bezier(.22,.8,.2,1)' }; ph.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width/b.width + ',' + a.height/b.height + ')', borderRadius: '28px' }, { transform: 'none' }], o); one.animate([{ backgroundColor: 'rgba(248,245,240,0)' }, { backgroundColor: 'rgb(248,245,240)' }], o); [...one.querySelector('.tx').children].forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { ...o, duration: 520, delay: 90 + i*45, fill: 'backwards' })); };
/* the page stays where it was while something is open over it. Safari would otherwise jump when you go back */
let kept = null; const hold = () => { if (kept !== null) return; kept = scrollY; try { history.scrollRestoration = 'manual'; } catch (e) {} };
const free = (back = true) => { if (kept === null || document.querySelector('dialog[open]')) return; const y = kept; kept = null; const go = () => { if (back && Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' }); }; go(); requestAnimationFrame(() => { go(); requestAnimationFrame(go); }); setTimeout(() => { go(); if (kept === null) try { history.scrollRestoration = 'auto'; } catch (e) {} }, 90); };
const shut = (back = true) => { if (one.open) one.close(); root.style.overflow = ''; free(back); }, closeCard = () => { if (history.state?.card) history.back(); else shut(); };
addEventListener('popstate', () => { const c = history.state?.card; if (c) openCard(card(c)); else if (one.open) shut(); }); one.addEventListener('cancel', e => { e.preventDefault(); closeCard(); }); one.addEventListener('close', () => root.style.overflow = ''); one.querySelector('.x').addEventListener('click', closeCard);
const pickIt = c => { const d = c.dataset; if (d.style) choose(d.style, d.c1, d.c2, d.baby ? 0 : 1); try { history.replaceState(null, '', '#design'); } catch (e) {} shut(false); design.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); };
$('#omake').addEventListener('click', () => pickIt(showing));
for (const c of cards) c.querySelector('.open').addEventListener('click', () => openCard(c));
{ const m = location.hash.match(/^#blanket-(\w+)$/); if (m && card(m[1])) { history.replaceState(null, '', location.pathname + location.search); openCard(card(m[1])); } }
/* ---------- the ladder ---------- */
const lad = $('#ladder'), rungs = [...lad.querySelectorAll('.pic button')].reverse(); let rung = -1, hovered = -1;
const face = i => { if (i === rung) return; rung = i; rungs.forEach((b, j) => b.classList.toggle('on', j === i)); const c = card(rungs[i].dataset.card); $('#lname').textContent = c.querySelector('h3').textContent; $('#lline').textContent = 'From $' + SIZES[0][1]; };
rungs.forEach((b, i) => { b.addEventListener('click', () => { face(i); openCard(card(b.dataset.card), b); }); b.addEventListener('focus', () => { hovered = i; face(i); }); b.addEventListener('blur', () => hovered = -1); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovered = i; face(i); } }); b.addEventListener('pointerleave', () => hovered = -1); });
$('#lsee').addEventListener('click', () => openCard(card(rungs[rung].dataset.card), rungs[rung])); $('#lmake').addEventListener('click', () => pickIt(card(rungs[rung].dataset.card)));
face(0);
/* ---------- knitted progress ---------- */
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { design.classList.add('near'); for (const id of ['c1', 'c2']) $('#' + id).see(); o.disconnect(); } }, { rootMargin: '250% 0px' }).observe(design);
const rows = $('#rows'), knit = rows.querySelector('i'), pic = lad.querySelector('.pic'); let pWas = -1, shown = false;
function progress() {
  const max = deep() - innerHeight, p = max > 0 ? clamp(SY/max) : 0; if (Math.abs(p - pWas) > .0004) { pWas = p; const flat = innerWidth <= 900; knit.style.transform = flat ? 'translate3d(' + ((p - 1)*100).toFixed(2) + '%,0,0)' : 'translate3d(0,' + ((p - 1)*100).toFixed(2) + '%,0)'; } const show = SY > innerHeight*.4; if (show !== shown) rows.classList.toggle('on', shown = show);
  if (hovered < 0) { if (vis(lad)) { const b = at0(pic); face(Math.min(3, Math.floor(span(-b.top, -innerHeight*.45, b.height*.3)*4))); } }
}
rows.addEventListener('pointerdown', e => { rows.setPointerCapture(e.pointerId); const to = v => scrollTo({ top: v.clientY/innerHeight*(root.scrollHeight - innerHeight), behavior: 'instant' }), mv = v => to(v); to(e); rows.addEventListener('pointermove', mv); rows.addEventListener('pointerup', () => rows.removeEventListener('pointermove', mv), { once: true }); });
/* everything that can wait, once the opening has settled */
{ const go = () => idle(() => { const v = (document.currentScript || $('script[src*="main.js"]')).src.split('?')[1] || '', l = document.createElement('link'), s = document.createElement('script'); l.rel = 'stylesheet'; l.href = 'more.css?' + v; l.onload = () => { s.src = 'more.js?' + v; document.body.append(s); }; document.head.append(l); }); let n = 0; const wait = () => !k || landed || sp > .06 || ++n > 30 ? setTimeout(go, k ? 500 : 60) : setTimeout(wait, 200); if (document.readyState === 'complete') wait(); else addEventListener('load', wait); }
window.Cass = { hold, free, TRUE, $, $$, clamp, lerp, ease, span, RM, phone, pick, words, SIZES, STYLES, C, BLACK, names, kin, slug, KIN, pattern, R, which, ballAt2, choose, wake, toast, snap, sheetUp, tab, card, root, design, get k() { return k; }, get showing() { return showing; } };
/* what has focus is never left under the header, or off the side of the pictures */
document.addEventListener('focusin', e => { const t = e.target.closest?.('label') || e.target; if (nav.contains(t) || one.contains(t) || !t.matches?.(':focus-visible, :has(:focus-visible)')) return; const b = t.getBoundingClientRect(), n = nav.offsetHeight + 14; if (b.top < n && b.height < innerHeight*.7) scrollBy({ top: b.top - n, behavior: 'instant' }); const w = t.closest('.run'); if (w) { w.style.setProperty('--x', -Math.max(0, Math.min(w.scrollWidth - innerWidth, t.offsetLeft - 24)) + 'px'); } });
})();
