import { num, r3, color, walk } from './util.js';
import { TYPES, PAGE, PAGE_DEF, BACK_DEF, BACKDROP, look, phone, content, motion } from './schema.js';
import { fontByName } from './fonts.js';
import { patternURI } from './art.js';
export const PHONE = 720;
const rem = (n) => (n ? r3(n) + 'rem' : '0');
/** A palette slot or hex with its alpha, as plain hex. Needed inside SVG images, where page variables do not reach. */
export function hex(site, v, d = '#000000') {
  const m = /^@([1-6])(?:\/(\d{1,3}))?$/.exec(v || '');
  if (!m) return /^#[0-9a-f]{3,8}$/i.test(v || '') ? v : d;
  return site.colors[m[1] - 1] + (m[2] ? Math.round(Math.min(100, +m[2]) * 2.55).toString(16).padStart(2, '0') : '');
}
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** Ink or paper, whichever reads better on the given colour. */
const legible = (site, on) => { const h = hex(site, on, '#ffffff'); if (h.length < 7) return 'inherit'; const b = h.slice(0, 7); return contrast(site.colors[0], b) >= contrast(site.colors[1], b) ? 'var(--c1)' : 'var(--c2)'; };
const FALL = { sans: 'system-ui, sans-serif', display: 'system-ui, sans-serif', serif: 'Georgia, serif', mono: 'ui-monospace, monospace', script: 'cursive' };
export const fontStack = (site, n) => { const f = fontByName(n); return f ? `"${f.name}", ${FALL[f.cat]}` : site.fonts.some((x) => x.name === n) ? `"${n.replace(/[^\w .-]/g, '')}", sans-serif` : ''; };
/** Reduces a look for a phone, then applies whatever was set by hand. */
export function forPhone(fields, l, m) {
  const o = { ...l };
  for (const f of fields) {
    if (!f.k || !f.auto || typeof l[f.k] !== 'number') continue; const v = l[f.k];
    if (f.auto === 'type') o[f.k] = v > 1.25 ? Math.round((1.25 + (v - 1.25) * (v > 6 ? 0.42 : 0.55)) * 100) / 100 : v;
    else if (f.auto === 'space') o[f.k] = Math.abs(v) > 1 ? Math.round(v * 0.65 * 100) / 100 : v;
    else if (f.auto === 'cols') o[f.k] = Math.min(v, 2);
    else if (f.auto === 'wide') o[f.k] = 100;
    else if (f.auto === 'pic') o[f.k] = Math.min(100, Math.round(v * 1.5));
  }
  return { ...o, ...m };
}
const shadow = (k, c) => ({ soft: `0 .25rem 1.25rem ${c}`, lift: `0 1.25rem 3rem -.5rem ${c}`, hard: `.4rem .4rem 0 ${c}`, glow: `0 0 2rem ${c}` }[k] || '');
const INHERIT = new Set(['font-family', 'color', 'text-shadow', '-webkit-text-stroke', 'text-align', '--al', '--fx', '--gap']);
const JUST = { left: 'flex-start', center: 'center', right: 'flex-end' };
const SIDE = { left: '0 auto', center: 'auto', right: 'auto 0' };
/** Collects declarations by selector, so a phone version can be compared with the normal one. */
class Sheet { constructor() { this.m = new Map(); } add(sel, d) { const o = this.m.get(sel) || {}; for (const [k, v] of Object.entries(d)) if (v !== '' && v !== null && v !== undefined && v !== false) o[k] = v; this.m.set(sel, o); return this; }
  toString() { let s = ''; for (const [sel, d] of this.m) { const b = Object.entries(d).map(([k, v]) => `${k}:${v}`).join(';'); if (b) s += `${sel}{${b}}\n`; } return s; }
  minus(o) { const r = new Sheet(); for (const [sel, d] of this.m) { const b = o.m.get(sel) || {}, x = {}; for (const [k, v] of Object.entries(d)) if (b[k] !== v) x[k] = v; for (const k of Object.keys(b)) if (!(k in d)) x[k] = INHERIT.has(k) ? 'inherit' : 'initial'; r.m.set(sel, x); } return r; } }
const typo = (site, v, p = '') => ({ 'font-family': fontStack(site, v[p + 'font']), 'font-size': rem(num(v[p + 'size'], 1)), 'font-weight': num(v[p + 'wt'], 400), 'line-height': num(v[p + 'lh'], 1.5), 'letter-spacing': v[p + 'ls'] ? r3(num(v[p + 'ls'])) + 'em' : 'normal', 'text-transform': v[p + 'tt'] || 'none', ...(p + 'col' in v ? { color: color(v[p + 'col']) } : {}) });
const edges = (v) => ({ border: v.bw > 0 ? `${num(v.bw)}px ${v.bs || 'solid'} ${color(v.bc, 'currentColor')}` : '', 'border-radius': v.br ? rem(num(v.br)) : '', 'box-shadow': v.sh ? shadow(v.sh, color(v.shc, '#0004')) : '' });
const boxed = (v) => ({ 'background-color': color(v.bg), padding: v.pv || v.ph ? `${rem(num(v.pv))} ${rem(num(v.ph))}` : '', ...edges(v) });
const FILT = { gray: 'grayscale(1)', sepia: 'sepia(.8)', punch: 'contrast(1.35) saturate(1.2)', fade: 'contrast(.8) brightness(1.1) saturate(.7)', blur: 'blur(8px)', invert: 'invert(1)' };
const MASK = { circle: 'circle(50% at 50% 50%)', arch: 'inset(0 round 50vw 50vw 0 0)', slant: 'polygon(8% 0,100% 0,92% 100%,0 100%)', hex: 'polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)', ticket: 'polygon(0 0,100% 0,100% 40%,95% 50%,100% 60%,100% 100%,0 100%,0 60%,5% 50%,0 40%)' };
const ratio = (r) => (/^\d+\/\d+$/.test(r || '') ? r : '');
/** background-* declarations for a colour, gradient or image. */
export function paintCSS(site, v, url, gifSafe = false) {
  if (v.kind === 'none') return {};
  const c1 = color(v.c1), c2 = color(v.c2, c1), c3 = color(v.c3), im = [], sz = [], rp = [], ps = [];
  const layer = (i, s = 'auto', r = 'repeat', p = '0 0') => { im.push(i); sz.push(s); rp.push(r); ps.push(p); };
  const pat = v.pat && patternURI(v.pat, hex(site, v.patc, '#00000020'), num(v.pats, 1, 0.1, 10));
  if (pat) layer(`url("${pat.uri}")`, `${r3(pat.w)}px ${r3(pat.h)}px`);
  if (v.kind === 'gradient') { const st = [c1, c2, c3].filter(Boolean).join(', '), a = num(v.ang, 160); layer(v.shape === 'radial' ? `radial-gradient(circle at 50% 30%, ${st})` : v.shape === 'conic' ? `conic-gradient(from ${a}deg, ${st}, ${c1})` : `linear-gradient(${a}deg, ${st})`, v.move ? '300% 300%' : 'auto', 'no-repeat', v.move ? '0% 50%' : '0 0'); }
  if (v.kind === 'image' && v.img && !gifSafe) { if (color(v.ov)) layer(`linear-gradient(${color(v.ov)}, ${color(v.ov)})`); const u = url(v.img); if (u) layer(`url("${u.replace(/["\\\n]/g, encodeURIComponent)}")`, v.fit === 'tile' ? 'auto' : v.fit || 'cover', v.fit === 'tile' ? 'repeat' : 'no-repeat', v.foc || 'center'); }
  return { 'background-color': c1, ...(im.length ? { 'background-image': im.join(', '), 'background-size': sz.join(', '), 'background-repeat': rp.join(', '), 'background-position': ps.join(', ') } : {}) };
}
function button(S, sel, v) {
  const bg = color(v.bbg), fg = color(v.bfg), b2 = color(v.bbg2);
  S.add(sel, { 'background-color': bg || 'transparent', 'background-image': b2 && bg ? `linear-gradient(100deg, ${bg}, ${b2})` : '', color: fg, border: `${num(v.bbw)}px solid ${v.bbw > 0 ? color(v.bbc, 'transparent') : 'transparent'}`, 'border-radius': rem(num(v.bbr)), padding: `${rem(num(v.bpv))} ${rem(num(v.bph))}`, 'box-shadow': v.bsh ? shadow(v.bsh, color(v.bshc, '#0004')) : '', '--fg': fg, '--bg': bg || 'transparent' });
  S.add(sel + '.quiet', { background: 'transparent', color: bg || fg, 'border-color': bg || fg, 'border-width': `${Math.max(1, num(v.bbw))}px`, 'box-shadow': 'none' });
}
const RULES = {
  text(S, q, v, site) { const g = color(v.grad); S.add(q, { ...typo(site, v), ...boxed(v), '--lc': color(v.lc), '--hl': color(v.hl), '--mk': legible(site, v.hl), '--pg': r3(num(v.pg, 1)) + 'em', 'column-count': v.cols > 1 ? v.cols : '', 'column-gap': v.cols > 1 ? '2em' : '', 'text-shadow': v.ts ? { soft: `0 .08em .4em ${color(v.tsc)}`, hard: `.055em .055em 0 ${color(v.tsc)}`, glow: `0 0 .5em ${color(v.tsc)}` }[v.ts] : '' }); if (g) S.add(q + '>*', { 'background-image': `linear-gradient(${num(v.ga, 90)}deg, ${color(v.col)}, ${g})`, '-webkit-background-clip': 'text', 'background-clip': 'text', color: 'transparent' }); if (v.out > 0) S.add(q + '>*', { '-webkit-text-stroke': `${num(v.out)}px ${color(v.col)}`, color: 'transparent' }); },
  image(S, q, v, site) { const m = MASK[v.mask]; S.add(q + ' .pic', { ...edges(v), 'aspect-ratio': v.mask === 'circle' && !v.ratio ? '1/1' : ratio(v.ratio), 'clip-path': m || '', ...(v.mask === 'blob' ? { 'border-radius': '58% 42% 38% 62% / 52% 61% 39% 48%' } : {}), '--tint': color(v.tint) }); S.add(q + ' img', { ...(v.ratio || v.mask === 'circle' ? { width: '100%', height: '100%', 'object-fit': v.fit, 'object-position': v.foc } : {}), filter: FILT[v.filter] || '' }); S.add(q + ' figcaption', typo(site, v, 'c')); },
  buttons(S, q, v, site) { S.add(q, { ...typo(site, v), gap: rem(num(v.gap)), 'flex-direction': v.dir === 'col' ? 'column' : 'row' }); button(S, q + ' .btn', v); if (v.fill) S.add(q + ' .btn', { flex: v.dir === 'col' ? 'none' : '1 1 0', width: v.dir === 'col' ? '100%' : 'auto' }); else if (v.dir === 'col') S.add(q, { 'align-items': 'var(--fx)' }); },
  links(S, q, v, site) { S.add(q, { ...typo(site, v), gap: `${rem(Math.min(num(v.gap), v.dir === 'col' ? 99 : 0.75))} ${rem(num(v.gap))}`, 'flex-direction': v.dir === 'col' ? 'column' : 'row', '--hc': color(v.hc) }); if (v.dir === 'col') S.add(q, { 'align-items': 'var(--fx)' }); },
  icons(S, q, v) { S.add(q, { gap: rem(num(v.gap)), 'flex-direction': v.dir === 'col' ? 'column' : 'row', '--hc': color(v.hc), color: color(v.col), 'align-items': v.dir === 'col' ? 'var(--fx)' : 'center' }); S.add(q + ' .ic', { 'font-size': rem(num(v.size)), ...(v.shape ? { padding: rem(num(v.pad)), 'background-color': color(v.bg), 'border-radius': { circle: '50%', round: '28%', square: '0' }[v.shape], border: v.bw > 0 ? `${num(v.bw)}px solid ${color(v.bc)}` : '' } : {}) }); },
  list(S, q, v, site) { S.add(q, { ...typo(site, v), ...boxed(v) }); S.add(q + ' .li', { '--mc': color(v.mc), 'column-count': v.cols > 1 ? v.cols : '', 'column-gap': '2.5rem' }); S.add(q + ' li', { 'padding-block': rem(num(v.gap) / 2), 'border-bottom': v.rule > 0 ? `${num(v.rule)}px solid ${color(v.rc)}` : '' }); },
  table(S, q, v, site) { S.add(q, { ...typo(site, v), ...boxed(v) }); S.add(q + ' :is(td,th)', { padding: `${rem(num(v.cv))} ${rem(num(v.ch))}`, 'border-bottom': v.rule > 0 ? `${num(v.rule)}px solid ${color(v.rc)}` : '' }); S.add(q + ' thead th', { 'background-color': color(v.hb), color: color(v.hc) }); if (color(v.zeb)) S.add(q + ' tbody tr:nth-child(even)', { 'background-color': color(v.zeb) }); },
  divider(S, q, v, site, p) { S.add(q, { color: color(v.col), height: p.kind === 'space' || v.ht ? rem(num(v.ht)) : '', '--th': num(v.th, 2) + 'px' }); if (p.kind === 'wave' || p.kind === 'zigzag') { const u = patternURI(p.kind === 'wave' ? 'waves' : 'zigzag', hex(site, v.col), 0.6 + num(v.th, 2) / 8); S.add(q + ' i', { 'background-image': `url("${u.uri}")`, 'background-size': `${r3(u.w)}px ${r3(u.h)}px`, height: r3(u.h) + 'px' }); } },
  container(S, q, v, site, p, url) {
    S.add(q, { ...paintCSS(site, v, url), padding: v.pv || v.ph ? `${rem(num(v.pv))} ${rem(num(v.ph))}` : '', ...edges(v), 'min-height': v.mh > 0 ? `${num(v.mh)}svh` : '', 'backdrop-filter': v.glass ? 'blur(18px) saturate(1.4)' : '' });
    if (v.vg !== null) S.add(q + '>.cols', { '--gap': rem(num(v.vg)) });
    if (v.stick) S.add(q, { position: 'sticky', top: '0', 'z-index': 20 });
    const rev = v.rev, one = v._stack; const cols = p.cols.map((n) => `minmax(0,${num(n, 50)}fr)`); if (rev) cols.reverse();
    S.add(q + '>.cols', { 'grid-template-columns': one ? 'minmax(0,1fr)' : cols.join(' '), gap: rem(num(v.gap)), 'align-items': v.va });
    if (rev) p.cols.forEach((_, i) => S.add(`${q}>.cols>.col:nth-child(${i + 1})`, { order: p.cols.length - i }));
    S.add(q + '>.cols>.col', { 'background-color': color(v.kb), padding: v.kp ? rem(num(v.kp)) : '', border: v.kw > 0 ? `${num(v.kw)}px solid ${color(v.kc)}` : '', 'border-radius': v.kr ? rem(num(v.kr)) : '' });
    if (v.rule > 0) S.add(q + '>.cols>.col+.col', one ? { 'border-top': `${num(v.rule)}px solid ${color(v.rc)}`, 'padding-top': rem(num(v.gap)) } : { 'border-left': `${num(v.rule)}px solid ${color(v.rc)}`, 'padding-left': rem(num(v.gap)) });
  },
  gallery(S, q, v, site) { const g = rem(num(v.gap)), n = Math.max(1, Math.round(num(v.cols, 3))); const grid = { display: 'grid', 'grid-template-columns': `repeat(${n},minmax(0,1fr))`, gap: g };
    S.add(q + ' .set', { grid, feature: grid, masonry: { display: 'block', 'column-count': n, 'column-gap': g }, rows: { display: 'flex', 'flex-wrap': 'wrap', gap: g }, strip: { display: 'flex', gap: g, 'overflow-x': 'auto', 'scroll-snap-type': 'x proximity' } }[v.kind]);
    if (v.kind === 'feature') S.add(q + ' figure:first-child', { 'grid-column': '1/-1' });
    if (v.kind === 'masonry') S.add(q + ' figure', { 'margin-bottom': g, 'break-inside': 'avoid' });
    const free = v.kind === 'rows' || v.kind === 'strip';
    if (free) { S.add(q + ' figure', { flex: v.kind === 'rows' ? '1 1 auto' : '0 0 auto', 'scroll-snap-align': 'start', 'max-width': '100%' }); S.add(q + ' .pic', { height: rem(num(v.rh)) }); S.add(q + ' img', { height: '100%', width: v.kind === 'rows' ? '100%' : 'auto', 'object-fit': 'cover' }); } else if (v.kind !== 'masonry' && ratio(v.ratio)) { S.add(q + ' .pic', { 'aspect-ratio': ratio(v.ratio) }); S.add(q + ' img', { width: '100%', height: '100%', 'object-fit': 'cover' }); if (v.kind === 'feature') S.add(q + ' figure:first-child .pic', { 'aspect-ratio': '16/9' }); } else S.add(q + ' img', { width: '100%' });
    S.add(q + ' .pic', edges(v)); S.add(q + ' img', { filter: FILT[v.filter] || '' }); S.add(q + ' figcaption', typo(site, v, 'c')); },
  slideshow(S, q, v, site) { S.add(q + ' .stage', { 'aspect-ratio': ratio(v.ratio), 'background-color': color(v.bg), ...edges(v), '--nav': color(v.nav) }); S.add(q + ' img', { 'object-fit': v.fit, filter: FILT[v.filter] || '' }); S.add(q + ' figcaption', typo(site, v, 'c')); },
  video(S, q, v) { S.add(q + ' .vid', { 'aspect-ratio': ratio(v.ratio), ...edges(v) }); S.add(q + ' video', { 'object-fit': v.fit }); },
  audio(S, q, v, site) { S.add(q, { ...typo(site, v), ...boxed(v), '--bb': color(v.bb), '--bi': color(v.bi), '--bar': color(v.bar), '--trk': color(v.trk) }); },
  timer(S, q, v, site) { S.add(q, { gap: rem(num(v.gap)) }); S.add(q + ' .u', { 'background-color': color(v.bb), padding: v.bpad ? rem(num(v.bpad)) : '', border: v.bw > 0 ? `${num(v.bw)}px solid ${color(v.bc)}` : '', 'border-radius': v.br ? rem(num(v.br)) : '' }); S.add(q + ' :is(b,.msg)', typo(site, v)); S.add(q + ' small', typo(site, v, 'c')); },
  form(S, q, v, site) { S.add(q, { ...typo(site, v), ...boxed(v) }); S.add(q + ' .fs', { gap: rem(num(v.gap)) }); const line = `${num(v.iw, 1)}px solid ${color(v.il, 'currentColor')}`; S.add(q, { '--ia': color(v.ia), '--ic': color(v.ic), '--ib': color(v.ib) || 'transparent', '--ir': rem(num(v.ir)) }); S.add(q + ' .in', { color: color(v.ic), 'background-color': color(v.ib) || (v.look === 'fill' ? color('@1/8') : 'transparent'), border: v.look === 'box' ? line : '0 solid transparent', 'border-bottom': v.look === 'fill' ? '0 solid transparent' : line, 'border-radius': v.look === 'line' ? '0' : rem(num(v.ir)), 'padding-inline': v.look === 'line' ? '0' : '.9em' }); button(S, q + ' .btn', v); if (v.bfill) S.add(q + ' .btn', { width: '100%' }); },
  embed(S, q, v) { S.add(q + '>iframe', edges(v)); if (v.bw || v.br || v.sh) S.add(q, { ...edges(v), overflow: 'hidden' }); },
  widget(S, q, v, site) { S.add(q, typo(site, v)); button(S, q + ' .btn', v); },
  control() {},
};
export const cssText = (s) => String(s || '').replace(/<\/?style/gi, '').replace(/<!--/g, '');
/** The stylesheet for one site. url() turns an image reference into an address. */
export function siteCSS(site, url, fontURL) {
  const G = new Sheet(), S = new Sheet(), P = new Sheet(); let extra = '', used = new Set();
  const pl = { ...PAGE_DEF.l, ...site.page.l }, pm = forPhone(PAGE.l, pl, site.page.m || {}), pp = { ...PAGE_DEF.p, ...site.page.p }, pa = { ...PAGE_DEF.a, ...site.page.a };
  G.add(':root', { ...Object.fromEntries(site.colors.map((c, i) => ['--c' + (i + 1), c])), '--mk': legible(site, '@4') });
  const page = (T, v) => {
    const jc = JUST[v.x];
    T.add('html', { 'font-size': num(v.base, 16) + 'px' }); T.add('body', { 'font-family': fontStack(site, v.font) || 'system-ui, sans-serif', color: 'var(--c1)' });
    T.add('#wrap', { 'justify-content': jc, 'align-items': v.y, padding: rem(num(v.mg)) });
    T.add('#page', { '--gap': rem(num(v.gap)), '--ph': rem(num(v.ph)), '--mg': rem(num(v.mg)), '--cw': v.wide ? '100%' : `calc(${rem(num(v.w, 48))} - ${rem(num(v.ph) * 2)})`, 'max-width': v.wide ? 'none' : rem(num(v.w, 48)), 'min-height': v.tall ? `calc(100svh - ${rem(num(v.mg) * 2)})` : 'auto', padding: `${rem(num(v.pv))} ${rem(num(v.ph))}`, '--pv': rem(num(v.pv)), '--al': v.al, '--fx': JUST[v.al], 'justify-content': v.tall ? v.cv : 'flex-start', 'background-color': color(v.bg), ...edges(v), 'backdrop-filter': v.glass ? 'blur(18px) saturate(1.4)' : '' });
    T.add('.el', { 'margin-inline': SIDE[v.al] });
    T.add('.reach-page', { width: 'calc(100% + 2*var(--ph))', 'margin-inline': 'calc(-1*var(--ph))' });
    T.add('.reach-screen', { width: '100cqw', 'max-width': 'none', 'margin-inline': v.x === 'center' || v.wide ? 'calc(50% - 50cqw)' : v.x === 'left' ? 'calc(-1*(var(--ph) + var(--mg))) auto' : 'auto calc(-1*(var(--ph) + var(--mg)))' });
    used.add(v.font);
  };
  page(S, pl); page(P, pm);
  if (pp.smooth) G.add('html', { 'scroll-behavior': 'smooth' });
  if (pp.sticky) G.add('#head', { position: 'sticky', top: '0', 'z-index': 30, 'background-color': color(pp.hb), 'margin-top': 'calc(-1*var(--pv))', 'padding-block': '1rem', 'margin-inline': 'calc(-1*var(--ph))', 'padding-inline': 'var(--ph)' });
  G.add('#page>section', { '--sd': r3(num(pa.sdur, 0.35)) + 's' });
  const b = { ...BACK_DEF, ...site.back }; G.add('#back', paintCSS(site, b, url)); G.add('body', { 'background-color': color(b.c1) });
  if (['image', 'slides', 'video'].includes(b.kind)) { G.add('#back :is(img,video)', { 'object-position': b.foc, filter: b.blur ? `blur(${num(b.blur)}px)` : '', transform: b.blur ? 'scale(1.08)' : '' }); G.add('#back::after', { 'background-color': color(b.ov) }); }
  walk(site.els, (el, _l, _i, parent) => {
    if (el.t === 'control') return; const q = '#' + domId(el), p = content(el), l = look(site, el), m = forPhone(TYPES[el.t].l, l, phone(site, el));
    if (el.t === 'container') { l._stack = l.stack === 'yes'; m._stack = m.stack !== 'no'; if (l.stack === 'no') m._stack = phone(site, el).stack === 'auto' || phone(site, el).stack === 'yes'; }
    const one = (T, v) => {
      const reach = el.t === 'container' && !parent && v.reach; const fx = v.al ? JUST[v.al] : '';
      T.add(q, { ...(v.al ? { '--al': v.al, '--fx': fx } : {}), ...(reach ? {} : { width: v.w < 100 ? num(v.w, 100) + '%' : '', 'max-width': v.maxw > 0 ? rem(num(v.maxw)) : '' }), ...(v.mt !== null && v.mt !== undefined ? { 'margin-top': rem(num(v.mt)) } : {}), 'margin-bottom': v.mb ? rem(num(v.mb)) : '', rotate: v.rot ? num(v.rot) + 'deg' : '', opacity: v.op < 100 ? num(v.op, 100) / 100 : '' });
      if (v.al && !reach && (v.w < 100 || v.maxw > 0)) T.add(q, { 'margin-inline': SIDE[v.al] });
      if (v.al && el.t === 'container') T.add(`:where(${q}) .el`, { 'margin-inline': SIDE[v.al] });
      RULES[el.t](T, q, v, site, p, url); for (const k of ['font', 'cfont']) if (v[k]) used.add(v[k]);
    };
    one(S, l); one(P, m);
    const a = motion(el); if (a.fx) S.add(q, { '--d': r3(num(a.dur, 0.8)) + 's', '--w': r3(num(a.del)) + 's', '--k': r3(num(a.amt, 5) / 5) });
    if (el.x.css) { const c = cssText(el.x.css); extra += `${q}{${c}}\n`; }
  });
  if (pa.fx) G.add('#page', { '--d': r3(num(pa.dur, 0.8)) + 's', '--w': r3(num(pa.del)) + 's', '--k': r3(num(pa.amt, 5) / 5) });
  let faces = ''; const files = new Set();
  for (const n of used) { const f = fontByName(n); if (f) for (const x of f.files) { files.add('fonts/' + x.f); faces += `@font-face{font-family:"${f.name}";font-weight:${x.w};font-display:swap;src:url("${fontURL(x.f)}") format("woff2")}\n`; } else { const c = site.fonts.find((x) => x.name === n); if (c) faces += `@font-face{font-family:"${n}";font-weight:100 900;font-display:swap;src:url("${url(c.src)}")}\n`; } }
  return { css: `${faces}@layer site{\n${G}${S}}\n@layer phone{@media(max-width:${PHONE}px){\n${P.minus(S)}}}\n${extra}${cssText(pp.css)}`, fontFiles: [...files] };
}
export const domId = (el) => { const x = el.x?.id; return x && /^[A-Za-z][\w-]*$/.test(x) ? x : el.id; };
