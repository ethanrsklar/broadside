import { home, templates, about } from './home.js';
import { editor } from './editor.js';
const root = document.getElementById('app'); let leave = null, n = 0;
const nav = (h) => { if (location.hash === h) route(); else location.hash = h; };
async function route() {
  const my = ++n; try { await leave?.(); } catch (e) { console.error(e); } leave = null; if (my !== n) return; const [, page, id] = location.hash.split('/'); window.scrollTo(0, 0); for (const d of document.querySelectorAll('dialog[open]')) d.close();
  try { const f = page === 'edit' && id ? await editor(root, id, nav) : page === 'new' ? await templates(root, nav) : page === 'about' ? about(root, nav) : await home(root, nav); if (my === n) leave = f; else await f?.(); }
  catch (e) { console.error(e); root.className = 'hp'; const p = document.createElement('p'); p.className = 'crash'; p.textContent = /indexedDB|storage|InvalidState|Security/i.test(`${e.name} ${e.message}`) ? 'Broadside keeps your sites in this browser, and the browser is blocking storage. Private windows often do this. Open Broadside in a normal window.' : 'Something went wrong while opening this page. Reload to try again. Your saved sites are not affected.'; root.replaceChildren(p); }
}
addEventListener('hashchange', route); addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => e.preventDefault()); navigator.storage?.persist?.().catch(() => {}); route();
