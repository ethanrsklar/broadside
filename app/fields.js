import { h, ic, btn, pop, pickFiles, toast, dialog } from './ui.js';
import { ICONS } from '../shared/icons.js';
import { FONTS } from '../shared/fonts.js';
import { ART } from '../shared/art.js';
import { icon } from '../shared/render.js';
import { defaults } from '../shared/schema.js';
import { hex } from '../shared/css.js';
import { slug, clone, sections } from '../shared/util.js';
import { walk } from '../shared/util.js';
import { parseLink } from '../shared/links.js';
import * as A from './assets.js';
let faces = false;
export function loadFaces() { if (faces) return; faces = true; for (const f of FONTS) for (const x of f.files) document.fonts.add(new FontFace(f.name, `url("${new URL('../fonts/' + x.f, import.meta.url)}")`, { weight: x.w, display: 'swap' })); }
const SLOT = ['Ink', 'Paper', 'Accent', 'Second accent', 'Soft', 'Muted'];
export { SLOT };
const fail = (e) => toast(e.message || 'That did not work.');
export async function importImages(files) { const out = []; for (const f of files) try { out.push(await A.addImage(f)); } catch (e) { fail(e); } return out; }

function colorField(f, v, set, cx) {
  const site = cx.site; let cur = v ?? ''; const sw = h('span.sw'), tx = h('span.v'); const show = () => { sw.style.setProperty('--x', cur ? hex(site(), cur) : 'transparent'); sw.classList.toggle('none', !cur); tx.textContent = !cur ? 'None' : cur[0] === '@' ? SLOT[cur[1] - 1] + (cur.includes('/') ? ' ' + cur.split('/')[1] + '%' : '') : cur; };
  const put = (x) => { cur = x; show(); set(x); };
  const b = h('button.colr', { type: 'button', 'aria-label': f.label, onclick: () => {
    const parts = () => { const m = /^(@[1-6])(?:\/(\d+))?$/.exec(cur); if (m) return [m[1], m[2] ? +m[2] : 100]; if (/^#[0-9a-f]{8}$/i.test(cur)) return [cur.slice(0, 7), Math.round(parseInt(cur.slice(7), 16) / 2.55)]; return [cur || '#000000', 100]; };
    const join = (c, a) => (a >= 100 ? c : c[0] === '@' ? `${c}/${a}` : c + Math.round(a * 2.55).toString(16).padStart(2, '0'));
    const rng = h('input', { type: 'range', min: 0, max: 100, value: parts()[1], 'aria-label': 'Opacity', oninput: () => put(join(parts()[0], +rng.value)) }), nat = h('input', { type: 'color', value: hex(site(), parts()[0]).slice(0, 7), 'aria-label': 'Pick a color', oninput: () => { put(join(nat.value, +rng.value)); txt.value = cur; } });
    const txt = h('input', { type: 'text', value: cur[0] === '#' ? cur : hex(site(), cur, ''), 'aria-label': 'Hex color', spellcheck: 'false', onchange: () => { let t = txt.value.trim(); if (t[0] !== '#') t = '#' + t; if (/^#[0-9a-f]{3}$/i.test(t)) t = '#' + [...t.slice(1)].map((c) => c + c).join(''); if (/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(t)) put(t); else toast('Use a hex color such as #ff5500'); } });
    pop(b, [h('div.slots', site().colors.map((c, i) => h('button', { type: 'button', title: SLOT[i], 'aria-label': SLOT[i], style: { '--x': c }, onclick: () => { put(join('@' + (i + 1), +rng.value || 100)); txt.value = hex(site(), cur); nat.value = c; } }))), h('div.crow', nat, txt), h('label.op', h('span', 'Opacity'), rng), f.clear ? btn('None', () => { put(''); }, { cls: 'sm' }) : null], { cls: 'cpop' });
  } }, sw, tx); show(); b._set = (x) => { cur = x ?? ''; show(); }; return b;
}
function numField(f, v, set) {
  const nil = f.nil && (v === null || v === undefined); const r = h('input', { type: 'range', min: f.min, max: f.max, step: f.step, 'aria-label': f.label }), n = h('input.n', { type: 'number', min: f.min, max: f.max, step: 'any', 'aria-label': f.label + ' value', placeholder: 'Auto' });
  const show = (x) => { r.value = x ?? 0; n.value = x ?? ''; w.classList.toggle('nil', x === null || x === undefined); };
  const w = h('div.num', r, n, f.unit ? h('span.unit', f.unit) : null); r.oninput = () => { n.value = r.value; w.classList.remove('nil'); set(+r.value); }; n.oninput = () => { if (n.value === '') { if (f.nil) set(null); return; } const x = Math.min(f.max, Math.max(f.min, +n.value)); if (Number.isFinite(x)) { r.value = x; w.classList.remove('nil'); set(x); } }; n.onblur = () => { if (n.value === '' && !f.nil) n.value = r.value; else if (n.value !== '') n.value = r.value; }; show(nil ? null : v); w._set = show; return w;
}
export function artPicker(cx, use) { const c = cx.site().colors.map((x) => x.slice(1)); return h('div.arts', ART.flatMap((k) => [1, 2].map((n) => { const ref = `art:${k}:${n}${Math.random().toString(36).slice(2, 5)}:1200x900:${c[4]},${c[2]},${c[0]},${c[3]}`; return h('button', { type: 'button', 'aria-label': `${k} artwork ${n}`, onclick: () => use(ref) }, h('img', { src: A.urlFor(ref), alt: '' })); }))); }
function imageField(f, v, set, cx) {
  const w = h('div.imgf'); let cur = v; const put = (x) => { cur = x; draw(); set(x); };
  const take = async (files) => { const [r] = await importImages(files.slice(0, 1)); if (r) put(r); };
  const draw = () => { const u = cur && A.urlFor(cur); w.replaceChildren(h('button.thumb', { type: 'button', 'aria-label': cur ? 'Replace ' + f.label.toLowerCase() : 'Choose ' + f.label.toLowerCase(), onclick: async () => take(await pickFiles('image/*')) }, u ? h('img', { src: u, alt: '' }) : [ic('image'), h('span', 'Choose or drop an image')]), h('div.row', btn('Upload', async () => take(await pickFiles('image/*')), { cls: 'sm' }), btn('Artwork', (e) => { const p = pop(e.currentTarget, artPicker(cx, (r) => { p.close(); put(r); })); }, { cls: 'sm' }), cur ? btn('Remove', () => put(''), { cls: 'sm' }) : null)); };
  w.ondragover = (e) => { e.preventDefault(); w.classList.add('over'); }; w.ondragleave = () => w.classList.remove('over'); w.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); w.classList.remove('over'); take([...e.dataTransfer.files]); }; draw(); return w;
}
function fileField(f, v, set, kind) { const w = h('div.filef'); let cur = v; const draw = () => w.replaceChildren(btn(cur ? 'Replace file' : 'Choose file', async () => { const [x] = await pickFiles(kind + '/*'); if (x) try { cur = await A.addFile(x, kind); set(cur); draw(); } catch (e) { fail(e); } }, { cls: 'sm', icon: 'upload' }), cur ? btn('Remove', () => { cur = ''; set(''); draw(); }, { cls: 'sm' }) : '', cur ? h('small', cur.split('.').pop().toUpperCase() + ' file added') : ''); draw(); return w; }
function iconField(f, v, set) {
  let cur = v; const b = h('button.iconf', { type: 'button', 'aria-label': f.label }); const draw = () => { b.replaceChildren(cur && ICONS[cur] ? h('span.ico', { svg: icon(cur, '') }) : '', h('span', cur ? ICONS[cur]?.t || cur : 'None')); };
  b.onclick = () => { const list = h('div.icons'), q = h('input', { type: 'search', placeholder: 'Search icons', 'aria-label': 'Search icons', oninput: () => fill() }); const fill = () => { const s = q.value.trim().toLowerCase(); list.replaceChildren(...Object.entries(ICONS).filter(([k, i]) => !s || k.includes(s) || i.t.toLowerCase().includes(s)).map(([k, i]) => h('button', { type: 'button', title: i.t, 'aria-label': i.t, onclick: () => { cur = k; set(k); draw(); p.close(); }, svg: icon(k, '') }))); if (!list.children.length) list.append(h('p', 'No icon by that name. You can upload your own in an Icons element.')); }; fill(); const p = pop(b, [h('div.crow', q, btn('None', () => { cur = ''; set(''); draw(); p.close(); }, { cls: 'sm' })), list], { cls: 'ipop' }); q.focus(); };
  draw(); return b;
}
function fontField(f, v, set, cx) {
  let cur = v; const b = h('button.fontf', { type: 'button', 'aria-label': f.label }); const draw = () => { b.textContent = cur || 'Page font'; b.style.fontFamily = cur ? `"${cur}"` : ''; };
  b.onclick = () => { loadFaces(); const list = h('div.fonts'); const one = (n, cat) => h('button', { type: 'button', style: { 'font-family': `"${n}"` }, 'aria-pressed': n === cur ? 'true' : 'false', onclick: () => { cur = n; set(n); draw(); p.close(); } }, n, h('small', cat)); if (f.d === '') list.append(h('button', { type: 'button', onclick: () => { cur = ''; set(''); draw(); p.close(); } }, 'Page font')); cx.site().fonts.forEach((x) => list.append(one(x.name, 'yours'))); FONTS.forEach((x) => list.append(one(x.name, x.cat))); const p = pop(b, [list, btn('Add your own font', async () => { const [x] = await pickFiles('.woff2,.woff,.ttf,.otf'); if (!x) return; try { const src = await A.addFile(x); const name = x.name.replace(/\.\w+$/, '').replace(/[^\w .-]/g, ' ').trim().slice(0, 60) || 'My font'; cx.addFont({ name, src }); await document.fonts.add(await new FontFace(name, `url("${A.urlFor(src)}")`).load()); cur = name; set(name); draw(); p.close(); } catch { toast('That file is not a font this browser can read.'); } }, { cls: 'sm', icon: 'upload' })], { cls: 'fpop' }); };
  draw(); return b;
}
function linkField(f, v, set, cx) {
  const i = h('input', { type: 'text', value: v ?? '', placeholder: 'example.com, #section or you@email.com', 'aria-label': f.label, spellcheck: 'false' }), m = h('small.warn', { role: 'status' }); const check = () => { const l = parseLink(i.value); m.textContent = l.kind === 'bad' ? 'This kind of link is not supported.' : l.kind === 'hash' && l.name && !cx.names().includes(l.name) ? `There is no section or scroll point called ${l.name}.` : ''; }; i.oninput = () => { set(i.value); check(); };
  const put = (x) => { i.value = x; set(x); check(); };
  const b = btn('', () => { const nm = cx.names(); const row = (l, u) => btn(l, () => { p.close(); put(u); }); const p = pop(b, [nm.length ? h('h4', 'On this page') : null, nm.map((n) => row('#' + n, '#' + n)), h('h4', 'Move around'), row('Next section', 'section:next'), row('Previous section', 'section:previous'), row('Next scroll point', 'scrollpoint:next'), row('Top of page', 'browser:top'), h('h4', 'Other'), row('Email', 'mailto:'), row('Phone', 'tel:'), row('Text message', 'sms:'), row('Copy text', 'copy:'), row('Print', 'browser:print'), row('Site file', 'file:'), row(/\|\|.*blank/.test(i.value) ? 'Opens in a new tab already' : 'Open in a new tab', i.value && !/\|\|/.test(i.value) ? i.value + '||blank' : i.value)], { cls: 'menu links' }); }, { icon: 'chevron-down', name: 'Link choices', cls: 'mini' }); check(); return h('div.linkf', h('div.crow', i, b), m);
}
function md(f, v, set) {
  const t = h('textarea', { rows: f.rows || 5, 'aria-label': f.label }); t.value = v ?? ''; t.oninput = () => set(t.value);
  const wrap = (a, b = a) => { const s = t.selectionStart, e = t.selectionEnd, x = t.value.slice(s, e) || 'text'; t.setRangeText(a + x + b, s, e, 'end'); t.focus(); t.setSelectionRange(s + a.length, s + a.length + x.length); set(t.value); }; const B = (l, a, b, n) => h('button', { type: 'button', title: n, 'aria-label': n, onmousedown: (e) => e.preventDefault(), onclick: () => wrap(a, b) }, l);
  t.onkeydown = (e) => { if ((e.metaKey || e.ctrlKey) && !e.altKey) { const k = { b: ['**'], i: ['*'], u: ['__'], k: ['[', '](https://)'] }[e.key.toLowerCase()]; if (k) { e.preventDefault(); wrap(...k); } } };
  t.dataset.main = f.k === 'text' ? '1' : ''; return h('div.mdf', h('div.mdb', B(h('b', 'B'), '**', '**', 'Bold'), B(h('i', 'I'), '*', '*', 'Italic'), B(h('u', 'U'), '__', '__', 'Underline'), B(h('s', 'S'), '~~', '~~', 'Strikethrough'), B(h('mark', 'H'), '==', '==', 'Highlight'), B(ic('link'), '[', '](https://)', 'Link'), B(h('span.dotc'), '[', ']{@3}', 'Color'), B(ic('eye'), '||', '||', 'Hidden until pressed')), t);
}
function items(f, v, set, cx) {
  let list = clone(v || []), openAt = -1; const w = h('div.items'); const emit = () => set(clone(list)); const nameOf = (i, n) => i.label || i.cap || i.alt || (i.icon && ICONS[i.icon]?.t) || `${f.one[0].toUpperCase() + f.one.slice(1)} ${n + 1}`; const imgKey = f.fields.find((x) => x.t === 'image' && x.k === 'src')?.k;
  const draw = () => { w.replaceChildren(...list.map((it, n) => { const vals = { ...defaults(f.fields), ...it }; const head = h('button.ih', { type: 'button', 'aria-expanded': openAt === n ? 'true' : 'false', onclick: () => { openAt = openAt === n ? -1 : n; draw(); } }, imgKey && A.urlFor(vals[imgKey]) ? h('img', { src: A.urlFor(vals[imgKey]), alt: '' }) : vals.icon && ICONS[vals.icon] ? h('span.ico', { svg: icon(vals.icon, '') }) : null, h('span', nameOf(it, n)));
      const mv = (d) => { const [x] = list.splice(n, 1); list.splice(n + d, 0, x); openAt = -1; emit(); draw(); w.children[n + d]?.querySelector('.ih').focus(); };
      return h('div.item' + (openAt === n ? '.open' : ''), h('div.ir', head, btn('', () => mv(-1), { icon: 'up', name: 'Move up', cls: 'mini', disabled: n === 0 }), btn('', () => mv(1), { icon: 'down', name: 'Move down', cls: 'mini', disabled: n === list.length - 1 }), btn('', () => { list.splice(n + 1, 0, clone(it)); emit(); draw(); }, { icon: 'copy', name: 'Duplicate', cls: 'mini' }), btn('', () => { list.splice(n, 1); openAt = -1; emit(); draw(); }, { icon: 'trash-2', name: 'Remove', cls: 'mini' })), openAt === n ? form(f.fields, () => ({ ...defaults(f.fields), ...list[n] }), (k, x) => { const key = (l) => slug(l).replace(/-/g, '_'); if (f.one === 'field' && k === 'label' && (!list[n].key || list[n].key === key(list[n].label))) list[n].key = key(x); list[n][k] = x; emit(); head.lastChild.textContent = nameOf(list[n], n); }, cx).el : null); }),
    h('div.row', btn(`Add ${f.one}`, () => { const last = list.at(-1); const x = imgKey ? { [imgKey]: '' } : f.one === 'field' ? { label: 'New field', key: 'field_' + (list.length + 1), type: 'text' } : last ? clone(last) : {}; list.push(x); openAt = list.length - 1; emit(); draw(); }, { icon: 'plus', cls: 'sm' }), imgKey ? btn('Upload several', async () => { const r = await importImages(await pickFiles('image/*', true)); if (r.length) { list.push(...r.map((x) => ({ [imgKey]: x }))); emit(); draw(); } }, { icon: 'upload', cls: 'sm' }) : null)); };
  if (imgKey) { w.ondragover = (e) => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); }; w.ondrop = async (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); const r = await importImages([...e.dataTransfer.files]); list.push(...r.map((x) => ({ [imgKey]: x }))); emit(); draw(); }; } draw(); return w;
}
function images(f, v, set, cx) { let l = [...(v || [])]; const w = h('div.many'); const draw = () => w.replaceChildren(...l.map((r, i) => h('button', { type: 'button', title: 'Remove', 'aria-label': `Remove picture ${i + 1}`, onclick: () => { l.splice(i, 1); set([...l]); draw(); } }, h('img', { src: A.urlFor(r), alt: '' }))), btn('Add images', async () => { l.push(...await importImages(await pickFiles('image/*', true))); set([...l]); draw(); }, { cls: 'sm', icon: 'plus' })); draw(); return w; }
const COLS = [[100], [50, 50], [33, 67], [67, 33], [33, 33, 33], [25, 50, 25], [25, 25, 25, 25], [20, 20, 20, 20, 20], [16, 16, 16, 16, 16, 16]];
function cols(f, v, set) { let cur = [...v]; const w = h('div.colsf'); const draw = () => w.replaceChildren(h('div.cpre', COLS.map((c) => h('button', { type: 'button', 'aria-label': `${c.length} column${c.length > 1 ? 's' : ''}, ${c.join(' ')}`, 'aria-pressed': String(c) === String(cur) ? 'true' : 'false', onclick: () => { cur = [...c]; set([...c]); draw(); } }, c.map((n) => h('i', { style: { flex: n } }))))), cur.length > 1 ? h('div.cw', cur.map((n, i) => h('input', { type: 'number', min: 5, max: 100, value: n, 'aria-label': `Column ${i + 1} share`, oninput: (e) => { const x = Math.min(100, Math.max(5, +e.target.value || 5)); cur[i] = x; set([...cur]); } }))) : ''); draw(); return w; }

export function control(f, v, set, cx) {
  switch (f.t) {
    case 'color': return colorField(f, v, set, cx); case 'num': return numField(f, v, set); case 'image': return imageField(f, v, set, cx); case 'images': return images(f, v, set, cx); case 'video': return fileField(f, v, set, 'video'); case 'audio': return fileField(f, v, set, 'audio');
    case 'icon': return iconField(f, v, set); case 'font': return fontField(f, v, set, cx); case 'link': return linkField(f, v, set, cx); case 'md': return md(f, v, set); case 'items': return items(f, v, set, cx); case 'cols': return cols(f, v, set);
    case 'sel': { const s = h('select', { 'aria-label': f.label, onchange: () => set(s.value) }, f.opts.map(([a, b]) => h('option', { value: a }, b))); s.value = v ?? ''; s._set = (x) => { s.value = x; }; return s; }
    case 'seg': { const w = h('div.seg', { role: 'group', 'aria-label': f.label }, f.opts.map(([a, b]) => h('button', { type: 'button', 'data-v': a, onclick: () => { set(a); w._set(a); } }, b))); w._set = (x) => { for (const b of w.children) b.setAttribute('aria-pressed', b.dataset.v === (x ?? '') ? 'true' : 'false'); }; w._set(v); return w; }
    case 'bool': { const i = h('input', { type: 'checkbox', checked: !!v, onchange: () => set(i.checked), 'aria-label': f.label }); i._set = (x) => { i.checked = !!x; }; return h('span.tog', i, h('i')); }
    case 'area': case 'code': { const t = h('textarea' + (f.t === 'code' ? '.code' : ''), { rows: f.t === 'code' ? 6 : 4, spellcheck: f.t === 'code' ? 'false' : 'true', 'aria-label': f.label }); t.value = v ?? ''; t.oninput = () => set(t.value); if (f.t === 'code') t.onkeydown = (e) => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); t.setRangeText('  ', t.selectionStart, t.selectionEnd, 'end'); set(t.value); } }; return t; }
    case 'datetime': return h('input', { type: 'datetime-local', value: v || '', 'aria-label': f.label, oninput: (e) => set(e.target.value) });
    case 'name': { const i = h('input', { type: 'text', value: v || '', 'aria-label': f.label, spellcheck: 'false', onchange: () => { const x = slug(i.value) || 'section'; i.value = x; set(x); } }); return i; }
    default: { const i = h('input', { type: 'text', value: v ?? '', 'aria-label': f.label, oninput: () => set(i.value) }); return i; }
  }
}
/** Builds a form from field descriptions. o.phone = { has(k), reset(k) } marks values changed for phones. */
export function form(fields, vals, change, cx, o = {}) {
  const root = h('div.form'), rows = []; let group = root;
  for (const f of fields) {
    if (f.head) { const g = h('details.grp', { open: o.open === undefined || o.open(f.head) }, h('summary', f.head)); g.ontoggle = () => o.toggle?.(f.head, g.open); group = h('div.gb'); g.append(group); root.append(g); rows.push({ g, f: null }); continue; }
    const row = h('div.f.f-' + f.t, { 'data-k': f.k }); const lab = h('span.lab', f.label); const c = control(f, vals()[f.k], (v) => { change(f.k, v, f); refresh(f.k); }, cx); let auto;
    if (o.phone) { auto = btn('', () => { o.phone.reset(f.k); c._set?.(vals()[f.k]); refresh(); }, { cls: 'auto', name: `Use the automatic ${f.label.toLowerCase()} on phones` }); auto.textContent = 'Auto'; lab.append(auto); }
    row.append(lab, c); if (f.help) row.append(h('small.help', f.help)); group.append(row); rows.push({ row, f, auto, g2: group });
  }
  const refresh = () => { const v = vals(); for (const r of rows) if (r.f) { r.row.hidden = !!(r.f.when && !r.f.when(v)); if (r.auto) r.auto.hidden = !o.phone.has(r.f.k); } for (const r of rows) if (r.g) r.g.hidden = ![...r.g.querySelectorAll('.f')].some((x) => !x.hidden); }; refresh(); return { el: root, refresh };
}
export const namesOf = (site) => { const S = sections(site.els), out = S.sections.map((s) => s.name); walk(site.els, (e) => { if (e.t === 'control' && e.p.kind === 'scroll') out.push(e.p.name); }); return [...new Set(out)]; };
