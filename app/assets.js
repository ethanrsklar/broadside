import * as store from './store.js';
import { refURL } from '../shared/render.js';
import { assetsOf } from '../shared/schema.js';
const urls = new Map();
export const MAX = 50 * 1048576;
const EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/avif': 'avif', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/flac': 'flac', 'audio/aac': 'aac', 'font/woff2': 'woff2', 'font/woff': 'woff', 'font/ttf': 'ttf', 'font/otf': 'otf', 'application/pdf': 'pdf' };
export const typeOf = (n) => Object.keys(EXT).find((k) => EXT[k] === n.split('.').pop().toLowerCase()) || 'application/octet-stream';
const digest = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 10).map((x) => x.toString(16).padStart(2, '0')).join('');
/** Puts bytes in the library and returns their reference. The same file is only kept once. */
export async function add(blob, name, exact) {
  const type = blob.type || typeOf(name || ''), buf = await blob.arrayBuffer(); const ext = EXT[type] || (/\.(\w{1,8})$/.exec(name || '')?.[1] || 'bin').toLowerCase(); const id = exact || `${await digest(buf)}.${ext}`;
  if (!(await store.get('assets', id))) await store.put('assets', { id, name: name || id, blob: new Blob([buf], { type }), size: buf.byteLength, at: Date.now() });
  await load('asset:' + id); return 'asset:' + id;
}
/** Photos are scaled to 2560 px and saved as WebP, which also drops camera and location data. */
export async function addImage(file, max = 2560) {
  if (file.size > MAX) throw new Error(`${file.name} is over 50 MB.`);
  const t = file.type || typeOf(file.name); if (!/^image\//.test(t)) throw new Error(`${file.name} is not an image.`);
  if (/svg|gif|icon/.test(t)) return add(file, file.name);
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error(`${file.name} could not be read. Save it as a JPG or PNG and try again.`); }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  let out = await new Promise((r) => c.toBlob(r, 'image/webp', 0.86)); if (!out) throw new Error('This browser could not prepare that image.');
  if (out.type !== 'image/webp') out = await new Promise((r) => (t === 'image/png' ? c.toBlob(r, 'image/png') : c.toBlob(r, 'image/jpeg', 0.88)));
  return add(out, file.name.replace(/\.\w+$/, '') + '.' + EXT[out.type]);
}
export async function addFile(file, kind) { if (file.size > MAX) throw new Error(`${file.name} is over 50 MB. Upload long videos to YouTube or Vimeo and use the link.`); const t = file.type || typeOf(file.name); if (kind && !t.startsWith(kind + '/')) throw new Error(`${file.name} is not ${kind === 'audio' ? 'an audio' : 'a ' + kind} file.`); return add(file, file.name); }
export async function load(ref) { if (urls.has(ref)) return urls.get(ref); const a = await store.get('assets', ref.slice(6)); if (!a) return ''; const u = URL.createObjectURL(a.blob); urls.set(ref, u); return u; }
export const loadAll = (site) => Promise.all([...assetsOf(site)].map(load));
export const urlFor = (ref) => refURL(null, (r) => urls.get(r) || '')(ref);
export async function bytes(ref) { const a = await store.get('assets', ref.slice(6)); return a ? new Uint8Array(await a.blob.arrayBuffer()) : null; }
export async function dataURL(ref) { const a = await store.get('assets', ref.slice(6)); return a ? new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(a.blob); }) : ''; }
/** Removes files that no site or saved template uses any more. */
export async function sweep() { const used = new Set(); for (const s of ['sites', 'templates']) for (const x of await store.all(s)) for (const r of assetsOf(x)) used.add(r.slice(6)); const old = Date.now() - 864e5; for (const a of await store.all('assets')) if (!used.has(a.id) && a.at < old) await store.del('assets', a.id); }
const ownCache = new Map();
export const own = (p) => { if (!ownCache.has(p)) ownCache.set(p, fetch(new URL('../' + p, import.meta.url)).then(async (r) => { if (!r.ok) throw new Error(`Could not load ${p}.`); return new Uint8Array(await r.arrayBuffer()); }).catch((e) => { ownCache.delete(p); throw e; })); return ownCache.get(p); };
export const ownText = async (p) => new TextDecoder().decode(await own(p));
