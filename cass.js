/* Cass's own page. The password stays in this tab and is only ever sent to this site */
(() => {
const $ = s => document.querySelector(s); let pass = '', st = null, pic = null, t = 0;
const say = (m, bad) => { const e = $('#said'); e.textContent = m; e.className = bad ? 'err' : 'ok'; e.hidden = !m; clearTimeout(t); if (m) { e.scrollIntoView({ block: 'nearest' }); if (!bad) t = setTimeout(() => e.hidden = true, 5000); } };
const ask = async o => { let r, b = null; try { r = await fetch('/api/cass', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...o, pass }) }); b = await r.json(); } catch (e) {} if (!r || !r.ok || !b) throw new Error(r && r.status === 429 ? 'Too many tries. Wait a minute.' : b && b.error || 'That did not go through. Try again.'); st = b; paint(); return b; };
const busy = async (b, f, done) => { const w = b.textContent; b.disabled = true; b.textContent = 'Saving'; try { await f(); if (done) say(done); } catch (e) { say(e.message, true); } b.disabled = false; b.textContent = w; };
function paint() {
  yarns(); $('#line').value = st.line; $('#orders').checked = st.orders; $('#unclip').hidden = !st.clip; const l = $('#list'); l.hidden = !st.homes.length; l.textContent = '';
  for (const h of st.homes) { const r = document.createElement('div'); r.className = 'home'; const i = new Image(); i.src = '/api/photo/' + h.id; i.alt = ''; const p = document.createElement('p'); p.textContent = h.line + (h.name ? ' ' + h.name : ''); const b = document.createElement('button'); b.type = 'button'; b.className = 'light'; b.textContent = 'Take down'; b.setAttribute('aria-label', 'Take down: ' + h.line); let sure = false; b.addEventListener('click', () => { if (!sure) { sure = true; b.textContent = 'Sure?'; setTimeout(() => { sure = false; b.textContent = 'Take down'; }, 4000); return; } busy(b, () => ask({ do: 'unhome', id: h.id }), 'Taken down.'); }); r.append(i, p, b); l.append(r); }
}
/* one chip per colour. Tapped: sold out */
const slug = n => n.toLowerCase().replace(/[ -]/g, '_'); let later = 0;
function yarns() {
  const box = $('#yarn'), off = new Set(st.off || []);
  if (!box.children.length) { let f = -1, g; for (const r of window.YARN.list.split(';')) { const [n, k] = r.split(':'); if (+k[0] !== f) { f = +k[0]; const h = document.createElement('h3'); h.textContent = window.YARN.families[f]; g = document.createElement('div'); g.className = 'chips'; box.append(h, g); } const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.y = slug(n); b.textContent = n; b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); clearTimeout(later); later = setTimeout(async () => { const list = [...box.querySelectorAll('[aria-pressed=true]')].map(x => x.dataset.y); try { await ask({ do: 'off', off: list }); say(list.length ? 'Sold out: ' + list.length + '.' : 'Every colour is on.'); } catch (x) { say(x.message, true); if (st) yarns(); } }, 700); }); g.append(b); } }
  for (const b of box.querySelectorAll('.chip')) b.setAttribute('aria-pressed', off.has(b.dataset.y));
}
$('#door').addEventListener('submit', async e => { e.preventDefault(); pass = $('#pass').value; const b = e.target.querySelector('button'); b.disabled = true; try { await ask({ do: 'open' }); $('#door').hidden = true; $('#desk').hidden = false; $('#pass').value = ''; say(''); $('#line').focus({ preventScroll: true }); } catch (x) { say(x.message, true); } b.disabled = false; });
$('#out').addEventListener('click', () => { pass = ''; location.reload(); });
$('#f-line').addEventListener('submit', e => { e.preventDefault(); busy(e.target.querySelector('[type=submit]'), () => ask({ do: 'line', line: $('#line').value }), 'Saved.'); });
$('#noline').addEventListener('click', e => busy(e.target, () => ask({ do: 'line', line: '' }), 'Cleared.'));
$('#orders').addEventListener('change', async e => { const on = e.target.checked; e.target.disabled = true; try { await ask({ do: 'orders', on }); say(on ? 'The order form is on.' : 'The order form is off.'); } catch (x) { e.target.checked = !on; say(x.message, true); } e.target.disabled = false; });
/* the photo is redrawn here first, so its location and other hidden details never leave the phone */
const load = u => new Promise((a, b) => { const i = new Image(); i.onload = () => a(i); i.onerror = b; i.src = u; });
$('#photo').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; const u = URL.createObjectURL(f), c = $('#f-home canvas'); try { const i = await load(u); let w = i.naturalWidth, h = i.naturalHeight, sx = 0, sy = 0; if (w/h > .8) { const n = h*.8; sx = (w - n)/2; w = n; } else { const n = w/.8; sy = (h - n)*.4; h = n; } const k = Math.min(1, 1000/w); c.width = Math.round(w*k); c.height = Math.round(h*k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, sx, sy, w, h, 0, 0, c.width, c.height); pic = c; c.hidden = false; $('#f-home .pick span').hidden = true; } catch (x) { say("That photo didn't open. Try another.", true); } URL.revokeObjectURL(u); });
const b64 = b => new Promise((a, n) => { const r = new FileReader(); r.onload = () => a(String(r.result).split(',')[1]); r.onerror = n; r.readAsDataURL(b); });
const shrink = async c => { for (const q of [.84, .74, .62, .5]) { const b = await new Promise(a => c.toBlob(a, 'image/jpeg', q)); if (b && b.size < 380000 || q === .5) return b64(b); } };
$('#f-home').addEventListener('submit', e => { e.preventDefault(); if (!pic) return say('Choose a photo first.', true); if (!$('#hline').value.trim()) return say('Add one line from them.', true); if (!$('#hok').checked) return say('Tick that they said yes.', true); busy(e.target.querySelector('[type=submit]'), async () => { await ask({ do: 'home', ok: true, photo: await shrink(pic), w: pic.width, h: pic.height, line: $('#hline').value, name: $('#hname').value }); pic.hidden = true; pic = null; $('#f-home .pick span').hidden = false; e.target.reset(); }, 'Added.'); });
/* the clip is played once here and recorded again, small, silent and without its hidden details */
const TYPES = ['video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp8', 'video/webm'];
$('#clip').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return; const v = document.querySelector('.pick video'), pr = $('#prog'), u = URL.createObjectURL(f), type = window.MediaRecorder && TYPES.find(t => MediaRecorder.isTypeSupported(t)); e.target.disabled = true;
  try {
    if (!type) throw new Error('This browser cannot do it. Try your phone.');
    v.muted = true; v.src = u; await new Promise((a, n) => { v.onloadeddata = a; v.onerror = () => n(new Error("That clip didn't open. Try another.")); setTimeout(() => n(new Error("That clip didn't open. Try another.")), 20000); });
    const k = Math.min(1, 720/Math.min(v.videoWidth, v.videoHeight)), even = n => Math.round(n/2)*2, c = document.createElement('canvas'); c.width = even(v.videoWidth*k); c.height = even(v.videoHeight*k); const x = c.getContext('2d', { alpha: false }), len = Math.min(10, v.duration || 10);
    v.hidden = false; v.previousElementSibling.hidden = true; pr.hidden = false;
    const take = async () => {
      const got = []; pr.value = 0; v.pause(); if (v.currentTime > .01) { const back = new Promise(a => v.onseeked = a); v.currentTime = 0; await Promise.race([back, new Promise(a => setTimeout(a, 1500))]); } await v.play();
      const r = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 1900000 }), end = new Promise(a => r.onstop = a); r.ondataavailable = d => d.data.size && got.push(d.data); x.drawImage(v, 0, 0, c.width, c.height); r.start();
      await new Promise(a => { const t0 = performance.now(); (function go() { x.drawImage(v, 0, 0, c.width, c.height); pr.value = Math.min(1, v.currentTime/len); if (v.ended || v.currentTime >= len - .03 || performance.now() - t0 > len*1000 + 4000) a(); else requestAnimationFrame(go); })(); });
      await new Promise(a => setTimeout(a, 120)); r.stop(); v.pause(); await end; return new Blob(got, { type });
    };
    let b = await take(); for (let n = 0; n < 2 && b.size < 12000; n++) b = await take(); if (b.size < 12000) throw new Error('That did not work. Try again.'); if (b.size > 3900000) throw new Error('That came out too big. Try a shorter clip.'); pr.removeAttribute('value'); await ask({ do: 'clip', clip: await b64(b), w: c.width, h: c.height }); say('Your clip is up.');
  } catch (x) { say(x.message || 'That did not work. Try again.', true); }
  pr.hidden = true; e.target.disabled = false; e.target.value = ''; URL.revokeObjectURL(u);
});
$('#unclip').addEventListener('click', e => busy(e.target, () => ask({ do: 'unclip' }), 'Taken down.'));
})();
