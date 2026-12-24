import { esc, color } from './util.js';
import { linkAttrs } from './links.js';
const NAMES = 'black white red orange yellow green blue purple pink gray grey brown teal navy gold silver lime aqua cyan magenta maroon olive coral crimson indigo violet tomato salmon turquoise'.split(' ');
/** {{name|fallback}} becomes a span the page script fills in. Works on escaped or raw text. */
export const VAR = /\{\{\s*([A-Za-z_][\w.-]*)\s*(?:\|([^{}]*))?\}\}/g;
export const vars = (raw) => {
  let out = '', i = 0; const s = String(raw ?? '');
  for (const m of s.matchAll(VAR)) { out += esc(s.slice(i, m.index)) + `<span data-var="${esc(m[1])}" data-fb="${esc(m[2] || '')}">${esc(m[2] || '')}</span>`; i = m.index + m[0].length; }
  return out + esc(s.slice(i));
};
const PAIRS = [['***', '<strong><em>', '</em></strong>'], ['**', '<strong>', '</strong>'], ['__', '<u>', '</u>'], ['~~', '<s>', '</s>'], ['==', '<mark>', '</mark>'], ['||', '<span class="spoil" tabindex="0" role="button" aria-label="Hidden text, press to show">', '</span>'], ['*', '<em>', '</em>'], ['_', '<em>', '</em>'], ['~', '<sub>', '</sub>'], ['^', '<sup>', '</sup>']];
const unescaped = (s, tok, from) => { for (let i = from; i <= s.length - tok.length; i++) { if (s[i] === '\\') { i++; continue; } if (s.startsWith(tok, i)) return i; } return -1; };
export function inline(s, ctx = {}, depth = 0) {
  s = String(s ?? ''); let out = '', buf = '';
  const flush = () => { out += vars(buf); buf = ''; };
  for (let i = 0; i < s.length;) {
    const ch = s[i];
    if (ch === '\\' && i + 1 < s.length) { const n = s[i + 1]; if (n === 'n') { flush(); out += '<br>'; } else if (n === 's') buf += '\u00a0'; else if (/[A-Za-z0-9\s]/.test(n)) buf += ch + n; else buf += n; i += 2; continue; }
    if (ch === '\n') { flush(); out += '<br>'; i++; continue; }
    if (ch === '{' && s[i + 1] === '{') { const e = s.indexOf('}}', i); if (e > 0) { buf += s.slice(i, e + 2); i = e + 2; continue; } }
    if (ch === '`') { const e = s.indexOf('`', i + 1); if (e > i + 1) { flush(); out += `<code>${esc(s.slice(i + 1, e))}</code>`; i = e + 1; continue; } }
    if (depth < 8) {
      if (ch === '[') {
        const e = unescaped(s, ']', i + 1);
        if (e > i + 1) {
          const label = s.slice(i + 1, e);
          if (s[e + 1] === '(') { let d = 0, j = e + 1; for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')' && --d === 0) break; else if (s[j] === '\n') { j = s.length; } } if (j < s.length) { flush(); out += `<a${linkAttrs(s.slice(e + 2, j), ctx)}>${inline(label, ctx, depth + 1)}</a>`; i = j + 1; continue; } }
          const m = s.slice(e + 1).match(/^\{([#@]?[\w/]+)\}/);
          if (m) { const c = NAMES.includes(m[1].toLowerCase()) ? m[1].toLowerCase() : color(m[1]); if (c) { flush(); out += `<span style="color:${c}">${inline(label, ctx, depth + 1)}</span>`; i = e + 1 + m[0].length; continue; } }
        }
      }
      let hit = false;
      for (const [tok, a, b] of PAIRS) {
        if (!s.startsWith(tok, i)) continue;
        // snake_case and 2 * 3 stay as they are
        if ((tok === '_' || tok === '__') && /\w/.test(s[i - 1] || '')) continue;
        if (/\s/.test(s[i + tok.length] || ' ')) continue;
        let e = unescaped(s, tok, i + tok.length);
        while (e > 0 && tok.length === 1 && s[e + 1] === tok) e = unescaped(s, tok, e + 2);
        if (e <= i + tok.length || /\s/.test(s[e - 1]) || s.slice(i, e).includes('\n\n')) continue;
        if ((tok === '_' || tok === '__') && /\w/.test(s[e + tok.length] || '')) continue;
        flush(); out += a + inline(s.slice(i + tok.length, e), ctx, depth + 1) + b; i = e + tok.length; hit = true; break;
      }
      if (hit) continue;
    }
    buf += ch; i++;
  }
  flush(); return out;
}
export const paragraphs = (s) => String(s ?? '').replace(/\r\n?/g, '\n').split(/\n{2,}/).filter((x) => x.trim());
/** The words only, for descriptions and labels. */
export const plain = (s) => inline(s).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
