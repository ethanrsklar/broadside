import { esc, num, scriptJSON, sections, walk, color } from './util.js';
import { inline, paragraphs, plain, vars } from './markdown.js';
import { linkAttrs, parseLink } from './links.js';
import { ICONS } from './icons.js';
import { artSVG, svgData } from './art.js';
import { TYPES, PAGE_DEF, BACK_DEF, look, content, motion, itemDefaults } from './schema.js';
import { siteCSS, domId } from './css.js';
import { statsCode } from './stats.js';
export const icon = (name, cls = 'svg') => { const i = Object.hasOwn(ICONS, name || '') && ICONS[name]; return i ? (i.g === 'brand' ? `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${i.b}"/></svg>` : `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${i.b}</svg>`) : ''; };
const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
const cells = (s) => { const o = ['']; for (let i = 0; i < s.length; i++) { if (s[i] === '\\' && s[i + 1] === '|') { o[o.length - 1] += '|'; i++; } else if (s[i] === '|') o.push(''); else o[o.length - 1] += s[i]; } return o.map((c) => c.trim()); };
const https = (u) => (/^https:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '');
export function videoEmbed(u, o = {}) {
  let m; u = String(u || '').trim();
  if ((m = u.match(/^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/))) return `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0${o.auto ? '&autoplay=1&mute=1&playsinline=1' : ''}${o.loop ? `&loop=1&playlist=${m[1]}` : ''}`;
  if ((m = u.match(/^https?:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/|channels\/[\w-]+\/)?(\d+)(?:\/(\w+)|\?(?:.*&)?h=(\w+))?/))) return `https://player.vimeo.com/video/${m[1]}?dnt=1${m[2] || m[3] ? '&h=' + (m[2] || m[3]) : ''}${o.auto ? '&autoplay=1&muted=1' : ''}${o.loop ? '&loop=1' : ''}`;
  return '';
}
/** Address of the frame for a widget, or '' when the ID does not look right. */
export function widgetFrame(p) {
  const id = String(p.id || '').trim(); let m;
  const src = (id.match(/src=["']([^"']+)/) || [])[1]?.replace(/&amp;/g, '&') || id;
  switch (p.kind) {
    case 'typeform': return (m = id.match(/^(?:https:\/\/[\w.-]*typeform\.com\/to\/)?(\w{4,40})/)) ? `https://form.typeform.com/to/${m[1]}` : '';
    case 'calendly': return (m = id.match(/^(?:https:\/\/calendly\.com\/)?([\w-]+(?:\/[\w-]+)*)/)) && !/^https/.test(m[1]) ? `https://calendly.com/${m[1]}?hide_gdpr_banner=1` : '';
    case 'spotify': return (m = src.match(/open\.spotify\.com\/(?:intl-\w+\/)?(?:embed\/)?(track|album|playlist|artist|episode|show)\/(\w+)/) || src.match(/^spotify:(\w+):(\w+)/)) ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : '';
    case 'soundcloud': return /^https:\/\/w\.soundcloud\.com\/player\//.test(src) ? https(src) : /^https:\/\/(?:www\.|on\.)?soundcloud\.com\//.test(src) ? `https://w.soundcloud.com/player/?url=${encodeURIComponent(src)}&visual=true` : '';
    case 'bandcamp': return /^https:\/\/bandcamp\.com\/EmbeddedPlayer\//.test(src) ? https(src) : '';
    case 'map': return /^https:\/\/(www\.google\.com\/maps\/embed|www\.openstreetmap\.org\/export\/embed)/.test(src) ? https(src) : id && !/^https?:/.test(id) ? `https://maps.google.com/maps?q=${encodeURIComponent(id)}&output=embed` : '';
    case 'fb': return https(id) ? `https://www.facebook.com/plugins/like.php?href=${encodeURIComponent(id)}&layout=button_count&action=like&share=true` : '';
  }
  return '';
}
const note = (t) => `<div class="ph-note">${esc(t)}</div>`;

/** One element as HTML. cx = { site, edit, url, fileUrl } */
export function element(el, cx, top = true) {
  const p = content(el), l = look(cx.site, el), A = (u) => linkAttrs(u, cx), a = motion(el), ID = domId(el), X = el.x || {};
  const items = (p.items || []).map((i) => ({ ...itemDefaults(el.t), ...i }));
  let b = '', cls = '', tag = 'div', at = '';
  const pic = (src, alt, o = {}) => { const u = src && cx.url(src); return u ? `<img src="${esc(u)}" alt="${esc(alt || '')}"${o.eager ? '' : ' loading="lazy"'} decoding="async"${alt && /\{\{/.test(alt) ? ` data-valt="${esc(alt)}"` : ''}>` : cx.edit ? note('Choose an image') : ''; };
  switch (el.t) {
    case 'control':
      if (cx.edit) return `<div class="mark" data-e="${el.id}" id="${ID}"><b>${{ section: 'Section', scroll: 'Scroll point', header: 'End of header', footer: 'Start of footer' }[p.kind]}</b>${['section', 'scroll'].includes(p.kind) ? ' #' + esc(p.name) : ''}</div>`;
      return p.kind === 'scroll' ? `<div class="point" id="${esc(p.name)}" data-point></div>` : '';
    case 'text': {
      const T = p.tag; const ps = T === 'pre' ? [p.text] : paragraphs(p.text);
      b = T === 'p' ? ps.map((x) => `<p>${inline(x, cx)}</p>`).join('') : T === 'pre' ? `<pre>${vars(p.text)}</pre>` : `<${T}>${ps.map((x) => `<span class="pp">${inline(x, cx)}</span>`).join('')}</${T}>`;
      if (cx.edit && !p.text.trim()) b = note('Empty text'); break;
    }
    case 'image': { const im = pic(p.src, p.alt, { eager: top }); const h = l.hov ? ' h-' + l.hov : '';
      b = im && (p.url ? `<a class="pic${h}"${A(p.url)}>${im}</a>` : p.box ? `<button type="button" class="pic${h}" data-lb>${im}</button>` : `<div class="pic${h}">${im}</div>`) + (p.cap ? `<figcaption>${inline(p.cap, cx)}</figcaption>` : ''); tag = 'figure'; break; }
    case 'buttons': b = items.map((i) => { const ic = icon(i.icon); return `<a class="btn b-${l.bhov}${i.alt ? ' quiet' : ''}"${A(i.url) || ' href="#" data-act="browser:none"'}>${i.side === 'l' ? ic : ''}<span class="lb">${inline(i.label, {}, 7)}${i.sub ? `<small>${inline(i.sub, {}, 7)}</small>` : ''}</span>${i.side === 'r' ? ic : ''}</a>`; }).join(''); break;
    case 'links': tag = 'nav'; cls = 'u-' + (l.und || 'none'); b = items.map((i) => `<a${A(i.url)}>${inline(i.label, {}, 7)}</a>`).join(l.sep ? `<span class="sep" aria-hidden="true">${esc(l.sep)}</span>` : ''); if (items.length > 1) at = ' aria-label="Links"'; break;
    case 'icons': cls = 'i-set'; b = items.map((i) => { const u = i.custom && cx.url(i.custom); const g = u ? `<span class="svg"><img src="${esc(u)}" alt=""></span>` : icon(i.icon); const nm = i.label || ICONS[i.icon]?.t || ''; const st = l.brand && ICONS[i.icon]?.c ? ` style="color:${ICONS[i.icon].c}"` : ''; const T = i.url ? 'a' : 'span'; return `<${T} class="i i-${l.hov}"${i.url ? A(i.url) : ''}${l.names ? '' : i.url ? ` aria-label="${esc(nm)}" title="${esc(nm)}"` : ` role="img" aria-label="${esc(nm)}"`}><span class="ic"${st}>${g}</span>${l.names ? `<span>${vars(nm)}</span>` : ''}</${T}>`; }).join(''); break;
    case 'list': { const T = p.kind === 'num' ? 'ol' : 'ul'; const m = { disc: '•', dash: '–', num: '', icon: icon(p.icon) }[p.kind]; b = `<${T} class="li ${p.kind}" role="list">${lines(p.text).map((t) => `<li>${p.kind === 'none' ? '' : `<span class="m" aria-hidden="true">${m}</span>`}<span>${inline(t, cx)}</span></li>`).join('')}</${T}>`; break; }
    case 'table': { const r = lines(p.text).map(cells), n = Math.max(1, ...r.map((x) => x.length)); const row = (x, T, s = '') => `<tr>${Array.from({ length: n }, (_, i) => `<${T}${s}>${inline(x[i] || '', cx)}</${T}>`).join('')}</tr>`; const h = p.head && r.length ? r.shift() : null, f = p.foot && r.length > 1 ? r.pop() : null; b = `<table${p.last ? ' class="last"' : ''}>${h ? `<thead>${row(h, 'th', ' scope="col"')}</thead>` : ''}<tbody>${r.map((x) => row(x, 'td')).join('')}</tbody>${f ? `<tfoot>${row(f, 'td')}</tfoot>` : ''}</table>`; break; }
    case 'divider': b = `<i class="${p.kind}">${p.kind === 'stars' ? '✦✦✦' : ''}</i>`; at = p.kind === 'space' ? ' aria-hidden="true"' : ' role="separator"'; break;
    case 'container': if (top && l.reach) cls = 'reach-' + l.reach + (l.free ? ' free' : ''); b = `<div class="cols">${p.cols.map((_, i) => `<div class="col flow"${cx.edit ? ` data-col="${el.id}:${i}"` : ''}>${(el.c?.[i] || []).map((x) => element(x, cx, false)).join('')}</div>`).join('')}</div>${p.url && !cx.edit ? `<a class="hit"${A(p.url)}><span class="vh">${esc(p.label || 'Open')}</span></a>` : ''}`; break;
    case 'gallery': cls = 'c-' + (l.caps || 'none'); b = `<div class="set">${items.map((i) => { const im = pic(i.src, i.alt || (l.caps ? '' : plain(i.cap))), h = l.hov ? ' h-' + l.hov : ''; return `<figure>${i.url ? `<a class="pic${h}"${A(i.url)}${i.alt || i.cap ? '' : ' aria-label="Open link"'}>${im}</a>` : p.box ? `<button type="button" class="pic${h}" data-lb${i.alt ? '' : ' aria-label="Open picture"'}${i.cap ? ` data-cap="${esc(plain(i.cap))}"` : ''}>${im}</button>` : `<div class="pic${h}">${im}</div>`}${i.cap && l.caps ? `<figcaption>${inline(i.cap, cx)}</figcaption>` : ''}</figure>`; }).join('')}</div>`; break;
    case 'slideshow': b = `<div class="stage f-${p.fx}" role="group" aria-roledescription="carousel" aria-label="Slideshow" data-show='${esc(JSON.stringify({ auto: p.auto, every: num(p.every, 5, 1) }))}'>${items.map((i, n) => `<div class="sl${n ? '' : ' on'}" role="group" aria-label="${n + 1} of ${items.length}">${i.url ? `<a${A(i.url)}>${pic(i.src, i.alt)}</a>` : pic(i.src, i.alt)}${i.cap ? `<figcaption>${inline(i.cap, cx)}</figcaption>` : ''}</div>`).join('')}${p.arrows && items.length > 1 ? `<button type="button" class="pv" aria-label="Previous">${icon('chevron-left')}</button><button type="button" class="nx" aria-label="Next">${icon('chevron-right')}</button>` : ''}${p.dots && items.length > 1 ? `<div class="dots">${items.map((_, n) => `<button type="button" aria-label="Go to ${n + 1}"${n ? '' : ' aria-current="true"'}></button>`).join('')}</div>` : ''}</div>`; break;
    case 'video': { const nm = esc(p.title || 'Video');
      if (p.kind === 'link') { const u = videoEmbed(p.url, p); b = `<div class="vid">${u ? (cx.edit ? note((/youtube/.test(u) ? 'YouTube' : 'Vimeo') + ' video. Plays in Preview.') : `<iframe src="${esc(u)}" title="${nm}" loading="lazy" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`) : cx.edit ? note(p.url ? 'That is not a YouTube or Vimeo link' : 'Paste a YouTube or Vimeo link') : ''}</div>`; } else { const u = p.file && cx.url(p.file), po = p.poster && cx.url(p.poster); b = `<div class="vid">${u ? `<video src="${esc(u)}" title="${nm}" playsinline preload="metadata"${po ? ` poster="${esc(po)}"` : ''}${p.ctl || (!p.auto && !cx.edit) ? ' controls' : ''}${p.auto ? ' muted' + (cx.edit ? '' : ' autoplay') : ''}${p.loop ? ' loop' : ''}></video>` : cx.edit ? note('Choose a video') : ''}</div>`; } break; }
    case 'audio': { const u = p.file ? cx.url(p.file) : https(p.url), cv = p.cover && cx.url(p.cover); b = u || cx.edit ? `<div class="aud"${u ? ` data-src="${esc(u)}"` : ''}${p.loop ? ' data-loop' : ''}>${cv ? `<img class="cv" src="${esc(cv)}" alt="">` : ''}<button type="button" class="pl" aria-label="Play ${esc(p.title)}"><svg class="svg a" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg><svg class="svg b" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></button><div class="bd"><div>${vars(p.title)}</div>${p.by ? `<small>${vars(p.by)}</small>` : ''}<div class="rw"><span class="now">0:00</span><input type="range" min="0" max="1000" value="0" aria-label="Position"><span class="len">${u ? '-:--' : 'No file'}</span>${p.dl && u ? `<a href="${esc(u)}" download aria-label="Download">${icon('download')}</a>` : ''}</div></div></div>` : ''; break; }
    case 'timer': { const U = { dhms: 'dhms', dhm: 'dhm', dh: 'dh', d: 'd', hms: 'hms', ms: 'ms' }[p.units], nm = p.names.split(',').map((x) => x.trim()); at = ` role="timer" data-timer='${esc(JSON.stringify({ mode: p.mode, date: p.date, tz: cx.site.set.tz || 'UTC', mins: p.mins, done: p.done }))}'${p.done === 'link' ? ` data-go="${esc(p.url)}"` : ''}`; b = [...U].map((k) => `<div class="u" data-u="${k}"><b>00</b>${nm['dhms'.indexOf(k)] ? `<small>${esc(nm['dhms'.indexOf(k)])}</small>` : ''}</div>`).join('') + (p.done === 'text' ? `<div class="msg" hidden>${inline(p.msg, cx)}</div>` : ''); break; }
    case 'form': b = form(el, p, l, items, cx, ID); cls = l.inl ? 'inl' : ''; break;
    case 'embed': if (p.kind === 'url') { const u = https(p.url.replace(/\{\{[^|}]*(?:\|([^}]*))?\}\}/g, (_, f) => encodeURIComponent(f || ''))); b = cx.edit ? note(u ? 'Web page: ' + p.url : 'Add an address that starts with https://') : u ? `<iframe src="${esc(u)}"${/\{\{/.test(p.url) ? ` data-vsrc="${esc(p.url)}"` : ''} title="${esc(p.title || 'Embedded page')}" loading="lazy" style="height:${num(p.ht, 24)}rem" allow="fullscreen; clipboard-write; autoplay"></iframe>` : ''; if (cx.edit) at = ` style="min-height:${num(p.ht, 24)}rem;display:grid"`; } else if (cx.edit) b = note(p.where === 'here' ? (p.code.trim() ? 'Your code runs in Preview and on the finished page' : 'Add your code') : `Code in the page ${p.where === 'head' ? 'head' : 'end'}`); else if (p.where !== 'here') return ''; else b = p.code; break;
    case 'widget': { const u = widgetFrame(p), id = p.id.trim(); const go = (h) => `<a class="btn b-${l.bhov}${p.kind === 'gumroad' ? ' gumroad-button' : ''}" href="${esc(h)}">${inline(p.label, {}, 7)}</a>`;
      if (p.kind === 'paypal' || p.kind === 'gumroad') { const h = https(/^[A-Z0-9]{8,20}$/.test(id) && p.kind === 'paypal' ? 'https://www.paypal.com/ncp/payment/' + id : id); b = h ? go(h) : cx.edit ? note('Paste the link from ' + (p.kind === 'paypal' ? 'PayPal' : 'Gumroad')) : ''; } else if (p.kind === 'stripe') { const ok = /^buy_btn_\w+$/.test(id) && /^pk_(live|test)_\w+$/.test(p.key.trim()); b = ok && !cx.edit ? `<stripe-buy-button buy-button-id="${id}" publishable-key="${esc(p.key.trim())}"></stripe-buy-button>` : cx.edit ? note(ok ? 'Stripe buy button. Shows in Preview.' : 'Add a buy button ID (buy_btn_…) and publishable key (pk_…)') : ''; } else b = u ? (cx.edit ? note(p.kind + ' shows in Preview and on the finished page') : `<iframe src="${esc(u)}" title="${esc(p.kind === 'map' ? 'Map' : p.kind)}" loading="lazy" style="height:${p.kind === 'fb' ? 2 : num(p.ht, 24)}rem" allow="autoplay; encrypted-media; fullscreen; clipboard-write"></iframe>`) : cx.edit ? note('Paste the link or ID for this service') : ''; break; }
  }
  if (!cx.edit && b === '' && el.t !== 'container') return '';
  if (a.fx && !cx.edit) at += ` data-a="${a.fx}" data-on="${a.on}"${a.stag ? ' data-g' : ''}${a.again && a.on === 'view' ? ' data-again' : ''}`;
  const show = X.show === 'desk' ? ' only-desk' : X.show === 'phone' ? ' only-phone' : '';
  let extra = ''; if (!cx.edit) for (const line of lines(X.attrs)) { const m = line.match(/^([a-z][\w:.-]*)\s*(?:=\s*([\s\S]*))?$/i); if (m && !/^(id|class|style|data-a|data-on)$/i.test(m[1])) extra += ` ${m[1]}="${esc((m[2] || '').replace(/^["']|["']$/g, ''))}"`; }
  return `<${tag} id="${ID}" class="el t-${el.t}${cls ? ' ' + cls : ''}${cx.edit ? '' : show}${X.cls ? ' ' + esc(X.cls) : ''}"${cx.edit ? ` data-e="${el.id}"${X.show ? ` data-only="${X.show}"` : ''}` : ''}${at}${extra}>${b}</${tag}>`;
}
export const fieldKey = (f, n) => (f.key || f.label || 'field' + n).trim().replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '') || 'field' + n;
function form(el, p, l, items, cx, ID) {
  const ins = l.labels === 'in', hide = l.labels !== 'above';
  const fs = items.map((f, n) => {
    const k = fieldKey(f, n), id = `${ID}-${n}`, rq = f.req ? ' required' : '', star = f.req ? ' <span class="rq" aria-hidden="true">*</span>' : '', nm = ` name="${esc(k)}"`, ph = f.ph || (ins ? f.label + (f.req ? ' *' : '') : ''), P = ph ? ` placeholder="${esc(ph)}"` : '';
    if (f.type === 'hidden') return `<input type="hidden"${nm} value="${esc(f.ph.replace(/\{\{[^|}]*(?:\|([^}]*))?\}\}/g, '$1'))}"${/\{\{/.test(f.ph) ? ` data-vval="${esc(f.ph)}"` : ''}>`;
    const wrap = (h, L = true) => `<div class="fd${f.half ? ' half' : ''}">${L ? `<label for="${id}"${hide ? ' class="vh"' : ''}>${inline(f.label)}${star}</label>` : ''}${h}</div>`; const opts = lines(f.opts);
    const [lo, hi, st] = f.range.split(',').map((x) => x.trim()); const R = [['min', lo], ['max', hi], ['step', st]].filter((x) => x[1] && Number.isFinite(+x[1])).map((x) => ` ${x[0]}="${+x[1]}"`).join('');
    const auto = { email: ' autocomplete="email"', tel: ' autocomplete="tel"', url: ' autocomplete="url"' }[f.type] || (/^(full_?)?name$/i.test(k) ? ' autocomplete="name"' : '');
    switch (f.type) {
      case 'area': return wrap(`<textarea class="in" id="${id}"${nm}${P}${rq}></textarea>`);
      case 'select': return wrap(`<select class="in" id="${id}"${nm}${rq}><option value="">${esc(ph || 'Choose')}</option>${opts.map((o) => `<option>${esc(o)}</option>`).join('')}</select>`);
      case 'radio': case 'checks': return `<fieldset class="fd${f.half ? ' half' : ''}"${f.type === 'checks' && f.req ? ' data-need' : ''}><legend${hide && !ins ? ' class="vh"' : ''}>${inline(f.label)}${star}</legend>${opts.map((o) => `<label class="ck"><input type="${f.type === 'radio' ? 'radio' : 'checkbox'}"${nm} value="${esc(o)}"${f.type === 'radio' ? rq : ''}><span>${inline(o)}</span></label>`).join('')}</fieldset>`;
      case 'check': return wrap(`<label class="ck"><input type="checkbox"${nm} value="yes"${rq}><span>${inline(f.label, cx)}${star}</span></label>`, false);
      case 'range': return wrap(`<input class="rg" type="range" id="${id}"${nm}${R}>`);
      default: return wrap(`<input class="in" type="${f.type}" id="${id}"${nm}${P}${rq}${f.type === 'number' ? R : ''}${auto}>`);
    }
  }).join('');
  const cfg = { to: p.to, mail: p.mail, key: p.key.trim(), fid: p.fid.trim().replace(/^.*\//, '').replace(/[^\w-]/g, ''), buser: p.buser.trim().replace(/[^\w.-]/g, ''), act: https(p.act), fmt: p.fmt, pay: p.kind === 'pay' ? https(p.pay) : '', done: p.kind === 'pay' ? 'pay' : p.done, err: p.err, exp: p.exp, sub: cx.site.set.title || cx.site.name };
  return `<form class="fm" novalidate data-form='${esc(JSON.stringify(cfg))}'${p.done === 'link' ? ` data-go="${esc(p.url)}"` : ''}><div class="fs">${fs}<div class="hp" aria-hidden="true"><label>Leave this empty<input name="_gotcha" tabindex="-1" autocomplete="off"></label></div><div class="act"><button type="submit" class="btn b-${l.bhov}"><span class="lb">${esc(p.btn || 'Send')}</span></button></div><div class="st" role="status" aria-live="polite"></div></div><template>${paragraphs(p.msg).map((x) => `<p>${inline(x, cx)}</p>`).join('')}</template></form>`;
}
/** Everything inside <body> except scripts. only = section to show in the editor. */
export function body(site, cx, only = '') {
  const pp = { ...PAGE_DEF.p, ...site.page.p }, pa = { ...PAGE_DEF.a, ...site.page.a }, b = { ...BACK_DEF, ...site.back }; const S = sections(site.els); cx = { ...cx, site };
  const many = S.sections.length > 1 || S.sections[0].brk;
  let back = ''; if (b.kind === 'video' && b.vid) { const u = cx.url(b.vid), po = b.poster && cx.url(b.poster); if (u) back = `<video src="${esc(u)}"${po ? ` poster="${esc(po)}"` : ''} muted loop playsinline${cx.edit ? '' : ' autoplay'} tabindex="-1"></video>`; } if (b.kind === 'slides') back = b.imgs.map((r, i) => { const u = cx.url(r); return u ? `<img src="${esc(u)}" alt=""${i ? '' : ' class="on"'}>` : ''; }).join('');
  const run = (list) => list.map((e) => element(e, cx)).join('');
  const sec = S.sections.map((s, i) => { const p = s.brk ? content(s.brk) : {}; const hid = cx.edit ? only && only !== s.name : pp.flow === 'swap' && i > 0; return `<section${cx.edit ? ` data-name="${esc(s.name)}"` : ` id="${esc(s.name)}"`} class="flow" data-sec="${esc(s.name)}"${p.title ? ` data-title="${esc(p.title)}"` : ''}${p.nohead ? ' data-nohead' : ''}${p.nofoot ? ' data-nofoot' : ''}${hid ? ' hidden' : ''}${many ? '' : ' data-only-one'}>${s.brk && cx.edit ? element(s.brk, cx) : ''}${run(s.els)}</section>`; }).join('');
  const mk = (m) => (m && cx.edit ? element(m, cx) : '');
  return `${pp.bar && !cx.edit ? '<div id="prog"></div>' : ''}<div id="back" class="${b.kind === 'slides' ? 'slides' : ''}${b.kind === 'gradient' && b.move ? ' move' : ''}" aria-hidden="true"${b.kind === 'slides' ? ` data-every="${num(b.every, 6, 2)}"` : ''}>${back}</div><div id="wrap"><main id="page" class="${pp.flow}" data-flow="${pp.flow}" data-sfx="${pa.sec}"${pa.fx && !cx.edit ? ` data-a="${pa.fx}" data-on="load"` : ''}>${S.header.length || S.headerMark ? `<header id="head" class="flow">${run(S.header)}${mk(S.headerMark)}</header>` : ''}${sec}${S.footer.length || S.footerMark ? `<footer id="foot" class="flow">${mk(S.footerMark)}${run(S.footer)}</footer>` : ''}${site.set.credit && !cx.edit ? '<a class="credit" href="https://github.com/ethanrsklar/broadside">Made with Broadside</a>' : ''}</main></div>`;
}
/** Code typed by the site's owner, attached to elements by ID. */
function events(site) {
  const out = []; const add = (el, k, args) => { if (el.x?.[k]?.trim()) out.push(`Broadside.on(${scriptJSON(el.t === 'control' ? content(el).name : domId(el))},"${k}",function(${args}){${el.x[k].replace(/<\/(script)/gi, '<\\/$1')}\n});`); };
  walk(site.els, (el) => { for (const k of ['click', 'open', 'close']) add(el, k, 'event'); for (const k of ['submit', 'success', 'failure']) add(el, k, 'event'); if (el.t === 'form' && content(el).to === 'js') out.push(`Broadside.on(${scriptJSON(domId(el))},"send",function(data,form){${content(el).js.replace(/<\/(script)/gi, '<\\/$1')}\n});`); });
  return out;
}
export const refURL = (site, map) => (ref) => { if (!ref) return ''; if (ref.startsWith('art:')) { const s = artSVG(ref); return s ? svgData(s) : ''; } if (ref.startsWith('asset:')) return map(ref) || ''; return https(ref); };
/** The complete page. o = { url, fontURL, css, js (address) or jsText, fileUrl, base, version } */
export function page(site, o) {
  const s = site.set, st = siteCSS(site, o.url, o.fontURL), base = (o.base || s.url || '').replace(/\/*$/, '/'); const abs = (u) => (/^(https?:|data:)/.test(u) ? u : base.length > 1 ? base + u : u);
  const embeds = { head: '', end: '' }, need = new Set(); walk(site.els, (el) => { if (el.t === 'embed') { const p = content(el); if (p.kind === 'code' && p.where !== 'here') embeds[p.where] += p.code + '\n'; } if (el.t === 'widget') { const p = content(el); if (p.kind === 'stripe') need.add('https://js.stripe.com/v3/buy-button.js'); if (p.kind === 'gumroad') need.add('https://gumroad.com/js/gumroad.js'); } });
  const icon = s.icon && o.url(s.icon), share = s.share && o.shareUrl, title = s.title || site.name, ev = events(site);
  const T = { ...BACK_DEF, ...site.back };
  const css = o.css + st.css; const ev2 = ev.length ? `<script>\n${ev.map((x) => `try{${x}}catch(e){console.error(e)}`).join('\n')}\n</script>` : '';
  const html = `<!DOCTYPE html>
<html lang="${esc(s.lang || 'en')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
${s.desc ? `<meta name="description" content="${esc(s.desc)}">\n` : ''}${s.noindex ? '<meta name="robots" content="noindex">\n' : ''}${base.length > 1 ? `<link rel="canonical" href="${esc(base)}">\n<meta property="og:url" content="${esc(base)}">\n` : ''}<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
${s.desc ? `<meta property="og:description" content="${esc(s.desc)}">\n` : ''}${share ? `<meta property="og:image" content="${esc(abs(share))}">\n<meta name="twitter:card" content="summary_large_image">\n` : ''}<meta name="theme-color" content="${/^@/.test(T.c1) ? site.colors[T.c1[1] - 1] : esc(color(T.c1, '#ffffff'))}">
<meta name="generator" content="Broadside">
<link rel="icon" href="${esc(icon || svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="${site.colors[0]}"/><rect x="8" y="7" width="16" height="7" fill="${site.colors[3]}"/><path d="M8 18h16M8 22h16M8 26h9" stroke="${site.colors[1]}" stroke-width="2"/></svg>`))}">
<script>document.documentElement.classList.add('js')</script>
${o.cssHref ? `<link rel="stylesheet" href="${esc(o.cssHref)}">` : `<style>${css}</style>`}
${s.head}${embeds.head ? '\n' + embeds.head : ''}${statsCode(s.stats)}
</head>
<body>
${body(site, { url: o.url, fileUrl: o.fileUrl })}
${o.jsText ? `<script>${o.jsText.replace(/<\/script/gi, '<\\/script')}</script>` : `<script src="${esc(o.js)}" onerror="document.documentElement.classList.remove('js')"></script>`}
${ev2}
<script>window.Broadside&&Broadside.start()</script>
${[...need].map((u) => `<script async src="${u}"></script>`).join('\n')}
${embeds.end}${s.end}
</body>
</html>
`;
  return { html, css, fontFiles: st.fontFiles };
}
