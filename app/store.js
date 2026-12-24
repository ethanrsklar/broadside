// Everything the person makes stays in this browser, in IndexedDB.
let dbp;
const open = () => (dbp ||= new Promise((ok, no) => { const r = indexedDB.open('broadside', 1); r.onupgradeneeded = () => { for (const s of ['sites', 'assets', 'templates']) r.result.createObjectStore(s, { keyPath: 'id' }); }; r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => no(r.error); }));
const run = async (store, mode, fn) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction(store, mode); const q = fn(t.objectStore(store)); t.oncomplete = () => ok(q?.result); t.onabort = t.onerror = () => no(t.error || q?.error || new Error('Storage failed')); }); };
export const all = (s) => run(s, 'readonly', (x) => x.getAll());
export const get = (s, id) => run(s, 'readonly', (x) => x.get(id));
export const put = (s, v) => run(s, 'readwrite', (x) => x.put(v));
export const del = (s, id) => run(s, 'readwrite', (x) => x.delete(id));
/** Saves a site only if nobody else saved it since it was opened. */
export async function saveSite(site, known) {
  const db = await open(); return new Promise((ok, no) => { const t = db.transaction('sites', 'readwrite'), s = t.objectStore('sites'), g = s.get(site.id); let stale = false; g.onsuccess = () => { if (g.result && g.result.rev !== known) { stale = true; return; } s.put(site); }; t.oncomplete = () => (stale ? no(Object.assign(new Error('changed'), { stale: true })) : ok()); t.onabort = t.onerror = () => no(t.error || new Error('Storage failed')); });
}
