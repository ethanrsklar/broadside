import { h, ic } from './ui.js';
import { body } from '../shared/render.js';
import { siteCSS } from '../shared/css.js';
import { walk, find } from '../shared/util.js';
import { motion, content, PAGE_DEF, TYPES } from '../shared/schema.js';
import { urlFor, ownText } from './assets.js';
const EDIT = `html{scrollbar-width:thin}[hidden]{display:none!important}[data-e]{cursor:default}a,button,input,textarea,select{pointer-events:none}.t-links a,.btn{pointer-events:none}#ed :is(button){pointer-events:auto}
.mark{display:flex;gap:.6em;align-items:center;font:600 12px/1 ui-sans-serif,system-ui,sans-serif;color:#2b3bff;padding:9px 0;text-align:left;letter-spacing:0}.mark{background:#fff;padding:7px 9px;border-radius:4px;box-shadow:0 0 0 1px #2b3bff55}.mark::after{content:"";flex:1;border-top:1.5px dashed #2b3bff}
.ph-note{display:grid;place-items:center;min-height:4rem;height:100%;padding:1rem;border:1.5px dashed currentColor;opacity:.6;font:500 14px/1.4 ui-sans-serif,system-ui,sans-serif;letter-spacing:0;text-align:center;text-transform:none;width:100%}.vid .ph-note{position:absolute;inset:0;color:#fff}
[data-only]{opacity:.45}.hov{outline:1.5px solid #2b3bff88!important;outline-offset:3px}.sel{outline:2.5px solid #2b3bff!important;outline-offset:3px}.lift{opacity:.3!important}
.col.flow:empty,section.flow:empty{min-height:4.5rem;border:1.5px dashed #8b91a0;border-radius:4px}section[data-only-one]:empty{min-height:40vh}
#ed{position:absolute;inset:0;height:0;z-index:2147483000;font:600 12px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:0;text-transform:none}#tb{position:absolute;display:flex;background:#15171c;color:#fff;border-radius:6px;overflow:hidden;box-shadow:0 4px 16px #0005}#tb[hidden]{display:none}#tb span{padding:9px 11px;cursor:grab;white-space:nowrap;touch-action:none}#tb button{all:unset;cursor:pointer!important;width:30px;height:30px;display:grid;place-items:center}#tb button:hover{background:#2b3bff}#tb svg{width:15px;height:15px}
#dl{position:absolute;height:4px;background:#ffd84a;box-shadow:0 0 0 1.5px #15171c;border-radius:2px;pointer-events:none}#dl[hidden]{display:none}[contenteditable]{outline:2.5px solid #ffb800!important;cursor:text!important;white-space:pre-wrap;user-select:text!important}
body.drag,body.drag *{cursor:grabbing!important;user-select:none!important}`;
export class Canvas {
  constructor(cx) { this.cx = cx; this.frame = h('iframe.canvas', { title: 'Your page', tabindex: '-1' }); this.wrap = h('div.stagewrap', this.frame); this.ready = this.init(); new ResizeObserver(() => this.fit()).observe(this.wrap); }
  async init() {
    const base = await ownText('runtime/site.css'); await new Promise((ok) => { this.frame.onload = ok; this.frame.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="script-src 'none'; frame-src 'none'"></head><body><div id="root"></div><div id="ed"></div></body></html>`; });
    const d = this.d = this.frame.contentDocument; const st = (t) => { const s = d.createElement('style'); s.textContent = t; d.head.append(s); return s; }; st(base); this.css = st(''); st(EDIT); this.root = d.getElementById('root');
    const mk = (n, f, i) => { const b = d.createElement('button'); b.type = 'button'; b.title = n; b.setAttribute('aria-label', n); b.innerHTML = ic(i).innerHTML; b.addEventListener('click', (e) => { e.stopPropagation(); f(); }); return b; }; const c = this.cx;
    this.tb = d.createElement('div'); this.tb.id = 'tb'; this.tb.hidden = true; this.name = d.createElement('span'); this.name.title = 'Drag to move'; this.tb.append(this.name, mk('Move up', () => c.move(-1), 'up'), mk('Move down', () => c.move(1), 'down'), mk('Duplicate', () => c.clone(), 'copy'), mk('Delete', () => c.remove(), 'trash-2')); this.dl = d.createElement('div'); this.dl.id = 'dl'; this.dl.hidden = true; d.getElementById('ed').append(this.tb, this.dl); this.listen(); this.fit();
  }
  fit() { const W = this.wrap.clientWidth, H = this.wrap.clientHeight, f = this.frame; if (!W || !H) return; if (this.cx.view() === 'phone') { const s = Math.min(1, (H - 32) / 780); Object.assign(f.style, { width: '390px', height: '780px', transform: `translateX(-50%) scale(${s})`, left: '50%', top: '16px', transformOrigin: 'top center' }); f.classList.add('phone'); } else { const w = Math.max(W, 1200), s = W / w; Object.assign(f.style, { width: w + 'px', height: H / s + 'px', transform: `scale(${s})`, left: '0', top: '0', transformOrigin: '0 0' }); f.classList.remove('phone'); } this.place(); }
  draw() { if (!this.d) return; cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => this.now()); }
  now() {
    if (!this.d || this.editing) return; const site = this.cx.site(), y = this.d.defaultView.scrollY; this.css.textContent = siteCSS(site, urlFor, (f) => 'fonts/' + f).css;
    const html = body(site, { edit: true, url: urlFor }, this.cx.section()); if (html !== this.last) { this.root.innerHTML = html; this.last = html; } if (y) this.d.defaultView.scrollTo(0, y); this.mark();
  }
  el(id) { return id && this.d?.querySelector(`[data-e="${id}"]`); }
  mark() { for (const n of this.d.querySelectorAll('.sel')) n.classList.remove('sel'); const s = this.cx.selected(); this.el(s)?.classList.add('sel'); this.place(); }
  place() { if (!this.d) return; const s = this.cx.selected(), n = this.el(s); this.tb.hidden = !n || this.editing || this.dragging; if (this.tb.hidden) return; const r = n.getBoundingClientRect(), w = this.d.defaultView, H = find(this.cx.site(), s); this.name.textContent = H ? this.cx.nameOf(H.el) : ''; const t = r.top + w.scrollY; this.tb.style.top = (t > 42 ? t - 40 : t + 6) + 'px'; this.tb.style.left = Math.max(6, Math.min(w.innerWidth - this.tb.offsetWidth - 20, r.left + w.scrollX)) + 'px'; }
  reveal(id) { const n = this.el(id); if (!n) return; const r = n.getBoundingClientRect(); if (r.top < 0 || r.bottom > this.d.defaultView.innerHeight) n.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  listen() {
    const d = this.d, w = d.defaultView, c = this.cx; let down = null, hov = null; const at = (e) => (e.target.closest ? e.target.closest('[data-e]') : null);
    d.addEventListener('pointermove', (e) => { c.hover(at(e)?.dataset.e || null); const n = at(e); if (hov !== n) { hov?.classList.remove('hov'); hov = n; if (n && !this.dragging) n.classList.add('hov'); } if (down && !this.dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) this.start(down.id, e); if (this.dragging) this.over(e); });
    d.addEventListener('pointerleave', () => { hov?.classList.remove('hov'); hov = null; c.hover(null); });
    d.addEventListener('pointerdown', (e) => { window.dispatchEvent(new Event('canvasdown')); if (e.button || e.target.closest('#tb button') || e.target.isContentEditable) return; if (this.editing) this.editing.blur(); const id = e.target.closest('#tb') ? c.selected() : at(e)?.dataset.e; down = id ? { id, x: e.clientX, y: e.clientY } : null; if (e.pointerType !== 'touch') e.preventDefault(); w.focus(); });
    d.addEventListener('pointerup', () => { if (this.dragging) this.drop(); down = null; }); d.addEventListener('pointercancel', () => { this.stop(); down = null; });
    d.addEventListener('click', (e) => { e.preventDefault(); if (this.skip) { this.skip = false; return; } if (e.target.closest('#ed') || e.target.isContentEditable) return; const n = at(e); c.select(n ? n.dataset.e : e.target.closest('#page') ? 'page' : 'back'); });
    d.addEventListener('dblclick', (e) => { const n = at(e); if (n?.classList.contains('t-text')) this.write(n); }); d.addEventListener('submit', (e) => e.preventDefault()); d.addEventListener('dragstart', (e) => e.preventDefault());
    d.addEventListener('keydown', (e) => { if (this.editing) return; if (e.key === 'Escape' && this.dragging) { this.stop(); down = null; return; } c.key(e); }); w.addEventListener('resize', () => this.place()); d.addEventListener('load', () => this.place(), true);
    d.addEventListener('dragover', (e) => e.preventDefault()); d.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files.length) c.files([...e.dataTransfer.files]); });
  }
  /** Type straight on the page. The box shows the formatting marks, the same text as the panel. */
  write(n) {
    const id = n.dataset.e, el = find(this.cx.site(), id)?.el; if (!el) return; const t = n.firstElementChild; this.editing = t; this.tb.hidden = true; const before = content(el).text; while (n.children.length > 1) n.lastChild.remove(); t.textContent = before; t.contentEditable = 'plaintext-only'; if (t.contentEditable !== 'plaintext-only') t.contentEditable = 'true'; t.focus(); const s = this.d.getSelection(); s.selectAllChildren(t); s.collapseToEnd();
    let off = false; const key = (e) => { e.stopPropagation(); if (e.key === 'Escape') { off = true; t.blur(); } if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) t.blur(); }; const end = () => { const v = t.innerText.replace(/\u00a0/g, ' ').replace(/\n$/, ''); this.editing = null; this.last = ''; if (!off && v !== before) this.cx.setText(id, v); else this.now(); }; t.addEventListener('keydown', key); t.addEventListener('blur', end, { once: true });
  }
  start(id, e) { const el = find(this.cx.site(), id)?.el; if (!el) return; this.dragging = { id, el, to: null }; this.el(id)?.classList.add('lift'); this.d.body.classList.add('drag'); this.tb.hidden = true; const w = this.d.defaultView; this.y = e.clientY; const roll = () => { if (!this.dragging) return; const k = this.y < 60 ? -12 : this.y > w.innerHeight - 60 ? 12 : 0; if (k) w.scrollBy(0, k); requestAnimationFrame(roll); }; roll(); }
  over(e) {
    this.y = e.clientY; const d = this.d, D = this.dragging, mine = this.el(D.id), top = D.el.t === 'control' && content(D.el).kind !== 'scroll'; let zone = null; for (const n of d.elementsFromPoint(e.clientX, e.clientY)) { const z = n.closest('.flow'); if (!z || mine?.contains(z)) continue; if (top && z.dataset.col) continue; zone = z; break; }
    if (!zone) { const zs = [...d.querySelectorAll('header.flow,section.flow:not([hidden]),footer.flow')]; zone = zs.sort((a, b) => dist(a, e) - dist(b, e))[0]; } if (!zone) return;
    const ks = [...zone.children].filter((n) => n.dataset?.e && n !== mine); let i = ks.findIndex((n) => { const r = n.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; }); if (i < 0) i = ks.length; D.to = zone.dataset.col ? { col: zone.dataset.col, before: ks[i]?.dataset.e || null } : { before: ks[i]?.dataset.e || null, after: ks[i - 1]?.dataset.e || null, zone: zone.tagName, name: zone.dataset.name };
    const z = zone.getBoundingClientRect(), a = ks[i - 1]?.getBoundingClientRect(), b = ks[i]?.getBoundingClientRect(), y = a && b ? (a.bottom + b.top) / 2 : b ? b.top - 5 : a ? a.bottom + 5 : z.top + 8; this.dl.hidden = false; Object.assign(this.dl.style, { left: z.left + 'px', width: z.width + 'px', top: y + this.d.defaultView.scrollY - 2 + 'px' });
  }
  stop() { if (!this.dragging) return; this.el(this.dragging.id)?.classList.remove('lift'); this.dragging = null; this.dl.hidden = true; this.d.body.classList.remove('drag'); this.place(); }
  drop() { const D = this.dragging; this.skip = true; setTimeout(() => { this.skip = false; }, 50); this.stop(); if (D.to) this.cx.place(D.id, D.to); }
  /** Plays every animation once without leaving the editor. */
  play() {
    const site = this.cx.site(), d = this.d, root = d.documentElement, on = []; const pa = { ...PAGE_DEF.a, ...site.page.a }; const add = (n, fx, i = 0, del = 0) => { if (!n) return; n.setAttribute('data-a', fx); if (i) n.style.setProperty('--w', del + i * 0.09 + 's'); on.push(n); }; if (pa.fx) add(d.getElementById('page'), pa.fx);
    walk(site.els, (e) => { const a = motion(e); if (!a.fx || e.t === 'control') return; const n = this.el(e.id); const k = a.stag && n ? [...n.querySelectorAll(':scope>.cols>.col>.el,:scope>.btn,:scope>a,:scope>.i,:scope>.u,:scope>.set>figure,:scope>.li>li')] : []; if (k.length) k.forEach((x, i) => add(x, a.fx, i + 0.001, a.del)); else add(n, a.fx); }); if (!on.length) return false;
    root.classList.add('js'); d.body.offsetWidth; on.forEach((n) => n.classList.add('go')); this.last = ''; clearTimeout(this.pt); this.pt = setTimeout(() => { root.classList.remove('js'); this.now(); }, 6000); return true;
  }
}
const dist = (n, e) => { const r = n.getBoundingClientRect(); return e.clientY < r.top ? r.top - e.clientY : e.clientY > r.bottom ? e.clientY - r.bottom : 0; };
export const typeName = (t) => TYPES[t].name;
