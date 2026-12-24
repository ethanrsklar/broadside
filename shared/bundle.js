import { clone, esc } from './util.js';
import { page, refURL } from './render.js';
import { artSVG } from './art.js';
import { assetsOf } from './schema.js';
import { lock, gate } from './lock.js';
const enc = (s) => new TextEncoder().encode(s);
export const fnv = (s) => { let h = 2166136261, g = 5381; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 16777619); g = (Math.imul(g, 33) ^ s.charCodeAt(i)) | 0; } return (h >>> 0).toString(16).padStart(8, '0') + (g >>> 0).toString(16).padStart(8, '0'); };
export const PROJECT = 'broadside-site.json', MANIFEST = 'broadside-files.json';
const RESERVED = new Set(['index.html', '404.html', 'site.css', 'site.js', 'cname', '.nojekyll', '_redirects', PROJECT, MANIFEST]);
export const okPath = (n) => typeof n === 'string' && n.length < 200 && /^[\w. ()+@-]+(\/[\w. ()+@-]+)*$/.test(n) && !n.split('/').some((p) => /^\.+$/.test(p) || p === '.git') && !RESERVED.has(n.toLowerCase()) && !/^(assets|fonts|\.github)\//i.test(n);
export const cleanDomain = (d) => { d = String(d || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, ''); return /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(d) ? d : ''; };
/**
 * Every file of the finished site, as a Map from path to bytes.
 * io: { asset(ref) -> Uint8Array | null, own(path) -> Uint8Array } own reads files that ship with Broadside.
 */
export async function bundle(site, io, o = {}) {
  const out = new Map(), missing = []; const put = (p, b) => out.set(p, typeof b === 'string' ? enc(b) : b);
  const domain = cleanDomain(site.pub.domain), base = domain ? `https://${domain}/` : o.base || (/^https?:\/\//.test(site.set.url) ? site.set.url.replace(/\/*$/, '/') : '');
  for (const ref of assetsOf(site)) { const b = await io.asset(ref); if (b) put('assets/' + ref.slice(6), b); else missing.push(ref); }
  const plainURL = refURL(site, (r) => (out.has('assets/' + r.slice(6)) ? 'assets/' + r.slice(6) : ''));
  const url = (r) => { if (r?.startsWith('art:')) { const s = artSVG(r); if (!s) return ''; const p = `assets/art-${fnv(r)}.svg`; put(p, s); return p; } return plainURL(r); };
  const [baseCSS, js] = [new TextDecoder().decode(await io.own('runtime/site.css')), await io.own('runtime/site.js')]; const locked = !!site.set.pass;
  const first = page(site, { url, fontURL: (f) => 'fonts/' + f, css: baseCSS, js: 'site.js', base, shareUrl: site.set.share ? url(site.set.share) : '' });
  const v = fnv(first.css).slice(0, 8), jv = fnv(new TextDecoder().decode(js)).slice(0, 8);
  const pg = page(site, { url, fontURL: (f) => 'fonts/' + f, css: baseCSS, js: 'site.js?v=' + jv, base, shareUrl: site.set.share ? url(site.set.share) : '', cssHref: locked ? '' : 'site.css?v=' + v });
  if (!locked) put('site.css', pg.css); put('site.js', js);
  put('index.html', locked ? gate(site, await lock(pg.html, site.set.pass, o.rounds)) : pg.html);
  for (const f of pg.fontFiles) { put(f, await io.own(f)); const l = f.replace(/(-\d+)?\.woff2$/, '-LICENSE.txt'); put(l, await io.own(l)); }
  const c = site.colors;
  put('404.html', `<!DOCTYPE html><html lang="${esc(site.set.lang || 'en')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;background:${c[1]};color:${c[0]};font:1.1rem/1.5 system-ui,sans-serif;padding:2rem}h1{font-size:clamp(4rem,20vw,11rem);line-height:.9;margin:0;color:${c[2]}}a{color:inherit;font-weight:600}</style></head><body><h1>404</h1><p>There is no page at this address.</p><p><a href="${esc(base || './')}">Go to ${esc(site.set.title || site.name)}</a></p></body></html>\n`);
  const red = [];
  for (const r of site.set.redirects) {
    const from = r.from.trim().replace(/^\/+|\/+$/g, ''), to = r.to.trim(); if (!okPath(from) || !to || /^(javascript|data|vbscript):/i.test(to)) continue; const depth = from.split('/').length - (/\.html?$/i.test(from) ? 1 : 0);
    const go = to[0] === '#' ? '../'.repeat(depth) + to : /^[\w-]+(\.[\w-]+)+(\/|$)/.test(to) ? 'https://' + to : to; const file = /\.html?$/i.test(from) ? from : from + '/index.html';
    put(file, `<!DOCTYPE html><meta charset="utf-8"><title>Moving on</title><meta name="robots" content="noindex"><link rel="canonical" href="${esc(go)}"><meta http-equiv="refresh" content="0;url=${esc(go)}"><p><a href="${esc(go)}">Continue</a></p>\n`); if (/^https?:\/\//.test(go) || to[0] === '#') red.push(`/${from} ${to[0] === '#' ? '/' + to : go} 302`);
  }
  if (red.length) put('_redirects', red.join('\n') + '\n');
  if (!site.set.files.some((f) => f.name === 'robots.txt')) put('robots.txt', site.set.noindex ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}sitemap.xml\n` : ''}`);
  if (base && !site.set.noindex) put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${esc(base)}</loc><lastmod>${new Date(site.edited).toISOString().slice(0, 10)}</lastmod></url></urlset>\n`);
  for (const f of site.set.files) { if (!okPath(f.name)) continue; if (typeof f.text === 'string') put(f.name, f.text); else if (f.src) { const b = await io.asset(f.src); if (b) put(f.name, b); } }
  if (domain) put('CNAME', domain + '\n'); put('.nojekyll', '');
  const keep = clone(site); delete keep.folder; delete keep.archived; keep.rev = 0; keep.pub = { repo: site.pub.repo, domain: site.pub.domain, url: '', at: 0, sha: '' }; const json = JSON.stringify(keep, null, 1);
  put(PROJECT, locked ? JSON.stringify(await lock(json, site.set.pass, o.rounds)) : json);
  put(MANIFEST, JSON.stringify({ app: 'broadside', files: [...out.keys(), MANIFEST].sort() }, null, 1));
  return { files: out, missing, base };
}
export const README = (name) => `${name}\n${'='.repeat(Math.min(60, name.length))}\n\nThis folder is a complete website made with Broadside.\n\nTo put it online, upload everything here to any web host, or drop the folder into\nGitHub Pages, Netlify, Cloudflare Pages or similar. The home page is index.html.\n\nTo keep editing, open Broadside, choose "Open a site" and pick this zip.\n`;
