import { getStore } from '@netlify/blobs';

export const store = () => getStore({ name: 'cass', consistency: 'strong' });
export const EMPTY = { line: '', orders: false, homes: [], clip: null, off: [] };
/* a read that fails must fail loudly: saving over it would wipe her page */
export const load = async s => ({ ...EMPTY, ...(await s.get('state', { type: 'json' })) });
export const ID = /^[0-9a-f]{16}$/;
/* one line of plain words: no control marks, no hidden characters */
export const plain = (v, n) => String(v ?? '').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...h } });
