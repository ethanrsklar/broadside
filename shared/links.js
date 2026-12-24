import { esc } from './util.js';
const REL = ['nofollow', 'noopener', 'noreferrer', 'me', 'license', 'terms', 'privacy'];
const REL_OUT = { terms: 'terms-of-service', privacy: 'privacy-policy' };
export const splitFlags = (u) => { const i = String(u || '').lastIndexOf('||'); return i < 0 ? [String(u || '').trim(), []] : [u.slice(0, i).trim(), u.slice(i + 2).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)]; };
/** Turns what someone typed into { href, act, arg, flags, kind }. Script URLs are never produced. */
export function parseLink(input) {
  const [u, flags] = splitFlags(input);
  if (!u) return { kind: 'none', flags };
  let m;
  if ((m = u.match(/^(browser|section|scrollpoint):([a-z]+)$/i))) {
    const ok = { browser: ['back', 'forward', 'top', 'print', 'none'], section: ['next', 'previous', 'first', 'last'], scrollpoint: ['next', 'previous', 'first', 'last'] };
    const k = m[1].toLowerCase(), a = m[2].toLowerCase();
    return ok[k].includes(a) ? { kind: k, href: '#', act: k + ':' + a, flags } : { kind: 'bad', flags };
  }
  if ((m = u.match(/^(copy|clipboard):([\s\S]*)$/i))) { let t = m[2]; try { t = decodeURIComponent(t); } catch { /* keep as typed */ } return { kind: 'copy', href: '#', act: m[1].toLowerCase(), arg: t, flags }; }
  if ((m = u.match(/^file:(.+)$/i))) { const n = m[1].replace(/^\/+/, ''); return n.split('/').includes('..') ? { kind: 'bad', flags } : { kind: 'file', href: n.split('/').map(encodeURIComponent).join('/'), name: n, flags }; }
  if (u[0] === '#') return { kind: 'hash', href: '#' + u.slice(1).replace(/[^\w-]/g, ''), name: u.slice(1), flags };
  if ((m = u.match(/^(mailto|tel|sms|skype|facetime|whatsapp|geo|webcal|xmpp|matrix|signal|tg):/i))) return { kind: m[1].toLowerCase(), href: u, flags };
  if (/^https?:\/\//i.test(u)) return { kind: 'site', href: u, flags };
  if (/^\{\{/.test(u)) return { kind: 'var', href: u, flags };
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(u)) return { kind: 'bad', flags };
  if (/^\/\//.test(u)) return { kind: 'site', href: 'https:' + u, flags };
  if (/^(\/|\.\/|\?)/.test(u)) return { kind: 'path', href: u, flags };
  if (/^[^\s@/]+@[^\s@/]+\.[a-z]{2,}$/i.test(u)) return { kind: 'mailto', href: 'mailto:' + u, flags };
  if (/^[\w-]+(\.[\w-]+)*\.[a-z]{2,}(:\d+)?([/?#]|$)/i.test(u)) return { kind: 'site', href: 'https://' + u, flags };
  return { kind: 'path', href: u, flags };
}
export function linkAttrs(input, ctx = {}) {
  const l = parseLink(input);
  if (l.kind === 'none' || l.kind === 'bad') return '';
  let out = '', href = l.href;
  if (/\{\{/.test(href)) out += ` data-vhref="${esc(href)}"`, href = href.replace(/\{\{[^|}]*(?:\|([^}]*))?\}\}/g, (_, f) => encodeURIComponent(f || '')) || '#';
  if (l.kind === 'file' && ctx.fileUrl) href = ctx.fileUrl(l.name) || href;
  out = ` href="${esc(href)}"` + out;
  if (l.act) out += ` data-act="${esc(l.act)}"`; if (l.arg !== undefined) out += ` data-arg="${esc(l.arg)}"`;
  const rel = l.flags.filter((f) => REL.includes(f)).map((f) => REL_OUT[f] || f);
  if (l.flags.includes('blank') && !l.act) { out += ' target="_blank"'; if (!rel.includes('noopener')) rel.push('noopener'); }
  const hl = l.flags.find((f) => /^hreflang=[a-z-]+$/.test(f)); if (hl) out += ` hreflang="${hl.slice(9)}"`;
  if (rel.length) out += ` rel="${rel.join(' ')}"`;
  return out;
}
