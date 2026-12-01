/* what the page shows of Cass's own: her order line, her happy homes, her clip */
import { store, load, json, ID } from './lib.mjs';

export const config = { path: ['/api/site', '/api/photo/:id', '/api/clip/:id'], method: 'GET' };

export default async (req) => {
  const [, , kind, id] = new URL(req.url).pathname.split('/'), s = store();
  const st = await load(s);
  if (kind === 'site') return json({ line: st.line, orders: st.orders === true, homes: st.homes.map(({ id, line, name, w, h }) => ({ id, line, name, w, h })), clip: st.clip && { id: st.clip.id, w: st.clip.w, h: st.clip.h }, off: st.off }, 200, { 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': 'public, durable, max-age=60, stale-while-revalidate=600', 'Netlify-Cache-Tag': 'site' });
  // only things still on her list, so what she takes down is really gone
  const on = ID.test(id || '') && (kind === 'photo' ? st.homes.some(h => h.id === id) : kind === 'clip' && st.clip?.id === id);
  const d = on ? await s.get(`${kind}/${id}`, { type: 'arrayBuffer' }) : null;
  if (!d) return new Response('', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const type = kind === 'photo' ? 'image/jpeg' : st.clip.type;
  return new Response(d, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400', 'Netlify-CDN-Cache-Control': 'public, durable, max-age=31536000', 'Netlify-Cache-Tag': id, 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' } });
};
