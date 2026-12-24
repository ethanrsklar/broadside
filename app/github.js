import { MANIFEST } from '../shared/bundle.js';
const API = 'https://api.github.com';
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const un64 = (s) => Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0));
export async function blobSHA(u) { const h = new TextEncoder().encode(`blob ${u.length}\0`), a = new Uint8Array(h.length + u.length); a.set(h); a.set(u, h.length); return [...new Uint8Array(await crypto.subtle.digest('SHA-1', a))].map((x) => x.toString(16).padStart(2, '0')).join(''); }
export const parseRepo = (s) => { const m = String(s || '').trim().replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\.git$|\/+$/g, '').match(/^([\w-]{1,39})\/([\w.-]{1,100})$/); return m ? { owner: m[1], repo: m[2] } : null; };
export const pagesURL = (o, r) => (r.toLowerCase() === `${o.toLowerCase()}.github.io` ? `https://${o.toLowerCase()}.github.io/` : `https://${o.toLowerCase()}.github.io/${r}/`);
class GH extends Error { constructor(m, status) { super(m); this.status = status; } }
export function client(token, fetcher = (...a) => fetch(...a)) {
  return async (method, path, body, ok404) => {
    let r; try { r = await fetcher(API + path, { method, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }); } catch { throw new GH('GitHub could not be reached. Check your connection and try again.', 0); }
    if (ok404 && (r.status === 404 || r.status === 409)) return null;
    const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
    if (!r.ok) { const why = r.status === 401 ? 'GitHub did not accept that access key. It may have expired.' : r.status === 403 && /rate limit/i.test(j.message || '') ? 'GitHub is limiting requests right now. Try again in a few minutes.' : r.status === 403 ? 'That access key does not have permission for this. It needs Contents and Pages set to Read and write.' : r.status === 404 ? 'GitHub cannot find that repository with this key.' : `GitHub said: ${j.message || r.status}`; throw new GH(why, r.status); }
    return j;
  };
}
const HARMLESS = /^(readme(\.\w+)?|license(\.\w+)?|\.gitignore|\.gitattributes|\.nojekyll)$/i;
/** Sends the finished files as one commit. Only changed files are uploaded, and only Broadside's own old files are removed. */
export async function publish({ token, owner, repo, files, name, lastSha, force, say = () => {}, fetcher }) {
  const gh = client(token, fetcher), R = `/repos/${owner}/${repo}`; say('Checking the repository');
  const info = await gh('GET', R); if (info.permissions && !info.permissions.push) throw new GH('That access key cannot write to this repository.', 403);
  const branch = info.default_branch || 'main', B = encodeURIComponent(branch);
  let ref = await gh('GET', `${R}/git/ref/heads/${B}`, null, true);
  if (!ref) { await gh('PUT', `${R}/contents/.nojekyll`, { message: 'Start the site', content: '', branch }); ref = await gh('GET', `${R}/git/ref/heads/${B}`); }
  const head = ref.object.sha, commit = await gh('GET', `${R}/git/commits/${head}`), tree = await gh('GET', `${R}/git/trees/${commit.tree.sha}?recursive=1`);
  const now = new Map(tree.tree.filter((t) => t.type === 'blob').map((t) => [t.path, t.sha])); let old = [];
  if (now.has(MANIFEST)) { const m = await gh('GET', `${R}/git/blobs/${now.get(MANIFEST)}`); try { old = JSON.parse(new TextDecoder().decode(un64(m.content))).files.filter((f) => typeof f === 'string'); } catch { old = []; } if (lastSha !== head && !force) throw Object.assign(new GH('This repository has a version of a site that was not published from here. Publishing replaces it.', 409), { ask: true }); }
  else if ([...now.keys()].some((p) => !HARMLESS.test(p))) throw new GH('That repository already holds something else. Make a new, empty one for this site so nothing gets overwritten.', 409);
  const change = []; for (const [p, b] of files) if ((await blobSHA(b)) !== now.get(p)) change.push([p, b]);
  const gone = old.filter((p) => !files.has(p) && now.has(p)), entries = gone.map((path) => ({ path, mode: '100644', type: 'blob', sha: null })); let done = 0, i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < change.length) { const [path, b] = change[i++]; const r = await gh('POST', `${R}/git/blobs`, { content: b64(b), encoding: 'base64' }); entries.push({ path, mode: '100644', type: 'blob', sha: r.sha }); say(`Uploading ${++done} of ${change.length} files`); } }));
  let sha = head;
  if (entries.length) { say('Saving the new version'); const t = await gh('POST', `${R}/git/trees`, { base_tree: commit.tree.sha, tree: entries }), c = await gh('POST', `${R}/git/commits`, { message: `Publish ${name}`, tree: t.sha, parents: [head] }); try { await gh('PATCH', `${R}/git/refs/heads/${B}`, { sha: c.sha, force: false }); } catch (e) { if (e.status === 422) throw new GH('The repository changed while publishing. Try again.', 422); throw e; } sha = c.sha; }
  say('Turning on GitHub Pages'); let pages = null, note = '';
  try { pages = await gh('GET', `${R}/pages`, null, true); if (!pages) pages = await gh('POST', `${R}/pages`, { source: { branch, path: '/' } }); } catch (e) { note = info.private ? 'Your files are uploaded. Pages needs a public repository unless you have a paid GitHub plan.' : `Your files are uploaded. To finish, open Settings > Pages in the repository and choose the ${branch} branch.`; }
  return { sha, changed: entries.length, url: pages?.html_url || pagesURL(owner, repo), note };
}
/** Reads a published site back. Public repositories need no key. */
export async function fetchSite({ owner, repo, token, project, fetcher = (...a) => fetch(...a) }) {
  const gh = client(token, fetcher), info = await gh('GET', `/repos/${owner}/${repo}`), t = await gh('GET', `/repos/${owner}/${repo}/git/trees/${encodeURIComponent(info.default_branch)}?recursive=1`);
  const read = async (path) => { const e = t.tree.find((x) => x.path === path && x.type === 'blob'); if (!e) return null; if (token) return un64((await gh('GET', `/repos/${owner}/${repo}/git/blobs/${e.sha}`)).content); const r = await fetcher(`https://raw.githubusercontent.com/${owner}/${repo}/${t.sha || info.default_branch}/${path.split('/').map(encodeURIComponent).join('/')}`); if (!r.ok) throw new GH(`Could not read ${path}.`, r.status); return new Uint8Array(await r.arrayBuffer()); };
  const text = await read(project); if (!text) throw new GH('That repository does not hold a Broadside site.', 404);
  const ref = await gh('GET', `/repos/${owner}/${repo}/git/ref/heads/${encodeURIComponent(info.default_branch)}`);
  return { text: new TextDecoder().decode(text), read, sha: ref.object.sha };
}
