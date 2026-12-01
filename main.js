(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a)*t;
const ease = t => t*t*t*(t*(t*6 - 15) + 10);
const mixv = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const span = (p, a, b) => clamp((p - a)/(b - a));

/* ---------- menu ---------- */
const nav = $('#nav'), menu = $('#menu');
const setMenu = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; };
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
$('#links').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
matchMedia('(min-width:901px)').addEventListener('change', () => setMenu(false));

/* ---------- colours and patterns ---------- */
const C = { Cream:[238,223,206], Oat:[199,175,145], Truffle:[158,134,120], Blush:[214,166,156], Red:[150,24,30], Sage:[156,164,150], Forest:[44,72,56], Teal:[16,86,97], Navy:[38,52,82], Lilac:[176,156,202], Grey:[112,112,116], Charcoal:[52,51,54] };
const BLACK = [24,23,23], THREAD = [.305,.0091,.013];
const pattern = (n, kind, main, acc) => Array.from({ length: n }, (_, i) => {
  const e = Math.min(i, n - 1 - i), k = e/n;
  if (kind === 'Pop of Colour') return e === 5 || e === 6 ? acc : e === 4 ? acc.map((v, j) => Math.round(lerp(v, main[j], .55))) : main;
  if (kind === 'Cabin Sock') return k > .28 ? main : e >= 4 && e <= 5 ? acc : C.Cream;
  if (kind === 'Team stripes') { const b = (i + 2) % 19; return b < 8 ? main : b === 10 || b === 11 || b === 15 || b === 16 ? acc : C.Cream; }
  return main;
});

/* ---------- 3D ---------- */
const canvas = $('#knit'), phone = Math.min(innerWidth, innerHeight) < 600, M = window.YarnMath;
let k = null;
const off = e => { k = null; root.classList.remove('gl'); $$('.film .beat, .biglogo').forEach(b => b.removeAttribute('style')); $('#yarn').style.display = 'none'; if (e) console.warn('3D off:', e.message); };
try { if (!RM && window.Yarn && root.classList.contains('gl')) k = new Yarn(canvas, phone ? { cols: 16, rows: 30, seg: 18, ring: 8, shadow: 1024, fine: false, threadSeg: 260, ballSeg: 36, ballRing: 7 } : { threadSeg: 420 }); else off(); } catch (e) { off(e); }
const R = k ? k.rows : 38, flat = c => Array(R).fill(c);
if (k) canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); off(); });

const SHOW = [
  ['Cabin Sock', pattern(R, 'Cabin Sock', C.Grey, C.Red), [228,224,220]],
  ['Cream', flat(C.Cream), [233,224,211]],
  ['Sage', flat(C.Sage), [214,221,209]],
  ['Truffle', flat(C.Truffle), [229,217,208]],
  ['Team stripes', pattern(R, 'Team stripes', C.Teal, BLACK), [206,222,222]]
];
const LINEN = [239,232,222], NIGHT = [20,16,13];
/* camera film: p is scroll through the first section. c is how close we are */
const KF = [
  { p: 0,    eye:[0,1.6,3.95],   tgt:[0,1.06,-.2], fov:40, rot:[-1.18,0,.24],  wave:.2,  sun:[.5,.72,.5],  i:1.5,  exp:.8,  shift:[.05,0], floor:.5,  roll:0,   fit:.55, c:0 },
  { p: .06,  eye:[0,1.55,3.8],   tgt:[0,.96,-.2],  fov:40, rot:[-1.14,0,.18],  wave:.2,  sun:[.5,.72,.5],  i:1.5,  exp:.8,  shift:[.03,0], floor:.5,  roll:0,   fit:.55, c:0 },
  { p: .2,   eye:[.14,.24,1.36], tgt:[-.06,1.5,0], fov:34, rot:[0,0,0],        wave:.1,  sun:[-.5,.55,.7], i:1.36, exp:.66, shift:[0,0],   floor:0,   roll:0,   fit:.5, c:1 },
  { p: .405, eye:[-.2,.32,1.3],  tgt:[-.24,1.53,0],fov:34, rot:[-.04,.05,.03], wave:.1,  sun:[-.42,.6,.68],i:1.36, exp:.66, shift:[0,0],   floor:0,   roll:0,   fit:.5, c:1 },
  { p: .53,  eye:[0,0,7.5],      tgt:[0,0,0],      fov:38, rot:[-.22,-.5,.06], wave:.24, sun:[.62,.62,.5], i:1.5,  exp:.8,  shift:[.42,0], floor:0,   roll:0,   fit:.72, c:0 },
  { p: .82,  eye:[0,0,7.2],      tgt:[0,0,0],      fov:38, rot:[-.16,.34,-.05],wave:.24, sun:[.5,.66,.56], i:1.5,  exp:.8,  shift:[.4,0],  floor:0,   roll:0,   fit:.72, c:0 },
  { p: .885, eye:[.2,2.5,6],     tgt:[0,.95,0],    fov:38, rot:[-1.3,0,.3],    wave:.05, sun:[.4,.8,.45],  i:1.45, exp:.8,  shift:[0,0],   floor:.55, roll:0,   fit:.8,  c:0 },
  { p: 1,    eye:[.2,2,5.1],     tgt:[0,.68,0],    fov:38, rot:[-1.36,0,.46],  wave:0,   sun:[.4,.8,.45],  i:1.45, exp:.8,  shift:[0,0],   floor:.55, roll:.86, fit:1.15,c:0 }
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
const ropeA = new Rope(60), swing = { a: 0, b: 0, w: 0 }, pts = new Float32Array(1024*4);
let spinA = ID, spinB = ID, headWas = 0, lenWas = 0;
const HAND = .982, laneR = () => phone ? 34 : clamp(innerWidth*.036, 36, 62), laneX = (w, h) => w < h ? (w < 760 ? .965 : .9) : .905;

const bg = $('#bg'), beats = $$('.film .beat'), cname = $('#cname'), big1 = $('.biglogo'), brand = $('.brand');
const setBg = c => { bg.style.backgroundColor = `rgb(${c.map(Math.round)})`; };
const beat = (el, o, y, blur = 0) => { el.style.visibility = o > .004 ? 'visible' : 'hidden'; el.style.opacity = o; el.style.transform = `translate3d(0,${y}px,0)`; el.style.filter = blur > .2 ? `blur(${blur}px)` : 'none'; };
const inout = (p, a, b, c, d) => [span(p, a, b), span(p, c, d)];

const film = $('.film'), design = $('.design');
let sp = -1, born = 0, t0 = performance.now(), mx = 0, my = 0, tx = 0, ty = 0, lastName = '', dark = false, vScroll = 0;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX/innerWidth - .5; ty = e.clientY/innerHeight - .5; } }, { passive: true });

const cta = $('.b0 .cta'); let ctaY = 0; const ctaEnd = () => ctaY || (ctaY = cta.offsetTop + cta.offsetHeight);
/* her logo opens big in the middle, then glides up into the header */
let dock = null;
const measure = () => { if (!k) return; const w = big1.offsetWidth, h = big1.offsetHeight, b = brand.getBoundingClientRect(); dock = h && b.height ? { x: b.left - (root.clientWidth - w)/2, y: b.top - big1.offsetTop, s: b.height/h } : null; };
const glide = q => { if (!dock) measure(); const t = ease(span(q, .012, .062)); if (dock) big1.style.transform = `translate(${dock.x*t}px,${dock.y*t}px) scale(${lerp(1, dock.s, t)})`; big1.style.visibility = q >= .062 ? 'hidden' : 'visible'; };

function sceneFilm(now, dt) {
  const r = film.getBoundingClientRect(), p = clamp(-r.top/(r.height - innerHeight));
  sp = sp < 0 ? p : lerp(sp, p, 1 - Math.exp(-dt*(p > .999 ? 22 : 9))); if (Math.abs(sp - p) < .00004) sp = p;
  const q = sp, f = at(q), s = k.s, W = innerWidth, H = canvas.clientHeight || innerHeight, tall = W < H, c = f.c;
  born = Math.max(born, clamp((now - t0 - 350)/3100)); if (q > .06) born = Math.min(1, born + dt*1.8);
  // most of it knits itself on arrival. The red row is laid stitch by stitch as you scroll. The rest follows
  const P0 = (R - 5)/R, P1 = (R - 4)/R;
  s.prog = q < .41 ? P0*(1 - Math.pow(1 - born, 2.1)) + (P1 - P0)*span(q, .165, .405) : lerp(P1, 1, ease(span(q, .41, .5)));
  const cp = span(q, .52, .84)*(SHOW.length - 1), n = Math.min(SHOW.length - 2, Math.floor(cp)), fr = cp - n, m = ease(span(fr, .28, .82));
  k.pair(SHOW[n][1], SHOW[n + 1][1]);
  Object.assign(s, { wave: f.wave, sun: f.sun, exp: f.exp, roll: f.roll, floor: f.floor*span(born, .1, .6), floorZ: lerp(-.26, -.07, span(q, .84, .885)), scale: [1, 1], lift: .18*(1 - span(q, .08, .18)), mix: m, gust: fr > .12 && fr < .94 && q > .52 && q < .84 ? span(fr, .12, .94) : 0, pos: [0, 0, 0], blanket: true,
    sunCol: mixv([1.08*f.i, .96*f.i, .84*f.i], [1.15*f.i, .98*f.i, .83*f.i], c), sky: mixv([.3,.33,.4], [.5,.46,.44], c), ground: mixv([.17,.14,.12], [.3,.25,.22], c),
    close: c > .3 && !phone, fat: lerp(.287, .295, c), deep: 1, fuzz: c > .25 ? (phone ? 3 : 4) : 2, hair: lerp(.1, .26, c), grow: lerp(.034, .05, c), nap: lerp(.75, 1.3, c), bump: lerp(0, .3, c), rowsIn: c > .97 ? [Math.round(R*.62), R] : null });
  k.t = now/1000; s.rot = [f.rot[0] + my*.07*(1 - c*.8), f.rot[1] + mx*.16*(1 - c*.8), f.rot[2]];
  const tip = k.tip(Math.min(k.head(), P1*k.cols*R)), follow = ease(span(q, .09, .2))*(1 - ease(span(q, .405, .49))), ox = (tip.p[0]*.88 + (tall ? .13 : 0))*follow;
  Object.assign(s, { eye: [f.eye[0] + ox, f.eye[1], f.eye[2]], target: [f.tgt[0] + ox, f.tgt[1], f.tgt[2]], fov: fitFov(f.fov, f.fit), reach: lerp(3.1, 1.3, c), focus: [(f.tgt[0] + ox)*c, f.tgt[1]*c, 0] });
  const down = (1 - span(q, .06, .2))*(clamp(tall ? ctaEnd()/H - (H < 720 ? .61 : .65) : (ctaEnd() + 28)/H - .563, 0, .25)*2 + (tall ? .25 : 0));
  s.shift = !tall ? [f.shift[0], f.shift[1] - down] : q < .41 ? [0, -down] : [0, .34*f.shift[0]/.42];
  thread(q, dt, tip, W, H, tall, c);
  // backdrop and words
  const dim = ease(span(q, .1, .185))*(1 - ease(span(q, .405, .47))); let col = mixv(LINEN, NIGHT, dim);
  if (q > .5) { const w = span(q, .5, .56), here = mixv(SHOW[n][2], SHOW[n + 1][2], m); col = mixv(mixv(LINEN, here, w), [226,218,207], span(q, .82, .87)); }
  setBg(col); dark = dim > .5; if (q > .42) fetchRail();
  const name = SHOW[m > .5 ? n + 1 : n][0]; if (name !== lastName) cname.textContent = lastName = name;
  { const o = clamp(Math.abs(m - .5)*5); cname.style.opacity = o; cname.style.transform = `translateY(${(m > .5 ? 1 : -1)*(1 - o)*18}px)`; }
  let [a, b] = [1, span(q, .016, .082)]; beat(beats[0], 1 - b, -b*innerHeight*.2, b*9);
  [a, b] = inout(q, .19, .235, .365, .405); beat(beats[1], a*(1 - b), (1 - ease(a))*80 - b*80, (1 - a)*10 + b*9);
  [a, b] = inout(q, .505, .56, .79, .835); beat(beats[2], a*(1 - b), (1 - ease(a))*90 - b*80, (1 - a)*12 + b*10);
  [a, b] = inout(q, .92, .96, 1.1, 1.2); beat(beats[3], a, (1 - ease(a))*80, (1 - a)*12);
  glide(q);
}
/* the working thread: on the table while it knits, then hanging in front of you */
function thread(q, dt, tip, W, H, tall, c) {
  const s = k.s, yr = s.fat*k.unit*.94; s.thread = s.ball = null; s.front = false;
  if (q < .47) {
    swing.a = swing.b = swing.w = 0;
    const br = yr/k.thin, hero = tall ? [.34, .5] : [1.96 - clamp(1.8 - W/H, 0, .5)*.85, -.42], away = tall ? [tip.p[0] + .6, 1.92] : [tip.p[0] + 1.1, 2.15], g1 = ease(span(q, .05, .17)), g2 = ease(span(q, .41, .47)), bp = mixv(mixv(hero, [2.3, 1.2], Math.min(1, g1*2)), away, g1), ball = [bp[0] + g2*2.2, bp[1] + g2*2.6, lerp(s.floorZ, tall ? k.sheet(hero[0], hero[1])[2] + (.22 + s.fat)*k.unit : s.floorZ, 1 - g1) + br + (tall ? 2.2*(1 - ease(span(born, .5, .74))) : 0)], end = [ball[0] - br*.62, ball[1] + br*.25, ball[2] - br*.1];
    const top = s.prog*R*.78*k.unit - R*.39*k.unit, lie = (.22 + s.fat)*k.unit + yr*.8, grown = ease(span(born, .8, 1)), len = Math.hypot(tip.p[0] - end[0], tip.p[1] - end[1], tip.p[2] - end[2])*lerp(1.22, 1.07, c) + lerp(.28, .02, c), to = M.norm(M.sub(end, tip.p));
    if (!ropeA.live) ropeA.lay(tip.p, end, [.5, .2, .1]);
    // it leaves the stitch, then lies down on the table or the blanket
    ropeA.step(dt, tip.p, end, len/(ropeA.n - 1), [0, 0, -5.5], { damp: .955, iters: 16, from: M.norm([lerp(tip.d[0], to[0]*1.2, c), lerp(tip.d[1], to[1]*1.2, c), lerp(tip.d[2], to[2], c) + .45]), floor: (x, y) => Math.abs(x) < 1.35 && y < top && y > -1.96 ? k.sheet(x, y)[2] + lie : s.floorZ + yr });
    const m = k.model(), n = ropeA.n, w = yr*grown*(1 - ease(span(q, .425, .465)));
    if (w > .0005) { for (let i = 0; i < n; i++) { const P = M.apply(m, [ropeA.p[i*3], ropeA.p[i*3+1], ropeA.p[i*3+2]]); pts[i*4] = P[0]; pts[i*4+1] = P[1]; pts[i*4+2] = P[2]; pts[i*4+3] = w; } k.points(pts, n); s.thread = { n, ds: len/(n - 1), per: 1/(6.2832*yr), twist: .33/yr, ply: .3, cap: 0, col: THREAD, bias: .006, bump: .22, nap: 1.4, grow: lerp(.18, .26, c), hair: lerp(.14, .3, c), ref: [m[8], m[9], m[10]] }; }
    const head = s.prog*k.cols*R; spinA = turn(spinA, [.25, 1, .3], clamp((head - headWas)*.011, -.5, .5)); headWas = head;
    s.ball = { p: M.apply(m, ball), spin: spinA, r: br, col: THREAD, bias: .008, nap: 1.4, ply: .3, grow: lerp(.16, .24, c), hair: lerp(.14, .3, c) };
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
const pick = { style: 'Cabin Sock', c1: 'Grey', c2: 'Red', size: 1 };
const STYLES = ['Solid', 'Pop of Colour', 'Cabin Sock', 'Team stripes'];
const SIZES = [['30 x 50 in', 120, .8, .86], ['40 x 60 in', 140, 1, 1], ['50 x 70 in', 200, 1.18, 1.12]];
const radio = (box, name, list, on, make) => { box.innerHTML = list.map((v, i) => make(v, i, `<input type="radio" name="${name}" value="${i}"${i === on ? ' checked' : ''}>`)).join(''); };
const names = Object.keys(C);
radio($('#styles'), 'style', STYLES, 2, (v, i, inp) => `<label>${inp}${v}</label>`);
for (const id of ['c1', 'c2']) radio($('#' + id), id, names, names.indexOf(pick[id]), (v, i, inp) => `<label title="${v}">${inp.replace('>', ` aria-label="${v}">`)}</label>`);
for (const id of ['c1', 'c2']) [...$('#' + id).children].forEach((l, i) => l.style.setProperty('--c', `rgb(${C[names[i]]})`));
radio($('#sizes'), 'size', SIZES, 1, (v, i, inp) => `<label>${inp}${v[0]}<small>$${v[1]}</small></label>`);
let dScale = [1, 1], spin = 0, tilt = 0, vSpin = 0, drag = null, dMix = 1, rowsNow = null, rowsOld = null;
const words = () => `${pick.style === 'Solid' ? pick.c1 : `${pick.style} in ${pick.c1} and ${pick.c2}`}, ${SIZES[pick.size][0].replace(/ /g, ' ')}`;
function refresh(instant) {
  const striped = pick.style !== 'Solid';
  $('#f2').hidden = !striped; $('#o1').textContent = pick.c1; $('#o2').textContent = pick.c2; $('#price').textContent = '$' + SIZES[pick.size][1]; $('#line').textContent = words();
  const rows = pattern(R, pick.style, C[pick.c1], C[pick.c2]);
  if (instant === true || !rowsNow) { rowsNow = rowsOld = rows; dMix = 1; return; }
  if (String(rows) === String(rowsNow)) return; rowsOld = rowsNow; rowsNow = rows; dMix = 0;
}
$('#panel').addEventListener('change', e => { const i = +e.target.value; pick[e.target.name] = e.target.name === 'style' ? STYLES[i] : e.target.name === 'size' ? i : names[i]; refresh(); });
$('#panel').addEventListener('submit', e => e.preventDefault());
refresh(true);
let toastT; const toast = m => { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); };
$('#order').addEventListener('click', () => { const msg = `Hi Cass! I'd like a blanket: ${words()}.`; navigator.clipboard?.writeText(msg).then(() => toast('Copied. Paste it in your message.'), () => toast(words())); });
const view = $('#view');
view.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', e => { if (!drag) return; vSpin = (e.clientX - drag[0])*.007; spin += vSpin; tilt = clamp(tilt + (e.clientY - drag[1])*.004, -.5, .5); drag = [e.clientX, e.clientY]; });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => drag = null);
function sceneDesign(now, dt) {
  const s = k.s, r = design.getBoundingClientRect(), wide = innerWidth > 900, v = view.getBoundingClientRect();
  if (!drag) { spin += vSpin; vSpin *= Math.exp(-dt*3.2); spin = lerp(spin, clamp(spin, -.9, .9), 1 - Math.exp(-dt*3)); tilt *= Math.exp(-dt*1.2); }
  dMix = Math.min(1, dMix + dt/1.25); k.pair(rowsOld, rowsNow);
  const z = SIZES[pick.size]; dScale = mixv(dScale, [z[2], z[3]], 1 - Math.exp(-dt*6));
  const come = ease(clamp(1 - r.top/innerHeight));
  Object.assign(s, { eye: [0, .1, 7.3], target: [0, 0, 0], wave: .2, sun: [.55,.66,.55], exp: .8, roll: 0, floor: 0, scale: dScale, lift: .15, prog: 1, mix: ease(dMix), gust: dMix < 1 ? clamp(dMix) : 0, reach: 3.2, focus: null, rowsIn: null, close: false, fat: .287, deep: 1, fuzz: 2, hair: .1, grow: .034, nap: .75, bump: 0, thread: null, ball: null, front: false, blanket: true });
  s.fov = wide ? fitFov(43, .35) : 46 + 22*clamp(.62 - innerWidth/innerHeight, 0, .5);
  s.shift = [wide ? ((v.left + v.right)/innerWidth - 1) : 0, wide ? -.02 : 1 - (v.top + v.bottom + 28)/innerHeight];
  s.rot = [-.2 + tilt + my*.08, -.32 + spin + mx*.2 + (1 - come)*1.1, .05]; s.pos = [0, 0, 0];
  if (!wide) s.eye = [0, .1, innerWidth > innerHeight ? 8.6 : 12.3];
  s.sunCol = [1.6, 1.46, 1.26]; s.sky = [.3,.33,.4]; s.ground = [.17,.14,.12];
  setBg([234, 226, 215]); dark = false;
}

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
  const G = box('.gallery'), gt = box('.gallery .top'), gh = box('.gallery h2'), gc = box('.ctrl'), rl = box('.rail'), wd = box('.words'), bb = box('.big'), ex = box('.expand'), de = box('.design'), fr = box('.friends'), ft = box('.friends .top'), fh = box('.friends h2'), be = box('.bento'), ig = box('.insta'), it = box('.insta .top'), ih = box('.insta h2'), il = box('.insta .top .text'), st = box('.strip'), la = box('.last'), ba = box('.last .badge');
  const X = f => f*W, edge = small ? X(.03) : X(.042), x0 = X(laneX(W, vh)), between = (a, b, f) => b.l - a.r > 120 && b.t < a.b ? (a.r + b.l)/2 : X(f), gap = be.b + (it.t - be.b)*(W < 1100 ? .34 : .46), cw = small ? 22 : W < 1100 ? 28 : 42;
  // hangs down the end of the film, over the edge, past the heading and behind the blankets
  const d = pen(x0, G.t - vh*1.35).to(x0, G.t + 10, 0, 1, .33).to(x0 - X(.012), G.t + (gt.t - G.t)*.34, -.25, 1);
  if (small) d.to(X(.86), gt.cy, 0, 1).to(X(.8), rl.t + 60, -.5, 1); else d.to(X(.73), G.t + (gt.t - G.t)*.6, -1, .1).curl(cw, -1).to(between(gh, gc, .64), gt.cy, -.12, 1);
  d.to(X(small ? .2 : .42), rl.cy, -.3, 1).to(X(.3), rl.b + (G.b - rl.b)*.34, .7, 1).to(X(.55), rl.b + (G.b - rl.b)*.62, 1, -.05).curl(small ? 22 : 40, -1).to(X(.935), wd.t + 20, .1, 1);
  // the words: down the side, then under the last line
  d.to(X(small ? 1 : .965), bb.cy, -.05, 1).to(X(.78), bb.b + (wd.b - bb.b)*.5, -1, .1).curl(small ? 22 : 38, 1).to(X(.2), wd.b - (wd.b - bb.b)*.28, -1, .35).to(X(.09), ex.t + 30, 0, 1);
  // round behind the photo of Cass
  d.to(X(.14), ex.t + vh*.34, .9, 1).to(X(.5), ex.t + vh*.62, 1, .1).to(X(.9), ex.t + vh*.86, .2, 1).to(X(.5), ex.t + vh*1.3, -1, .2).to(X(.08), ex.t + vh*1.62, -.1, 1).to(X(.05), ex.b - vh*.3, 0, 1).to(edge, de.t + 30, 0, 1);
  // beside the blanket you design
  if (small) d.to(edge, de.t + de.h*.3, 0, 1).to(X(.97), de.t + de.h*.62, .2, 1).to(X(.965), fr.t + 30, 0, 1); else d.to(edge + 8, de.t + de.h*.4, .05, 1).to(edge - 4, de.b - 60, -.05, 1).to(edge, fr.t + 30, .1, 1);
  // friends: over the heading, down the far side, back beneath
  if (small) d.to(X(.6), ft.t - (ft.t - fr.t)*.4, -1, .2).to(X(.04), ft.t, 0, 1).to(X(.035), be.b - 20, 0, 1).to(X(.4), ig.t + (it.t - ig.t)*.34, 1, .1).to(X(.96), it.t - 8, 0, 1).to(X(.94), st.t - 10, -.4, 1);
  else d.to(X(.07), ft.t - (ft.t - fr.t)*.46, 1, .12).to(Math.max(X(.46), Math.min(fh.r + 16, X(.62))), ft.t - (ft.t - fr.t)*.5, 1, 0).curl(cw + 4, 1, 1.35).to(X(.965), ft.cy, .05, 1).to(X(.972), be.cy, 0, 1).to(X(.93), gap - (it.t - be.b)*.1, -1, .3).to(X(.76), gap, -1, 0).curl(cw, -1, 1.35).to(between(ih, il, .7), it.cy, -.12, 1);
  // behind the pictures, and round her logo
  d.to(X(small ? .4 : .5), st.cy, -.5, 1).to(X(.28), st.b + (la.t - st.b)*.5, -.7, 1).to(X(.1), la.t + (ba.t - la.t)*.45, -.4, 1);
  const rr = ba.w/2 + lane.r*2.4, rest = Math.min(W - lane.rb*.66 - 12, ba.cx + rr + Math.min(X(.17), 260)); d.to(ba.cx - rr, ba.cy, 0, 1, .5, .34).ring(ba.cx, ba.cy, rr, rr + lane.r*.5, Math.PI, -1).ring(ba.cx, ba.cy, rr + lane.r*.5, rr + lane.r*2.8, Math.PI, -.3).to(rest, ba.b - ba.h*(small ? .2 : .06), .9, small ? -.3 : .25, .4, .4);
  // even spacing
  const P = d.P, ds = phone ? 2.4 : 3, Q = [P[0]]; let acc = 0; for (let i = 1; i < P.length; i++) { const a = P[i-1], b = P[i], L = Math.hypot(b[0]-a[0], b[1]-a[1]); let e = ds - acc; while (e <= L) { Q.push([a[0] + (b[0]-a[0])*e/L, a[1] + (b[1]-a[1])*e/L]); e += ds; } acc = L - (e - ds); }
  const n = Q.length, rad = lane.r, o = { n, ds, len: (n-1)*ds, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n).fill(rad*.92), top: new Float32Array(n), low: new Float32Array(n), W };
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
const make = () => { if (y === null) try { y = new Yarn(tc, { page: true, threadSeg: phone ? 520 : 1000, shadow: phone ? 1024 : 1536, ballSeg: phone ? 36 : 52 }); tc.addEventListener('webglcontextlost', () => { y = false; tc.style.display = 'none'; }); } catch (e) { y = false; } return y; };
function pageThread(now, dt) {
  const vh = innerHeight, sc = scrollY, begin = film.offsetTop + film.offsetHeight - vh;
  if (sc < begin - vh || (sp < HAND && sc < begin + vh*.4)) { if (tc.style.display !== 'none') tc.style.display = 'none'; sNow = sWas = -1; return; }
  if (!make()) return; if (!y.ok) { try { if (!y.ready()) return; } catch (e) { y = false; return; } }
  if (!path || path.W !== root.clientWidth) route();
  if (tc.style.display === 'none') tc.style.display = '';
  // how far it has run: the ball keeps just below the middle of the screen, and is home by the end of the page
  const max = root.scrollHeight - vh, rho = lerp(1.14, .62, ease(span(sc - begin, 0, vh*.62))); let goal = Math.max(0, find(path.top, sc + vh*rho))*path.ds; goal = lerp(goal, path.len, ease(span(sc, max - vh*.42, max - 6)));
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
  const bx = get(iT, path.x), by = get(iT, path.y), R0 = lane.rb*lerp(1, .66, clamp(sNow/path.len)), gx = bx - get(sWas/path.ds, path.x), gy = by - get(sWas/path.ds, path.y), gd = Math.hypot(gx, gy); if (gd > .05 && gd < 500) spinP = turn(spinP, [gy, gx, 0], gd/R0); sWas = sNow;
  Object.assign(y.s, { blanket: false, vp: M.mul(M.ortho(W/2, H/2, -600, 600), new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, -W/2,H/2,0,1])), eye: [W/2, -H/2, 60000], sun: [.42,.56,.8], sunCol: [1.42,1.25,1.08], sky: [.3,.31,.36], ground: [.17,.14,.12], exp: .86, rim: .55, fuzz: 3, shadow: 1, focus: [W/2, -H/2, 0], reach: [W/2 + 130, H/2 + 170], wide: lane.r*3.6 + 16, pageShadow: .4*shade, blur: .0105,
    thread: on ? { n, ds: path.ds*step, s0: first*path.ds, per: 1/(6.2832*lane.r), twist: .33/lane.r, ply: .34, cap: 0, col: THREAD, bias: 1.1, bump: .22, nap: 1.5, grow: .22, hair: .14 } : null,
    ball: on ? { p: [bx, -(by - top), R0*.9 + lane.r*.5], spin: spinP, r: R0, col: THREAD, bias: 1.3, nap: 1.4, ply: .3, grow: .2, hair: .14 } : null });
  y.draw(0);
}
const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 900 }) : setTimeout(f, 80);
let rt, shape = ''; const again = () => { clearTimeout(rt); rt = setTimeout(() => { dock = null; ctaY = 0; measure(); const now = [root.clientWidth, root.scrollHeight, bg.clientHeight].join(); if (now !== shape) { shape = now; path = null; lastKey = ''; idle(() => { if (y && y.ok && !path) route(); }); } }, 160); };
addEventListener('resize', again); new ResizeObserver(again).observe($('main')); document.fonts?.ready.then(again);

/* ---------- scroll-tied pieces ---------- */
const big = $('.big'); big.innerHTML = big.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
const bw = [...big.children], exp = $('.expand'), frame = $('.frame'), strip = $('.run'), rail = $('.rail'), cards = $$('.card'), tiles = $$('.t');
if (RM) exp.classList.add('still');
const vis = el => { const r = el.getBoundingClientRect(); return r.bottom > -80 && r.top < innerHeight + 80 ? r : null; };
function pieces() {
  if (RM) return;
  let r = vis(big);
  if (r) { const p = span(innerHeight*.82 - r.top, 0, r.height + innerHeight*.3)*(bw.length + 3); bw.forEach((w, i) => w.style.setProperty('--o', lerp(.16, 1, clamp(p - i, 0, 1)))); }
  r = vis(exp);
  if (r) { const p = clamp(-r.top/(r.height - innerHeight)), e = ease(span(p + clamp(1 - r.top/innerHeight, 0, 1)*.12 - .12, -.1, .5)), st = frame.style, w = innerWidth, h = innerHeight, tall = w < h;
    st.setProperty('--x', (1 - e)*(tall ? .14 : .33)*w + 'px'); st.setProperty('--y', (1 - e)*(tall ? .2 : .16)*h + 'px'); st.setProperty('--r', (1 - e)*40 + 'px'); st.setProperty('--s', lerp(1.22, 1, e)); st.setProperty('--ty', (1 - e)*(tall ? .06 : .13)*h + 'px'); st.setProperty('--d', span(p, .4, .62)); exp.classList.toggle('full', p > .5); }
  r = vis(strip);
  if (r) { const p = clamp(1 - (r.top + r.height*.5)/innerHeight); strip.style.setProperty('--x', -p*Math.max(0, strip.scrollWidth - innerWidth) + 'px'); }
  if (vis(rail)) cards.forEach(c => { const b = c.getBoundingClientRect(); if (b.right > 0 && b.left < innerWidth) c.style.setProperty('--px', clamp((b.left + b.width/2)/innerWidth - .5, -1, 1)*-22 + 'px'); });
  tiles.forEach(t => { const b = vis(t); if (b && t.firstElementChild.tagName === 'IMG') t.style.setProperty('--py', ((b.top + b.height/2)/innerHeight - .5)*-26 + 'px'); });
}
const themed = $$('[data-nav]');
function navTheme(scene) {
  const v = nav.offsetHeight/2; let d = scene === film ? dark : false;
  for (const el of themed) { const r = el.getBoundingClientRect(); if (r.top <= v && r.bottom > v) d = el.dataset.nav === 'dark'; }
  nav.classList.toggle('dark', d); const fb = film.getBoundingClientRect().bottom; nav.classList.toggle('on', k ? fb < innerHeight - 4 : scrollY > innerHeight*.3); nav.classList.toggle('at-top', k ? fb > v && sp < .062 : scrollY < innerHeight*.12);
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
let on = false, asked = 0;
/* nothing starts until the driver has both scenes ready. Then one unseen rehearsal, so no shader and no route is met for the first time mid-scroll */
function boot(now) {
  make(); if (!k.ready()) return false;
  asked = asked || now; if (y && !y.ok) { let r = true; try { r = y.ready(); } catch (e) { y = false; } if (!r && now - asked < 1500) return false; }
  sceneFilm(now, 0); for (let i = 0; i < 8; i++) pts.set([0, 0, -30 - i*.1, .01], i*4);
  k.points(pts, 8); k.s.thread = { n: 8, ds: .1, per: 1, twist: 1, ply: .3, cap: 0, col: THREAD, bias: 0, hair: .1 }; k.size(innerWidth, canvas.clientHeight || innerHeight, dpr, most); k.draw(now/1000);
  if (y && y.ok) { route(); sNow = sWas = path.len*.4; tc.style.display = ''; paint(now, Math.round(path.y[Math.floor(path.n*.4)] - innerHeight*.6), bg.clientHeight + 140, 1); tc.style.display = 'none'; sNow = sWas = -1; lastKey = ''; }
  return true;
}
function frameLoop(now) {
  const ms = now - prev, dt = Math.min(.05, ms/1000); prev = now;
  mx = lerp(mx, tx, 1 - Math.exp(-dt*4)); my = lerp(my, ty, 1 - Math.exp(-dt*4)); vScroll = lerp(vScroll, scrollY - yWas, .3); yWas = scrollY;
  let scene = null;
  if (k && !on) { t0 = now; try { on = boot(now); } catch (e) { off(e); } }
  if (k && !document.hidden) {
    const hit = SC.find(([el]) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    canvas.classList.toggle('show', !!hit);
    if (hit) { scene = hit[0]; hit[1](now, dt); if (on) { const cap = k.s.close ? Math.max(1, Math.min(dpr, 1.3)) : dpr; k.size(innerWidth, canvas.clientHeight || innerHeight, cap, most); k.draw(now/1000); tune(ms); } }
    if (on) pageThread(now, dt);
  }
  pieces(); navTheme(scene); requestAnimationFrame(frameLoop);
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
const mark = () => db.forEach((b, i) => b.setAttribute('aria-current', i === cur));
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
})();
