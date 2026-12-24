// Password protection for static hosting: AES-256-GCM with a key made from the password by PBKDF2-SHA-256.
import { esc } from './util.js';
export const ROUNDS = 600000;
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function keyFor(pass, salt, rounds) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, k, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']); }
export async function lock(text, pass, rounds = ROUNDS) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); const k = await keyFor(pass, salt, rounds); return { locked: 1, rounds, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(text)))) }; }
export async function unlock(box, pass) { const k = await keyFor(pass, un64(box.salt), Math.min(5e6, +box.rounds || ROUNDS)); try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(box.iv) }, k, un64(box.data))); } catch { throw new Error('That password is not right.'); } }
/** The page visitors see first. It holds the real page in encrypted form. */
export function gate(site, box) {
  const c = site.colors, s = site.set;
  return `<!DOCTYPE html>
<html lang="${esc(s.lang || 'en')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(s.title || site.name)}</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:${c[1]};color:${c[0]};font:1.05rem/1.5 system-ui,sans-serif;padding:1.5rem}form{width:min(24rem,100%)}h1{font-size:1.75rem;line-height:1.15;margin:0 0 .75rem}label{display:block;margin-bottom:.4rem}input{width:100%;font:inherit;padding:.75rem;border:2px solid ${c[0]};background:#fff;color:#111}button{font:inherit;font-weight:600;margin-top:.75rem;padding:.75rem 1.5rem;border:0;background:${c[0]};color:${c[1]};cursor:pointer;width:100%}button:disabled{opacity:.5}p{min-height:1.5em;margin:.75rem 0 0}:focus-visible{outline:3px solid ${c[2]};outline-offset:2px}</style></head>
<body><form><h1>${esc(s.title || site.name)}</h1><label for="p">${esc(s.passhint || 'Enter the password to continue.')}</label><input id="p" type="password" autocomplete="current-password" required autofocus><button>Open</button><p role="alert"></p></form><noscript>This page needs JavaScript to open.</noscript>
<script>
(function(){var B=${JSON.stringify(box)},K='bs:'+B.salt,f=document.querySelector('form'),m=f.querySelector('p'),b=f.querySelector('button'),S=crypto.subtle;
function un(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function open(k){return S.decrypt({name:'AES-GCM',iv:un(B.iv)},k,un(B.data)).then(function(d){var h=new TextDecoder().decode(d);function go(){document.open();document.write(h);document.close()}if(document.readyState==='complete')go();else addEventListener('load',function(){setTimeout(go)},{once:true})})}
if(!S){m.textContent='Open this page over https to unlock it.';b.disabled=true;return}
var o;try{o=sessionStorage.getItem(K)}catch(e){}
if(o)S.importKey('raw',un(o),'AES-GCM',false,['decrypt']).then(open).catch(function(){try{sessionStorage.removeItem(K)}catch(e){}});
f.onsubmit=function(e){e.preventDefault();b.disabled=true;m.textContent='Checking';var key;S.importKey('raw',new TextEncoder().encode(f.p.value),'PBKDF2',false,['deriveKey']).then(function(k){return S.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:un(B.salt),iterations:B.rounds},k,{name:'AES-GCM',length:256},true,['decrypt'])}).then(function(k){key=k;return S.exportKey('raw',k)}).then(function(r){return S.decrypt({name:'AES-GCM',iv:un(B.iv)},key,un(B.data)).then(function(){try{sessionStorage.setItem(K,btoa(String.fromCharCode.apply(null,new Uint8Array(r))))}catch(e){}return open(key)})}).catch(function(){m.textContent='That password is not right.';b.disabled=false;f.p.select()})}})()
</script></body></html>
`;
}
