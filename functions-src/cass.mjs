/* Cass's own page saves here. Nothing works until CASS_PASS is set in Netlify */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { purgeCache } from '@netlify/functions';
import { store, load, json, plain, ID } from './lib.mjs';

export const config = { path: '/api/cass', method: 'POST', rateLimit: { windowLimit: 24, windowSize: 60, aggregateBy: ['ip', 'domain'] } };

const HOMES = 12, PHOTO = 1.4e6, CLIP = 4e6;
const sha = v => createHash('sha256').update(String(v)).digest();
const bytes = (v, max) => { if (typeof v !== 'string' || v.length > max*1.4) return null; const b = Buffer.from(v, 'base64'); return b.length && b.length <= max ? b : null; };
const size = v => { const n = Math.round(Number(v)); return n >= 16 && n <= 4000 ? n : null; };
/* the purge call can fail. What she took down is off her list either way, and the copies expire */
const purge = (...tags) => purgeCache({ tags }).catch(() => {});

export default async (req) => {
  const pass = process.env.CASS_PASS || '';
  if (pass.length < 12) return json({ error: 'Not set up yet.' }, 503);
  // only our own page may ask: another site can't send this header, or fake where it's from
  const from = req.headers.get('origin'), own = new URL(req.url).origin;
  if (from !== own || !/^application\/json/.test(req.headers.get('content-type') || '')) return json({ error: 'Not from here.' }, 403);
  if (Number(req.headers.get('content-length') || 0) > 6e6) return json({ error: 'Too big.' }, 413);
  let q; try { q = await req.json(); } catch { return json({ error: 'Unreadable.' }, 400); }
  if (!q || typeof q !== 'object' || !timingSafeEqual(sha(q.pass), sha(pass))) return json({ error: 'That password is not right.' }, 401);
  const s = store(), st = await load(s), save = async (...tags) => { await s.setJSON('state', st); await purge('site', ...tags); return json(st); };

  if (q.do === 'open') return json(st);
  if (q.do === 'line') { st.line = plain(q.line, 48); return save(); }
  if (q.do === 'orders') { st.orders = q.on === true; return save(); }
  if (q.do === 'off') { if (!Array.isArray(q.off) || q.off.length > 200 || !q.off.every(n => typeof n === 'string' && /^[a-z_]{2,30}$/.test(n))) return json({ error: 'Which colours?' }, 400); st.off = [...new Set(q.off)]; return save(); }
  if (q.do === 'home') {
    if (q.ok !== true) return json({ error: 'Ask them first.' }, 400);
    if (st.homes.length >= HOMES) return json({ error: 'That is twelve. Take one down first.' }, 400);
    const d = bytes(q.photo, PHOTO), w = size(q.w), h = size(q.h), line = plain(q.line, 90);
    if (!d || !w || !h || !line || d[0] !== 0xff || d[1] !== 0xd8 || d[2] !== 0xff) return json({ error: 'A photo and one line, please.' }, 400);
    const id = randomBytes(8).toString('hex'); await s.set(`photo/${id}`, new Blob([d])); st.homes.unshift({ id, line, name: plain(q.name, 40), w, h }); return save();
  }
  if (q.do === 'unhome') { if (!ID.test(q.id || '')) return json({ error: 'Which one?' }, 400); st.homes = st.homes.filter(h => h.id !== q.id); const r = await save(q.id); await s.delete(`photo/${q.id}`); return r; }
  if (q.do === 'clip') {
    const d = bytes(q.clip, CLIP), w = size(q.w), h = size(q.h); if (!d || !w || !h) return json({ error: 'That clip is too big.' }, 400);
    const type = d.subarray(4, 8).toString('latin1') === 'ftyp' ? 'video/mp4' : d[0] === 0x1a && d[1] === 0x45 && d[2] === 0xdf && d[3] === 0xa3 ? 'video/webm' : null;
    if (!type) return json({ error: 'That is not a clip.' }, 400);
    const old = st.clip?.id, id = randomBytes(8).toString('hex'); await s.set(`clip/${id}`, new Blob([d])); st.clip = { id, type, w, h }; const r = await save(...(old ? [old] : [])); if (old) await s.delete(`clip/${old}`); return r;
  }
  if (q.do === 'unclip') { const old = st.clip?.id; st.clip = null; const r = await save(...(old ? [old] : [])); if (old) await s.delete(`clip/${old}`); return r; }
  return json({ error: 'Unknown.' }, 400);
};
