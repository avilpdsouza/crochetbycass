/* loaded once the page is calm: the order form, the picture to share, the couch, the teams, and what Cass adds herself */
(() => {
const X = window.Cass; if (!X) return;
const { $, $$, clamp, lerp, RM, pick, words, SIZES, STYLES, C, names, pattern, choose, wake, toast, card, root } = X;
const el = (h, p) => { const t = document.createElement('template'); t.innerHTML = h.trim(); const e = document.importNode(t.content.firstElementChild, true); if (p) p.append(e); return e; };
const ICON = { x: '<path d="M4 4L16 16M16 4L4 16"/>', couch: '<path d="M3.5 9V6.5A2 2 0 0 1 5.500 4.500H14.500A2 2 0 0 1 16.500 6.500V9M2 10.500A1.500 1.500 0 0 1 5 10.500V12H15V10.500A1.500 1.500 0 0 1 18 10.500V15.500H2ZM4 15.500V17M16 15.500V17"/>', share: '<path d="M10 12V3M6.500 6L10 2.500L13.500 6M4 10V17H16V10"/>' };
const svg = n => '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>';
const CLOSE = '<button class="x" type="button" aria-label="Close">' + svg('x') + '</button>';
const HOME = (document.querySelector('link[rel=canonical]') || location).href.replace(/[?#].*$/, ''), SHORT = HOME.replace(/^https?:\/\//, '').replace(/\/$/, '');
const CODE = ['solid', 'pop', 'cabin', 'team'];
const link = () => HOME + '?b=' + [CODE[STYLES.indexOf(pick.style)], X.slug(pick.c1), X.slug(pick.c2), pick.size].join('-') + '#design';
const rowsFor = () => pattern(X.R, pick.style, C[pick.c1], C[pick.c2]);
/* what Cass needs on the hook: each yarn and how much of the blanket it is */
const yarns = () => { const rows = rowsFor(), n = new Map(); for (const r of rows) { const k = r === C.Vintage && pick.c1 !== 'Vintage' && pick.c2 !== 'Vintage' ? 'Vintage' : r === C[pick.c1] ? pick.c1 : r === C.Vintage ? 'Vintage' : pick.c2; n.set(k, (n.get(k) || 0) + 1); } return [...n].sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(v/rows.length*100) + '%' + (X.kin(k).l ? ' (limited)' : '')).join(', '); };
const main = () => { const [w, z] = [words(), SIZES[pick.size]]; return { name: w.slice(0, w.lastIndexOf(',')), size: z[0], price: '$' + z[1] }; };

/* ---------- sheets that open over the page, and close with the back button ---------- */
let pressed = null; addEventListener('click', e => { pressed = e.target.closest && e.target.closest('button,a,label') || pressed; }, true);
const openSheet = (d, name) => { if (d.open) return; X.hold(); d.from = document.activeElement === document.body ? pressed : document.activeElement; d.showModal(); d.scrollTop = 0; root.style.overflow = 'hidden'; try { history.pushState({ ...(history.state || {}), sheet: name }, ''); } catch (e) {} if (!RM) d.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.22,.8,.2,1)' }); };
try { if (history.state && history.state.sheet) history.replaceState({ ...history.state, sheet: undefined }, ''); } catch (e) {}
const sheets = {}; const addSheet = (name, html) => { const d = sheets[name] = el('<dialog class="more" id="' + name + '" aria-labelledby="' + name + '-h">' + CLOSE + html + '</dialog>', document.body); d.querySelector('.x').addEventListener('click', () => closeSheet(d)); d.addEventListener('cancel', e => { e.preventDefault(); closeSheet(d); }); d.addEventListener('close', () => { if (!$('#one').open && !$$('dialog.more').some(q => q.open)) root.style.overflow = ''; X.free(); wake(); setTimeout(() => { const f = d.from; d.from = null; if (f && f.isConnected && f !== document.body && !d.open) f.focus({ preventScroll: true }); }, 40); }); return d; };
const closeSheet = d => { if (history.state && history.state.sheet) history.back(); else if (d.open) d.close(); };
addEventListener('popstate', () => { const want = history.state && history.state.sheet; for (const n in sheets) if (n !== want && sheets[n].open) sheets[n].close(); });

/* ---------- what Cass adds herself ---------- */
let live = { line: '', orders: false, homes: [], clip: null, off: [] };
const tag = p => { const t = el('<p class="woven" hidden></p>'); p(t); return t; }, tags = [];
const askText = () => { for (const a of $$('[data-ask]')) a.textContent = live.orders ? a.dataset.ask : a.dataset.msg; };
function paintLive() {
  for (const t of tags) { t.textContent = live.line; t.hidden = !live.line; } $('.last').classList.toggle('tagged', !!live.line); askText(); if (live.homes.length) homes(); if (live.clip) hands(); soldOut();
}
/* colours Cass has run out of leave the wall */
function soldOut() { const off = new Set(live.off); for (const l of $$('.wall label')) l.hidden = off.has(X.slug(l.title)); for (const t of $$('.team label')) t.hidden = TEAMS[+t.querySelector('input').value].slice(1).some(n => off.has(X.slug(n))); const ok = n => !off.has(X.slug(n)), next = n => ok(n) ? n : (X.KIN.find(y => ok(y.n) && y.f === X.kin(n).f) || X.KIN.find(y => ok(y.n))).n; if (off.size && off.size < names.length && !(ok(pick.c1) && ok(pick.c2))) choose('', next(pick.c1), next(pick.c2)); }
async function fetchLive() { if (location.protocol === 'file:') return; try { const r = await fetch('/api/site'); if (!r.ok) return; const d = await r.json(), s = v => typeof v === 'string' ? v : ''; live = { line: s(d.line).slice(0, 48), orders: d.orders === true, homes: (Array.isArray(d.homes) ? d.homes : []).filter(h => /^[0-9a-f]{16}$/.test(h.id)).slice(0, 12), clip: d.clip && /^[0-9a-f]{16}$/.test(d.clip.id) ? d.clip : null, off: Array.isArray(d.off) ? d.off : [] }; paintLive(); } catch (e) {} }

/* ---------- the order form. It goes to Cass by e-mail, and nobody needs Instagram ---------- */
const FRIENDS = $$('.bento figcaption').map(f => f.textContent);
let ask = null, about = '';
function makeAsk() {
  ask = addSheet('ask', '<form class="in" method="post" action="/order.html" novalidate><h2 id="ask-h" tabindex="-1" autofocus>Order from Cass.</h2><p class="woven" hidden></p>' +
    '<fieldset class="what"><legend>What would you like?</legend><div>' + ['A blanket', 'A friend', 'Something custom'].map((v, i) => '<label><input type="radio" name="what" value="' + v + '"' + (i ? '' : ' checked') + '>' + v + '</label>').join('') + '</div></fieldset>' +
    '<div class="mine" data-k="A blanket"><canvas width="4" height="4" aria-hidden="true"></canvas><p><b></b><span></span></p><button type="button" class="text ch">Change</button></div>' +
    '<label class="f" data-k="A friend" hidden>Which one? Cass will say what\'s ready.<select name="friend">' + FRIENDS.concat('Whatever\'s ready').map(f => '<option>' + f + '</option>').join('') + '</select></label>' +
    '<div class="two"><label class="f">Your name<input name="name" autocomplete="name" required maxlength="80"></label><label class="f">Your e-mail<input name="email" type="email" autocomplete="email" inputmode="email" required maxlength="120"></label></div>' +
    '<div class="two"><label class="f">Phone, if you like texts<input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="30"></label><label class="f">Need it by a date?<input name="needed" type="date"></label></div>' +
    '<label class="f">Anything else?<textarea name="note" rows="3" maxlength="1200"></textarea></label>' +
    '<p class="hp" aria-hidden="true"><label>Leave this empty<input name="company" tabindex="-1" autocomplete="off"></label></p>' +
    '<p class="err" role="alert" hidden></p><div class="cta"><button class="pill" type="submit">Send to Cass</button><a class="text" href="https://ig.me/m/crochet_bycass" target="_blank" rel="noopener">Or message on Instagram</a></div><p class="fine">Cass e-mails you back, and nothing is paid here. Blankets are paid in full before they\'re made. All sales are final, and sizes are approximate.</p></form>' +
    '<div class="sent" tabindex="-1" hidden><svg viewBox="0 0 220 120" width="220" height="120" fill="none" stroke="#A41017" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M110 62C70 8 18 16 24 48C29 76 78 72 110 62C142 72 191 76 196 48C202 16 150 8 110 62C98 82 84 96 62 110M110 62C122 82 136 96 158 110"/></svg><h2>Sent.</h2><p>Cass has it, and e-mails you back.</p><div class="cta"><button class="pill" type="button">Done</button></div></div>');
  const f = ask.querySelector('form'), err = f.querySelector('.err'), k = () => { const w = f.what.value; for (const e of f.querySelectorAll('[data-k]')) e.hidden = e.dataset.k !== w; };
  tags.push(f.querySelector('.woven')); f.addEventListener('change', k); f.querySelector('.ch').addEventListener('click', () => { closeSheet(ask); setTimeout(() => X.design.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }), 180); });
  ask.querySelector('.sent button').addEventListener('click', () => closeSheet(ask)); f.needed.min = new Date(Date.now() + 864e5).toLocaleDateString('en-CA');
  const say = (m, t) => { err.textContent = m; err.hidden = !m; if (t) t.focus(); }, bad = (n, m) => { f[n].setAttribute('aria-invalid', 'true'); say(m, f[n]); return true; };
  f.addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); say(''); });
  f.addEventListener('submit', async e => {
    e.preventDefault(); const b = f.querySelector('[type=submit]'); if (b.disabled) return;
    if (!f.name.value.trim()) return bad('name', 'Your name, please.'); if (!f.email.value.trim() || !f.email.checkValidity()) return bad('email', 'An e-mail Cass can answer.');
    const m = main(), w = f.what.value, o = new URLSearchParams({ 'form-name': 'order', what: w, blanket: w === 'A blanket' ? (about || m.name + ', ' + m.size + ', ' + m.price) : '', friend: w === 'A friend' ? f.friend.value : '', name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), needed: f.needed.value, note: f.note.value.trim(), yarn: w === 'A blanket' && !about ? yarns() : '', design: w === 'A blanket' && !about ? link() : '', company: f.company.value, subject: 'New order: ' + (w === 'A blanket' ? about || m.name + ', ' + m.size : w === 'A friend' ? f.friend.value : 'something custom') });
    b.disabled = true; b.textContent = 'Sending'; let sent = false; try { const r = await fetch('/order.html', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: o.toString() }); sent = r.ok; } catch (x) {}
    b.disabled = false; b.textContent = 'Send to Cass'; if (!sent) { say("That didn't send. Try again, or message Cass on Instagram."); err.scrollIntoView({ block: 'nearest' }); return; }
    f.hidden = true; const s = ask.querySelector('.sent'); s.hidden = false; ask.scrollTop = 0; s.focus(); for (const n of ['needed', 'note', 'phone']) f[n].value = '';
  });
}
function openAsk(what, title) {
  if (!ask) { makeAsk(); paintLive(); } const f = ask.querySelector('form'), m = main(); f.hidden = false; ask.querySelector('.sent').hidden = true; about = title || ''; for (const r of f.what) r.checked = r.value === (what || 'A blanket'); f.dispatchEvent(new Event('change'));
  f.querySelector('.mine b').textContent = about || m.name; f.querySelector('.mine span').textContent = about ? 'Cass helps you pick the size.' : m.size + ', ' + m.price; const c = f.querySelector('.mine canvas');
  const i = about && X.showing ? X.showing.querySelector('img') : null; c.width = c.height = 240; const x = c.getContext('2d'); try { if (i) { const s = Math.max(240/i.naturalWidth, 240/i.naturalHeight); x.drawImage(i, 120 - i.naturalWidth*s/2, 120 - i.naturalHeight*s/2, i.naturalWidth*s, i.naturalHeight*s); } else if (X.k) { x.fillStyle = '#E5DDD2'; x.fillRect(0, 0, 240, 240); const p = X.snap(rowsFor(), { rot: [-.12, -.34, .03], eye: [0, 0, 6.7], scale: SIZES[pick.size].slice(2) }, 520, 520); x.drawImage(p, 0, 0, 240, 240); } else c.hidden = true; } catch (e) {}
  openSheet(ask, 'ask');
}
/* every "Message Cass" becomes the form, but only while Cass has it switched on */
for (const [q, on, w] of [['#order', 'Order', () => openAsk('A blanket')], ['.last .pill', 'Order from Cass', () => openAsk('A blanket')], ['#one .cta .text', 'Order this one', () => openAsk('A blanket', $('#on').textContent)]]) { const a = $(q); if (!a) continue; a.dataset.msg = a.textContent; a.dataset.ask = on; a.addEventListener('click', e => { if (!live.orders) return; e.preventDefault(); e.stopImmediatePropagation(); w(); }, true); }

/* ---------- a picture: her logo, the blanket, the words, the link ---------- */
const load = src => new Promise((a, b) => { const i = new Image(); i.onload = () => a(i); i.onerror = b; i.src = src; });
const jpeg = c => new Promise(a => c.toBlob(a, 'image/jpeg', .9));
let pic = null, picUrl = '', picBlob = null, picLogo = null, picText = '';
const shadowed = (x, i, cx, cy, w, h, rot = 0, k = 1) => { x.save(); x.translate(cx, cy); x.rotate(rot); x.shadowColor = 'rgba(40,24,12,' + .4*k + ')'; x.shadowBlur = w*.05; x.shadowOffsetX = w*.02; x.shadowOffsetY = w*.035; x.drawImage(i, -w/2, -h/2, w, h); x.restore(); };
async function drawPicture() {
  picLogo = picLogo || await load('assets/next/logo-l.webp'); await Promise.all(['500 60px Baskervville', '600 30px Quicksand'].map(f => document.fonts.load(f))).catch(() => {});
  const W = 1080, H = 1350, c = el('<canvas width="1080" height="1350"></canvas>'), x = c.getContext('2d'), m = main(), t = C[pick.c1], z = SIZES[pick.size], g = x.createRadialGradient(W/2, 560, 80, W/2, 600, 900), mix = k => 'rgb(' + [239, 232, 222].map((v, i) => Math.round(lerp(v, t[i], k))) + ')';
  g.addColorStop(0, mix(.07)); g.addColorStop(1, mix(.26)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.drawImage(picLogo, W/2 - 197, 44, 394, 394*447/1189);
  const s = X.snap(rowsFor(), { eye: [0, .02, 6.55], rot: [-.46, -.42, .2], wave: .2, scale: z.slice(2) }, 1000, 1000), w = 950; shadowed(x, s, W/2 - 8, 590, w, w*s.height/s.width, 0, .8);
  x.textAlign = 'center'; x.fillStyle = '#272724'; let n = 74; do { x.font = '500 ' + n + 'px Baskervville,Georgia,serif'; n -= 2; } while (x.measureText(m.name).width > W - 130 && n > 30); x.fillText(m.name, W/2, 1164); x.font = '600 38px Quicksand,sans-serif'; x.fillText(m.size + ', ' + m.price, W/2, 1224);
  x.fillStyle = '#A41017'; x.font = '600 33px Quicksand,sans-serif'; x.fillText(SHORT, W/2, 1296); return c;
}
function makePic() {
  pic = addSheet('pic', '<div class="in"><h2 id="pic-h" tabindex="-1" autofocus>Share it.</h2><img alt=""><div class="cta"><button class="pill go" type="button">Share</button><a class="pill light sv">Save picture</a><button class="text cp" type="button">Copy the link</button></div><p class="fine">Or press and hold the picture to save it.</p></div>');
  pic.querySelector('.cp').addEventListener('click', async e => { const b = e.currentTarget, l = link(); try { await navigator.clipboard.writeText(l); b.textContent = 'Copied'; } catch (x) { b.textContent = l.replace(/^https:\/\//, ''); } setTimeout(() => b.textContent = 'Copy the link', 2600); });
  pic.querySelector('.go').addEventListener('click', async () => { const f = new File([picBlob], 'crochet-by-cass.jpg', { type: 'image/jpeg' }); try { if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text: picText }); else await navigator.share({ text: picText }); } catch (e) {} });
}
async function showPicture(c, text, alt) { if (!pic) makePic(); picBlob = await jpeg(c); picText = text; if (picUrl) URL.revokeObjectURL(picUrl); picUrl = URL.createObjectURL(picBlob); const i = pic.querySelector('img'); i.src = picUrl; i.alt = alt; i.width = c.width; i.height = c.height; const s = pic.querySelector('.sv'); s.href = picUrl; s.download = 'crochet-by-cass.jpg'; pic.querySelector('.go').hidden = !navigator.share; openSheet(pic, 'pic'); }
async function share() { const m = main(); try { await showPicture(await drawPicture(), 'My blanket from Cass: ' + m.name + ', ' + m.size + ', ' + m.price + '. ' + link(), 'Your blanket: ' + words()); } catch (e) { toast('That didn\'t work. Try again.'); } }

/* ---------- on your couch: your photo stays on your phone, the blanket is drawn on top ---------- */
const POSE = { seat: ['On the seat', { bend: [.62, 2.95, 1.85, 2.95], pos: [0, .84, -.55], wave: .07 }, .34], back: ['Over the back', { bend: [.8, 2.95, 9, 9], pos: [0, 1.36, 0], wave: .1 }, .2], bed: ['On the bed', { bend: [2.5, 1.4, 9, 9], pos: [0, -.1, .4], wave: .09 }, .5] };
let room = null, shot = null, B = { pose: 'seat', x: .5, y: .58, w: .8, r: 0, yaw: -.3, lean: .34 }, light = { k: 1, tint: [1, 1, 1] }, due = 0;
function makeRoom() {
  room = addSheet('room', '<h2 id="room-h" class="vh" tabindex="-1" autofocus>On your couch</h2><div class="stage"><canvas class="ph" hidden></canvas><canvas class="bl" tabindex="0" role="img" aria-label="Your blanket. Arrow keys move it."></canvas><div class="first"><p>See it at home.</p><label class="pill">Take or choose a photo<input type="file" accept="image/*"></label><span>Your photo stays on this device.</span></div></div>' +
    '<div class="bar"><div class="poses" role="group" aria-label="How it lies">' + Object.keys(POSE).map(p => '<button type="button" data-p="' + p + '">' + POSE[p][0] + '</button>').join('') + '</div><div class="sl"><label>Size<input type="range" name="w" min="30" max="170" value="80"></label><label>Turn<input type="range" name="yaw" min="-80" max="80" value="-30"></label><label>Lean<input type="range" name="lean" min="-10" max="110" value="34"></label></div><div class="cta"><label class="text">Another photo<input type="file" accept="image/*"></label><button class="pill" type="button">Share</button></div></div>');
  const q = s => room.querySelector(s), st = q('.stage'), bl = q('.bl');
  for (const i of room.querySelectorAll('[type=file]')) i.addEventListener('change', () => { const f = i.files[0]; i.value = ''; if (f) takePhoto(f); });
  for (const b of room.querySelectorAll('[data-p]')) b.addEventListener('click', () => { B.pose = b.dataset.p; B.lean = POSE[B.pose][2]; q('[name=lean]').value = B.lean*100; drape(); });
  q('.sl').addEventListener('input', e => { const v = +e.target.value/100; B[e.target.name] = v; e.target.name === 'w' ? place() : soon(); });
  /* one finger moves it, two fingers size and turn it, a tap puts it there */
  const P = new Map(); let was = null, moved = 0;
  const two = () => { const [a, b] = [...P.values()]; return { x: (a[0] + b[0])/2, y: (a[1] + b[1])/2, d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  st.addEventListener('pointerdown', e => { if (e.target.closest('.first') || !shot) return; st.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); was = P.size > 1 ? two() : { x: e.clientX, y: e.clientY }; if (P.size === 1) moved = 0; });
  st.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); const n = P.size > 1 ? two() : { x: e.clientX, y: e.clientY }, f = frame(); if (P.size > 2) return; moved += Math.abs(n.x - was.x) + Math.abs(n.y - was.y); B.x = clamp(B.x + (n.x - was.x)/f.w, -.2, 1.2); B.y = clamp(B.y + (n.y - was.y)/f.h, -.2, 1.2); if (n.d && was.d) { B.w = clamp(B.w*n.d/was.d, .2, 2.4); let d = n.a - was.a; if (d > 3.2) d -= 6.283; if (d < -3.2) d += 6.283; if (Math.abs(d) < 1) B.r += d; q('[name=w]').value = B.w*100; } was = n; place(); });
  for (const n of ['pointerup', 'pointercancel']) st.addEventListener(n, e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (P.size === 1) { const [a] = P.values(); was = { x: a[0], y: a[1] }; moved = 99; } else if (!P.size && n === 'pointerup' && moved < 8) { const f = frame(); B.x = clamp((e.clientX - f.l)/f.w); B.y = clamp((e.clientY - f.t)/f.h); place(); } });
  st.addEventListener('wheel', e => { if (!shot) return; e.preventDefault(); B.w = clamp(B.w*Math.exp(-e.deltaY*.0012), .2, 2.4); q('[name=w]').value = B.w*100; place(); }, { passive: false });
  bl.addEventListener('keydown', e => { const k = { ArrowLeft: [-.012, 0], ArrowRight: [.012, 0], ArrowUp: [0, -.012], ArrowDown: [0, .012] }[e.key]; if (!k) return; e.preventDefault(); B.x = clamp(B.x + k[0], -.2, 1.2); B.y = clamp(B.y + k[1], -.2, 1.2); place(); });
  q('.bar .pill').addEventListener('click', async () => { const c = roomPicture(), m = main(); try { await showPicture(c, m.name + ' from Crochet by Cass, at home. ' + link(), 'Your blanket on your photo'); } catch (e) { toast('That didn\'t work. Try again.'); } });
  new ResizeObserver(() => { if (room.open) place(); }).observe(st);
}
/* where the photo sits inside the stage */
function frame() { const s = room.querySelector('.stage').getBoundingClientRect(), a = shot ? shot.width/shot.height : s.width/s.height, w = Math.min(s.width, s.height*a), h = w/a; return { l: s.left + (s.width - w)/2, t: s.top + (s.height - h)/2, ox: (s.width - w)/2, oy: (s.height - h)/2, w, h }; }
const soon = () => { if (!due) due = requestAnimationFrame(() => { due = 0; drape(); }); };
const PAD = .07;
function drape() {
  if (!room || !X.k) return; const [, o] = POSE[B.pose], z = SIZES[pick.size], bl = room.querySelector('.bl'), s = X.snap(rowsFor(), { ...o, rot: [B.lean, B.yaw, 0], eye: [0, 0, 7.4], fov: 32, scale: [z[2]/1.02, 1], exp: .8*light.k, sunCol: X.TRUE.sunCol.map((v, i) => v*light.tint[i]), sky: X.TRUE.sky.map((v, i) => v*light.tint[i]) }, 1100, 1100), p = Math.round(s.width*PAD);
  bl.width = s.width + p*2; bl.height = s.height + p*2; const x = bl.getContext('2d'); x.shadowColor = 'rgba(16,9,4,.5)'; x.shadowBlur = p*.62; x.shadowOffsetX = p*.2; x.shadowOffsetY = p*.36; x.drawImage(s, p, p);
  for (const b of room.querySelectorAll('[data-p]')) b.setAttribute('aria-pressed', b.dataset.p === B.pose); place();
}
function place() { const f = frame(), by = shot ? B.y : .4, bl = room.querySelector('.bl'), w = Math.min(f.w, f.h)*1.2*(shot ? B.w : f.w > f.h ? .6 : .8)*(1 + PAD*2); bl.style.width = w + 'px'; bl.style.transform = 'translate(' + (f.ox + B.x*f.w - w/2).toFixed(1) + 'px,' + (f.oy + by*f.h - w*bl.height/bl.width/2).toFixed(1) + 'px) rotate(' + B.r.toFixed(3) + 'rad)'; const ph = room.querySelector('.ph'); ph.style.width = f.w + 'px'; ph.style.height = f.h + 'px'; ph.style.left = f.ox + 'px'; ph.style.top = f.oy + 'px'; }
async function takePhoto(file) {
  const u = URL.createObjectURL(file); try { const i = await load(u), k = Math.min(1, 1800/Math.max(i.naturalWidth, i.naturalHeight)); shot = room.querySelector('.ph'); shot.width = Math.max(1, Math.round(i.naturalWidth*k)); shot.height = Math.max(1, Math.round(i.naturalHeight*k)); const x = shot.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, shot.width, shot.height);
    const t = el('<canvas width="16" height="16"></canvas>'), y = t.getContext('2d', { willReadFrequently: true }); y.drawImage(shot, 0, 0, 16, 16); const d = y.getImageData(0, 0, 16, 16).data, a = [0, 0, 0]; for (let j = 4*64; j < d.length; j += 4) for (let n = 0; n < 3; n++) a[n] += d[j + n]; const N = 192*255, r = a.map(v => Math.max(.02, v/N)), L = .3*r[0] + .59*r[1] + .11*r[2], M = Math.max(...r); light = { k: clamp(L/.52, .5, 1.12), tint: r.map(v => lerp(1, v/M, .55)) };
    shot.hidden = false; room.classList.add('has'); B.x = .5; B.y = .58; B.r = 0; drape(); room.querySelector('.bl').focus({ preventScroll: true });
  } catch (e) { shot = null; toast("That photo didn't open. Try another."); room.querySelector('.first span').textContent = "That photo didn't open. Try another."; } finally { URL.revokeObjectURL(u); }
}
function roomPicture() {
  const c = document.createElement('canvas'); c.width = shot.width; c.height = shot.height; const x = c.getContext('2d'), bl = room.querySelector('.bl'), w = Math.min(c.width, c.height)*1.2*B.w*(1 + PAD*2), h = w*bl.height/bl.width; x.drawImage(shot, 0, 0); x.save(); x.translate(B.x*c.width, B.y*c.height); x.rotate(B.r); x.drawImage(bl, -w/2, -h/2, w, h); x.restore();
  const u = Math.min(c.width, c.height)/1080; x.font = '600 ' + 30*u + 'px Quicksand,sans-serif'; const t = SHORT, tw = x.measureText(t).width; x.fillStyle = 'rgba(248,245,240,.92)'; x.beginPath(); const bx = c.width - tw - 76*u, by = c.height - 86*u; if (x.roundRect) x.roundRect(bx, by, tw + 48*u, 58*u, 29*u); else x.rect(bx, by, tw + 48*u, 58*u); x.fill(); x.fillStyle = '#272724'; x.fillText(t, bx + 24*u, by + 39*u); return c;
}
function openRoom() { if (!room) makeRoom(); openSheet(room, 'room'); drape(); }

/* ---------- the two buttons under the blanket ---------- */
if (X.k) {
  const acts = el('<div class="acts"><button type="button" class="ac" id="bcouch">' + svg('couch') + '<span>On your </span><b>couch</b></button><button type="button" class="ac" id="bshare">' + svg('share') + 'Share</button></div>', $('#view')); tags.push(tag(t => acts.before(t)));
  $('#bcouch').addEventListener('click', openRoom); $('#bshare').addEventListener('click', share); $('#view').classList.add('acted');
}
tags.push(tag(t => $('.last h2').after(t)));

/* ---------- teams, by their colours ---------- */
const TEAMS = [['Toronto hockey', 'Navy', 'Navy'], ['Detroit hockey', 'Rich Burgundy', 'Rich Burgundy'], ['Montreal hockey', 'Rich Burgundy', 'Navy'], ['Ottawa hockey', 'Black', 'Rich Burgundy'], ['Buffalo hockey', 'Navy', 'Gold'], ['Sarnia hockey', 'Black', 'Gold'], ['Chatham hockey', 'Rich Burgundy', 'Black'], ['London hockey', 'Malachite', 'Gold'], ['Windsor hockey', 'Navy', 'Rich Burgundy'], ['Toronto baseball', 'Dazzle Blue', 'Rich Burgundy'], ['Toronto basketball', 'Rich Burgundy', 'Grey'], ['San Jose hockey', 'Blue Spruce', 'Black']];
{
  const rgb = n => 'rgb(' + C[n] + ')', fs = el('<fieldset class="team" data-for="team" hidden><legend>Team colours</legend><div tabindex="-1">' + TEAMS.map((t, i) => '<label style="--a:' + rgb(t[1]) + ';--b:' + rgb(t[2]) + '"><input type="radio" name="team" value="' + i + '"><i></i>' + t[0] + '</label>').join('') + '</div></fieldset>'), panel = $('#panel'), tb = el('<button type="button" data-tab="team" aria-pressed="false" hidden>Team</button>');
  $('.panel .seg').after(fs); $('.tabs [data-tab=style]').after(tb); tb.addEventListener('click', () => { wake(); X.tab('team'); });
  fs.addEventListener('change', e => { e.stopPropagation(); const t = TEAMS[+e.target.value]; choose('Team stripes', t[1], t[2]); e.target.closest('label').scrollIntoView({ block: 'nearest', inline: 'center', behavior: RM ? 'auto' : 'smooth' }); });
  const show = () => { const on = pick.style === 'Team stripes'; fs.hidden = tb.hidden = !on; panel.classList.toggle('teamed', on); if (!on && panel.dataset.tab === 'team') X.tab('style'); const i = TEAMS.findIndex(t => t[1] === pick.c1 && t[2] === pick.c2); for (const r of fs.querySelectorAll('input')) r.checked = +r.value === i; };
  panel.addEventListener('design', show); show();
}

/* ---------- every colour at once, big enough to judge ---------- */
let hues = null;
function makeHues() {
  hues = addSheet('hues', '<div class="in"><h2 id="hues-h" tabindex="-1" autofocus></h2>' + window.YARN.families.map((f, i) => '<section><h3>' + f + '</h3><div class="grid">' + X.KIN.map((y, n) => y.f !== i ? '' : '<button type="button" class="tl' + (y.l ? ' lim' : '') + '" data-n="' + n + '" aria-pressed="false"><i class="tile" style="' + X.ballAt2(n) + ';--c:rgb(' + C[y.n] + ')"></i>' + y.n + '</button>').join('') + '</div></section>').join('') + '<p class="fine">Red dot: while it lasts. Screen colours are a guide.</p></div>');
  hues.addEventListener('click', e => { const b = e.target.closest('.tl'); if (!b) return; const n = names[+b.dataset.n], id = hues.dataset.id; wake(); id === 'c2' ? choose('', null, n) : choose('', n, null); closeSheet(hues); });
}
function openHues(id) { if (!hues) makeHues(); hues.dataset.id = id; hues.querySelector('h2').textContent = id === 'c2' ? 'Pick your stripes.' : 'Pick your colour.'; const off = new Set(live.off); for (const b of hues.querySelectorAll('.tl')) { const n = names[+b.dataset.n]; b.hidden = off.has(X.slug(n)); b.setAttribute('aria-pressed', n === pick[id]); } for (const q of hues.querySelectorAll('section')) q.hidden = ![...q.querySelectorAll('.tl')].some(b => !b.hidden); openSheet(hues, 'hues'); const b = hues.querySelector('[aria-pressed=true]'); if (b) { const r = b.getBoundingClientRect(); hues.scrollTop += r.top + r.height/2 - innerHeight/2; } }
for (const b of $$('.famrow .all')) { b.hidden = false; b.addEventListener('click', () => openHues(b.closest('fieldset').dataset.for)); }

/* ---------- happy homes: photos on a washing line, the red thread runs through the pegs ---------- */
function homes() {
  if ($('.homes')) return; const s = el('<section class="sheet homes" id="homes" data-nav="light" aria-labelledby="homes-h"><div class="top"><h2 id="homes-h">Happy homes.</h2></div><div class="line"><div class="hang" tabindex="0" role="group" aria-label="Photos from customers"></div></div></section>'), w = s.querySelector('.hang');
  for (const h of live.homes) { const f = el('<figure><i class="peg"></i><img loading="lazy" decoding="async"><figcaption><p></p><b></b></figcaption></figure>', w), i = f.querySelector('img'), n = v => typeof v === 'string' ? v : ''; i.width = +h.w || 800; i.height = +h.h || 800; i.src = '/api/photo/' + h.id; i.alt = n(h.name) ? 'Blanket at home, ' + n(h.name) : 'Blanket at home'; f.querySelector('p').textContent = n(h.line); f.querySelector('b').textContent = n(h.name); }
  let grab = null; w.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.button) { grab = [e.clientX, w.scrollLeft]; w.setPointerCapture(e.pointerId); w.style.scrollSnapType = 'none'; } }); w.addEventListener('pointermove', e => { if (grab) w.scrollLeft = grab[1] - e.clientX + grab[0]; }); for (const n of ['pointerup', 'pointercancel']) w.addEventListener(n, () => { if (grab) { grab = null; w.style.scrollSnapType = ''; } });
  $('#friends').after(s);
}

/* ---------- Cass's hands at work ---------- */
async function hands() {
  if ($('.hands')) return; const f = el('<figure class="hands"><video muted loop playsinline preload="none" disablepictureinpicture aria-label="Cass at work"></video><button type="button" class="play" aria-label="Pause"><svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path class="pa" d="M6 4H8.500V16H6ZM11.500 4H14V16H11.500Z"/><path class="pl" d="M6.500 4L16 10L6.500 16Z"/></svg></button></figure>'), v = f.querySelector('video'), b = f.querySelector('button'); let url = '', stop = RM || (navigator.connection && navigator.connection.saveData), seen = false;
  f.style.aspectRatio = (+live.clip.w || 4) + '/' + (+live.clip.h || 5); v.muted = true; $('.words').append(f);
  const mark = () => { b.classList.toggle('off', v.paused); b.setAttribute('aria-label', v.paused ? 'Play' : 'Pause'); }, go = async () => { if (!url) { try { const r = await fetch('/api/clip/' + live.clip.id); if (!r.ok) throw 0; url = URL.createObjectURL(await r.blob()); v.src = url; } catch (e) { f.remove(); return; } } try { await v.play(); } catch (e) {} mark(); };
  for (const n of ['play', 'pause']) v.addEventListener(n, mark); v.addEventListener('error', () => f.remove()); mark(); b.addEventListener('click', () => { if (v.paused) { stop = false; go(); } else { stop = true; v.pause(); } });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && !stop) go(); else if (!seen && !v.paused) v.pause(); }, { rootMargin: '30% 0px' }).observe(f);
}

fetchLive();
})();
