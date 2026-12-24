export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => { const a = crypto.getRandomValues(new Uint8Array(6)); return 'e' + [...a].map((b) => (b % 36).toString(36)).join(''); };
export const num = (v, d = 0, lo = -1e4, hi = 1e4) => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
export const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
export const slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export const isName = (s) => /^[a-z0-9][a-z0-9-]*$/.test(s || '');
export const r3 = (n) => String(Math.round(n * 1000) / 1000);
/** A colour is #hex (3,4,6 or 8 digits) or @1..@6, a slot in the site palette. Anything else is refused. */
export const color = (v, d = '') => {
  if (typeof v !== 'string') return d;
  if (/^@[1-6]$/.test(v)) return `var(--c${v[1]})`;
  const m = v.match(/^@([1-6])\/(\d{1,3})$/);
  if (m) return `color-mix(in srgb, var(--c${m[1]}) ${Math.min(100, +m[2])}%, transparent)`;
  return /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v) ? v : d;
};
/** JSON that is safe inside a <script> element. */
export const scriptJSON = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
/** Visits every element, including those inside containers. fn(el, list, index, parent) */
export function walk(list, fn, parent = null) {
  for (let i = 0; i < list.length; i++) {
    const el = list[i];
    if (fn(el, list, i, parent) === false) return false;
    if (el.c) for (const col of el.c) if (walk(col, fn, el) === false) return false;
  }
  return true;
}
export const find = (site, id) => { let r = null; walk(site.els, (el, list, i, parent) => { if (el.id === id) { r = { el, list, i, parent }; return false; } }); return r; };
/** Splits the top-level elements into header, sections and footer at the marker elements. */
export function sections(els) {
  const mk = (k) => els.findIndex((e) => e.t === 'control' && e.p.kind === k);
  const h = mk('header'); let f = mk('footer'); if (f >= 0 && f < h) f = -1;
  const header = h >= 0 ? els.slice(0, h) : [], footer = f >= 0 ? els.slice(f + 1) : [];
  const body = els.slice(h + 1, f >= 0 ? f : els.length);
  const out = []; let cur = { name: 'home', brk: null, els: [] }; let seen = false;
  for (const e of body) {
    if (e.t === 'control' && e.p.kind === 'section') { if (seen || cur.els.length) out.push(cur); seen = true; cur = { name: e.p.name || 'section', brk: e, els: [] }; } else cur.els.push(e);
  }
  out.push(cur);
  return { header, footer, sections: out, headerMark: h >= 0 ? els[h] : null, footerMark: f >= 0 ? els[f] : null };
}
