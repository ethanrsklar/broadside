import { walk, sections } from './util.js';
import { content, look } from './schema.js';
import { parseLink } from './links.js';
import { videoEmbed, widgetFrame, fieldKey } from './render.js';
import { okPath } from './bundle.js';
import { domId } from './css.js';
/** Problems worth knowing about before publishing: { bad, text, id }. */
export function check(site) {
  const out = [], names = new Map(), ids = new Map(); const say = (bad, text, id) => out.push({ bad, text, id }); const S = sections(site.els);
  for (const s of S.sections) names.set(s.name, (names.get(s.name) || 0) + 1);
  walk(site.els, (e) => { if (e.t === 'control' && content(e).kind === 'scroll') { const n = content(e).name; names.set(n, (names.get(n) || 0) + 1); } });
  for (const [n, c] of names) if (c > 1) say(true, `Two sections or scroll points are called "${n}". Links only reach the first.`);
  for (const k of ['header', 'footer']) if (site.els.filter((e) => e.t === 'control' && content(e).kind === k).length > 1) say(true, `There is more than one ${k} marker. Only the first counts.`);
  let h1 = 0; const link = (u, e, what) => { const l = parseLink(u); if (l.kind === 'bad') say(true, `${what} has a link type that will not work.`, e.id); if (l.kind === 'hash' && l.name && !names.has(l.name)) say(true, `${what} links to #${l.name}, which does not exist.`, e.id); if (l.kind === 'file' && !site.set.files.some((f) => f.name === l.name)) say(true, `${what} links to a site file that is not there: ${l.name}.`, e.id); };
  walk(site.els, (e) => {
    const p = content(e), l = e.t === 'control' ? {} : look(site, e); if (e.t !== 'control') { const d = domId(e); if (ids.has(d) || names.has(d)) say(true, `The ID "${d}" is used twice.`, e.id); ids.set(d, 1); }
    if (e.t === 'text') { if (p.tag === 'h1') h1++; for (const m of p.text.matchAll(/\]\((#[\w-]+)\)/g)) link(m[1], e, 'Some text'); }
    if (p.items) p.items.forEach((i, n) => { if (i.url) link(i.url, e, i.label ? `"${i.label}"` : 'An item'); else if (e.t === 'buttons') say(false, `The button "${i.label || 'Button'}" has no link.`, e.id); if (['gallery', 'slideshow'].includes(e.t)) { if (!i.src) say(true, `Picture ${n + 1} is empty.`, e.id); else if (!i.alt) say(false, `Picture ${n + 1} has no description for screen readers.`, e.id); } });
    if (['image', 'container', 'timer', 'form'].includes(e.t) && p.url && (e.t !== 'form' || p.done === 'link')) link(p.url, e, `The ${e.t}`);
    if (e.t === 'image') { if (!p.src) say(true, 'An image is empty.', e.id); else if (!p.alt) say(false, 'An image has no description for screen readers.', e.id); }
    if (e.t === 'video' && (p.kind === 'link' ? !videoEmbed(p.url) : !p.file)) say(true, 'A video has nothing to play.', e.id);
    if (e.t === 'audio' && !p.file && !/^https:\/\//.test(p.url)) say(true, 'An audio player has nothing to play.', e.id);
    if (e.t === 'timer' && p.mode !== 'each' && !p.date) say(true, 'A timer has no date.', e.id);
    if (e.t === 'widget' && !(p.kind === 'stripe' ? /^buy_btn_/.test(p.id.trim()) && /^pk_/.test(p.key.trim()) : ['paypal', 'gumroad'].includes(p.kind) ? p.id.trim() : widgetFrame(p))) say(true, 'A widget is missing its link or ID.', e.id);
    if (e.t === 'embed' && p.kind === 'url' && !/^https:\/\//.test(p.url)) say(true, 'An embedded page needs an address that starts with https://.', e.id);
    if (JSON.stringify(e.p).match(/sk_(live|test)_\w+/)) say(true, 'This holds a secret Stripe key. Remove it, because everyone can read a published page.', e.id);
    if (e.t === 'form') { const need = { mail: p.mail, web3: p.key, spree: p.fid, kit: p.fid, buttondown: p.buser, mailchimp: p.act, url: p.act, js: p.js }[p.to]; if (!String(need || '').trim()) say(true, 'A form has nowhere to send its answers.', e.id); if (p.kind === 'pay' && !/^https:\/\//.test(p.pay)) say(true, 'A payment form has no payment link.', e.id); const ks = (p.items || []).map(fieldKey); if (new Set(ks).size !== ks.length) say(true, 'Two fields in a form have the same ID.', e.id); if (p.to === 'mail' && (p.items || []).some((i) => i.type === 'file')) say(true, 'A form that opens the visitor\'s email app cannot send files.', e.id); }
  });
  if (!h1) say(false, 'No text is marked Heading 1. Search engines look for one.'); if (h1 > 1) say(false, `${h1} texts are marked Heading 1. One is best.`);
  if (!site.set.desc) say(false, 'There is no description for search results. Add one in Site settings.');
  for (const f of site.set.files) if (!okPath(f.name)) say(true, `The site file name "${f.name}" cannot be used.`); for (const r of site.set.redirects) if (!okPath(r.from.trim().replace(/^\/+|\/+$/g, ''))) say(true, `The redirect from "${r.from}" cannot be used.`);
  return out.sort((a, b) => b.bad - a.bad);
}
