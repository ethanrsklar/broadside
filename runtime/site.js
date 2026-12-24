/* Broadside page script. Runs on finished pages and in Preview. AGPL-3.0, github.com/ethanrsklar/broadside */
(function () {
  'use strict';
  var d = document, w = window, $ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }, one = function (s, r) { return (r || d).querySelector(s); };
  var hooks = {}, forms = {}, lastForm = {}, lastRes = {}, current = '', started = false, calm = w.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, inFrame = location.protocol === 'about:' || location.pathname === 'srcdoc' || w.BROADSIDE_PREVIEW;
  function on(id, ev, fn) { (hooks[id + '|' + ev] = hooks[id + '|' + ev] || []).push(fn); }
  function fire(id, ev, e, self) { (hooks[id + '|' + ev] || []).forEach(function (fn) { try { fn.call(self || w, e); } catch (x) { console.error(x); } }); }
  function el(tag, attrs, html) { var n = d.createElement(tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (html) n.innerHTML = html; return n; }

  /* Variables */
  var params = new URLSearchParams(location.search);
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function flat(o, pre, out) { out = out || {}; for (var k in o) { if (o[k] && typeof o[k] === 'object') flat(o[k], pre + k + '_', out); else out[pre + k] = o[k]; } return out; }
  function value(name) {
    var i = name.indexOf('.'); if (i < 0) return lastForm[name];
    var a = name.slice(0, i), b = name.slice(i + 1), t = new Date();
    if (a === 'url') return params.get(b);
    if (a === 'client') {
      var u = b.indexOf('utc_') === 0, o = u ? { timeZone: 'UTC' } : {}, k = u ? b.slice(4) : b; function f(x) { for (var q in o) x[q] = o[q]; return t.toLocaleString(d.documentElement.lang || undefined, x); }
      if (k === 'timestamp') return String(Math.floor(t / 1000)); if (k === 'date') return f({ year: 'numeric', month: 'numeric', day: 'numeric' }); if (k === 'fulldate') return f({ year: 'numeric', month: 'long', day: 'numeric' }); if (k === 'year') return f({ year: 'numeric' });
      if (k === 'time') return two(u ? t.getUTCHours() : t.getHours()) + ':' + two(u ? t.getUTCMinutes() : t.getMinutes()); if (k === 'fulltime') return two(u ? t.getUTCHours() : t.getHours()) + ':' + two(u ? t.getUTCMinutes() : t.getMinutes()) + ':' + two(u ? t.getUTCSeconds() : t.getSeconds()); return null;
    }
    if (a === 'form') return lastForm[b]; if (a === 'form_response') return lastRes[b];
    if (forms[a]) return forms[a].data[b]; var m = a.match(/^(.*)_response$/); return m && forms[m[1]] ? forms[m[1]].res[b] : null;
  }
  var VAR = /\{\{\s*([A-Za-z_][\w.-]*)\s*(?:\|([^{}]*))?\}\}/g;
  function expand(s, enc) { return s.replace(VAR, function (_, n, fb) { var v = value(n); v = v === null || v === undefined || v === '' ? fb || '' : String(v); return enc ? encodeURIComponent(v) : v; }); }
  function safeURL(s) { return /^(https?:|mailto:|tel:|sms:|#|\/(?!\/)|\.|\?)/i.test(s) ? s : /^[a-z][a-z0-9+.-]*:/i.test(s) ? '#' : s; }
  function fill(root) {
    $('[data-var]', root).forEach(function (n) { var v = value(n.dataset.var); n.textContent = v === null || v === undefined || v === '' ? n.dataset.fb : v; });
    $('[data-vhref]', root).forEach(function (n) { var t = n.dataset.vhref, whole = /^\{\{[^{}]*\}\}$/.test(t); n.setAttribute('href', safeURL(expand(t, !whole))); });
    $('[data-valt]', root).forEach(function (n) { n.alt = expand(n.dataset.valt); }); $('[data-vval]', root).forEach(function (n) { n.value = expand(n.dataset.vval); });
    $('[data-vsrc]', root).forEach(function (n) { var u = expand(n.dataset.vsrc, true); if (/^https:\/\//.test(u) && n.getAttribute('src') !== u) n.src = u; });
  }

  /* Motion */
  var seen = 'IntersectionObserver' in w ? new IntersectionObserver(function (list) { list.forEach(function (e) { var again = e.target.hasAttribute('data-again'); if (e.isIntersecting) { play(e.target); if (!again) seen.unobserve(e.target); } else if (again && e.boundingClientRect.height) reset(e.target); }); }, { threshold: 0, rootMargin: '0px 0px -8% 0px' }) : null;
  function kids(n) { var c = $(':scope>.cols>.col>.el', n); if (!c.length) c = $(':scope>:is(.btn,a,.i,.u),:scope>.set>figure,:scope>.li>li,:scope>table tr,:scope .fd,:scope>:is(p,h1,h2,h3,h4)', n); return c.filter(function (x) { return !x.hasAttribute('data-a') || x._bs; }); }
  function reset(n) { n.classList.remove('go'); if (n.hasAttribute('data-g')) kids(n).forEach(function (k) { k.classList.remove('go'); }); }
  function play(n) {
    if (n.hasAttribute('data-g')) { var s = getComputedStyle(n), del = parseFloat(s.getPropertyValue('--w')) || 0, k = kids(n); if (k.length) { k.forEach(function (c, i) { c._bs = 1; c.setAttribute('data-a', n.dataset.a); c.style.setProperty('--w', (del + i * 0.09) + 's'); c.offsetWidth; c.classList.add('go'); }); n.classList.add('go'); return; } n.removeAttribute('data-g'); }
    n.classList.add('go');
  }
  function motion(root, replay) { $('[data-a]', root).concat(root.hasAttribute && root.hasAttribute('data-a') ? [root] : []).forEach(function (n) { if (n._bs || (n.closest('section[hidden]'))) return; if (replay) { reset(n); n.offsetWidth; } if (!seen || n.dataset.on === 'load') play(n); else seen.observe(n); }); }

  /* Sections */
  var secs = [], swap = false, page;
  function byName(n) { for (var i = 0; i < secs.length; i++) if (secs[i].dataset.sec === n) return secs[i]; return null; }
  function chrome(s) { var h = one('#head'), f = one('#foot'); if (h) h.hidden = swap && s.hasAttribute('data-nohead'); if (f) f.hidden = swap && s.hasAttribute('data-nofoot'); }
  var baseTitle = d.title, busy = 0;
  function mark() { $('.t-links a[href^="#"]').forEach(function (a) { var h = a.getAttribute('href').slice(1); a.classList.toggle('here', !!h && h === current); if (h && h === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
  function show(name, first, focus) {
    var s = byName(name); if (!s) return false;
    if (name === current && !first) { w.scrollTo({ top: 0, behavior: 'smooth' }); return true; }
    var old = byName(current); current = name; mark();
    d.title = s.dataset.title || baseTitle;
    if (!swap) { if (!first) s.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); fire(name, 'open', {}, s); return true; }
    var fx = page.dataset.sfx, t = parseFloat(getComputedStyle(s).getPropertyValue('--sd')) * 1000 || 350, my = ++busy;
    function enter() { if (my !== busy) return; secs.forEach(function (x) { x.hidden = x !== s; x.style.transition = x.style.opacity = ''; if (x !== s) $('video,audio', x).forEach(function (m) { m.pause(); }); }); if (old && old !== s) { $('iframe', old).forEach(function (f) { if (/youtube|vimeo/.test(f.src)) f.src = f.src; }); } chrome(s); if (!first) w.scrollTo({ top: 0, behavior: 'instant' });
      if (!first && fx) { s.style.setProperty('--d', t / 1000 + 's'); s.style.setProperty('--w', '0s'); s.setAttribute('data-a', fx); s.classList.remove('go'); s.offsetWidth; s.classList.add('go'); s.addEventListener('animationend', function end(e) { if (e.target !== s) return; s.removeAttribute('data-a'); s.classList.remove('go'); s.removeEventListener('animationend', end); }); }
      $('[data-a]', s).forEach(function (n) { if (!n._bs) reset(n); }); motion(s); sizes(); if (focus) { s.tabIndex = -1; s.focus({ preventScroll: true }); s.style.outline = 'none'; } fire(name, 'open', {}, s); }
    if (old && old !== s && !first) { fire(old.dataset.sec, 'close', {}, old); if (fx && !calm) { old.style.transition = 'opacity ' + t * 0.5 + 'ms'; old.style.opacity = 0; setTimeout(enter, t * 0.5); return true; } }
    enter(); return true;
  }
  function push(h) { try { history.pushState(null, '', h); } catch (e) { /* a preview frame has no history of its own */ } }
  function ownerOf(p) { var s = p.closest('section[data-sec]'); return s ? s.dataset.sec : null; }
  function toPoint(p) { var o = ownerOf(p), wait = 0; if (swap && o && o !== current) { show(o); wait = (parseFloat(getComputedStyle(p.closest('section')).getPropertyValue('--sd')) || 0.35) * 500 + 40; } setTimeout(function () { p.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }, wait); }
  function go(h, first) { h = h.replace(/^#/, ''); try { h = decodeURIComponent(h); } catch (e) { /* as typed */ } if (!h) return false; if (byName(h)) return show(h, first, !first); var p = d.getElementById(h); if (p) { toPoint(p); return true; } return false; }
  function step(list, at, k) { if (!list.length) return null; if (k === 'first') return list[0]; if (k === 'last') return list[list.length - 1]; return list[at + (k === 'next' ? 1 : -1)] || null; }
  function act(a, n) {
    var p = a.split(':'), k = p[1];
    if (p[0] === 'section') { var s = step(secs, secs.indexOf(byName(current)), k); if (s) { push('#' + s.dataset.sec); show(s.dataset.sec, false, true); } }
    else if (p[0] === 'scrollpoint') { var pts = $('[data-point]').filter(function (x) { return x.getClientRects().length; }), y = 40, idx = -1; pts.forEach(function (x, i) { if (x.getBoundingClientRect().top <= y) idx = i; }); var q = k === 'previous' && idx >= 0 && pts[idx].getBoundingClientRect().top < -y ? pts[idx] : step(pts, idx, k); if (q) toPoint(q); }
    else if (a === 'browser:back') history.back(); else if (a === 'browser:forward') history.forward(); else if (a === 'browser:top') w.scrollTo({ top: 0, behavior: 'smooth' }); else if (a === 'browser:print') w.print();
    else if (a === 'copy') copy(expand(n.dataset.arg)); else if (a === 'clipboard') box(expand(n.dataset.arg));
  }
  function visit(u) { if (!u) return; var t = el('a', {}); t.setAttribute('href', u); if (u[0] === '#') { push(u); go(u); } else if (/^(section|scrollpoint|browser):/.test(u)) act(u); else location.href = safeURL(t.href); }
  function say(t) { var n = one('#say') || d.body.appendChild(el('div', { id: 'say', role: 'status' })); n.textContent = t; n.offsetWidth; n.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(function () { n.classList.remove('on'); }, 1800); }
  function copy(t) { function old() { var a = el('textarea', { readonly: '' }); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; (one('dialog[open]') || d.body).appendChild(a); a.select(); var ok = false; try { ok = d.execCommand('copy'); } catch (e) { /* blocked */ } a.remove(); say(ok ? 'Copied' : 'Could not copy'); } if (navigator.clipboard && w.isSecureContext) navigator.clipboard.writeText(t).then(function () { say('Copied'); }, old); else old(); }
  function dialog(html, cls) { var g = el('dialog', { class: 'bs ' + (cls || '') }, html); d.body.appendChild(g); g.addEventListener('close', function () { g.remove(); }); g.addEventListener('click', function (e) { if (e.target === g || e.target.closest('[data-x]')) g.close(); }); g.showModal(); return g; }
  function box(t) { var g = dialog('<div class="cp"><strong>Copy this</strong><textarea readonly aria-label="Text to copy"></textarea><button type="button" data-c>Copy</button><button type="button" data-x>Close</button></div>'); one('textarea', g).value = t; one('textarea', g).select(); one('[data-c]', g).onclick = function () { copy(t); }; }

  /* Larger pictures */
  function lightbox(btn) {
    var wrap = btn.closest('.set') || btn.parentNode, all = $('[data-lb]', wrap), i = all.indexOf(btn), many = all.length > 1;
    var g = dialog('<div class="lb-x"><img alt=""><p></p>' + (many ? '<button type="button" class="pv" aria-label="Previous">‹</button><button type="button" class="nx" aria-label="Next">›</button>' : '') + '<button type="button" class="x" data-x aria-label="Close">×</button></div>');
    function set(n) { i = (n + all.length) % all.length; var im = one('img', all[i]); one('img', g).src = im.currentSrc || im.src; one('img', g).alt = im.alt; one('p', g).textContent = all[i].dataset.cap || ''; }
    set(i); g.addEventListener('click', function (e) { if (e.target.closest('.pv')) set(i - 1); else if (e.target.closest('.nx')) set(i + 1); else if (e.target.classList.contains('lb-x')) g.close(); });
    g.addEventListener('keydown', function (e) { if (!many) return; if (e.key === 'ArrowLeft') set(i - 1); if (e.key === 'ArrowRight') set(i + 1); }); var x0 = null; g.addEventListener('pointerdown', function (e) { x0 = e.clientX; }); g.addEventListener('pointerup', function (e) { if (x0 !== null && many && Math.abs(e.clientX - x0) > 60) set(i + (e.clientX < x0 ? 1 : -1)); x0 = null; }); g.addEventListener('close', function () { btn.focus(); });
  }
  function slideshow(n) {
    var o = JSON.parse(n.dataset.show), s = $('.sl', n), dots = $('.dots button', n), i = 0, t, hold = false; if (s.length < 2) return;
    function set(k) { i = (k + s.length) % s.length; s.forEach(function (x, j) { x.classList.toggle('on', j === i); x.classList.toggle('past', j < i); x.inert = j !== i; }); dots.forEach(function (x, j) { if (j === i) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); }); arm(); }
    function arm() { clearTimeout(t); if (o.auto && !calm) t = setTimeout(function () { if (hold || d.hidden || !n.getClientRects().length) arm(); else set(i + 1); }, o.every * 1000); }
    n.addEventListener('click', function (e) { if (e.target.closest('.pv')) set(i - 1); else if (e.target.closest('.nx')) set(i + 1); else { var k = dots.indexOf(e.target.closest('.dots button')); if (k >= 0) set(k); } });
    n.addEventListener('mouseenter', function () { hold = true; }); n.addEventListener('mouseleave', function () { hold = false; }); n.addEventListener('focusin', function () { hold = true; }); n.addEventListener('focusout', function () { hold = false; });
    n.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') set(i - 1); if (e.key === 'ArrowRight') set(i + 1); });
    var x0 = null; n.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true }); n.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) set(i + (dx < 0 ? 1 : -1)); x0 = null; }); set(0);
  }
  function clock(s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + two(s % 60); }
  function player(n) {
    if (!n.dataset.src) return; var a = new Audio(), b = one('.pl', n), r = one('input', n), name = b.getAttribute('aria-label').replace(/^Play /, ''), drag = false; a.preload = 'metadata'; a.src = n.dataset.src; a.loop = n.hasAttribute('data-loop'); n._a = a;
    b.onclick = function () { if (a.paused) { $('.aud').forEach(function (x) { if (x._a && x !== n) x._a.pause(); }); a.play().catch(function () { say('This track could not be played'); }); } else a.pause(); };
    a.onplay = function () { n.classList.add('on'); b.setAttribute('aria-label', 'Pause ' + name); }; a.onpause = function () { n.classList.remove('on'); b.setAttribute('aria-label', 'Play ' + name); };
    a.onloadedmetadata = function () { one('.len', n).textContent = isFinite(a.duration) ? clock(a.duration) : ''; }; a.onerror = function () { one('.len', n).textContent = 'Unavailable'; };
    a.ontimeupdate = function () { one('.now', n).textContent = clock(a.currentTime); if (!drag && a.duration) { r.value = a.currentTime / a.duration * 1000; n.style.setProperty('--at', r.value / 10 + '%'); } };
    r.oninput = function () { drag = true; n.style.setProperty('--at', r.value / 10 + '%'); }; r.onchange = function () { drag = false; if (a.duration) a.currentTime = r.value / 1000 * a.duration; };
  }
  /** Clock time in a named zone to a moment. Runs twice so daylight saving changes come out right. */
  function zoned(s, tz) { var m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(s || ''); if (!m) return NaN; var want = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]), t = want; function off(x) { var o = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(x).forEach(function (p) { o[p.type] = +p.value; }); return Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute, o.second) - x; } try { t = want - off(want); t = want - off(t); } catch (e) { return want; } return t; }
  function timer(n) {
    var o = JSON.parse(n.dataset.timer), to = o.mode === 'each' ? Date.now() + o.mins * 6e4 : zoned(o.date, o.tz), us = $('.u', n), first = us[0] && us[0].dataset.u, per = { d: 864e5, h: 36e5, m: 6e4, s: 1e3 }, t;
    function tick() { var left = isNaN(to) ? 0 : o.mode === 'up' ? Date.now() - to : to - Date.now(), over = left <= 0 && o.mode !== 'up' && !isNaN(to); left = Math.max(0, o.mode === 'up' ? left : Math.ceil(left / 1000) * 1000); var x = left; us.forEach(function (u) { var v = Math.floor(x / per[u.dataset.u]); x -= v * per[u.dataset.u]; var s = u.dataset.u === 'd' && u.dataset.u === first ? String(v) : two(v), b = one('b', u); if (b.textContent !== s) b.textContent = s; });
      if (over) { clearInterval(t); if (o.done === 'text') { us.forEach(function (u) { u.hidden = true; u.style.display = 'none'; }); one('.msg', n).hidden = false; } else if (o.done === 'hide') n.style.display = 'none'; else if (o.done === 'link' && !inFrame) visit(n.dataset.go); else if (o.done === 'link' && n.dataset.go[0] === '#') visit(n.dataset.go); } }
    t = setInterval(tick, 1000); tick();
  }

  /* Forms */
  function form(f) {
    var c = JSON.parse(f.dataset.form), id = f.parentNode.id, st = one('.st', f), b = one('.btn', f), born = Date.now();
    function bad(t) { st.className = 'st bad'; st.textContent = t; }
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (b.disabled) return; st.textContent = ''; st.className = 'st';
      var need = $('[data-need]', f).filter(function (x) { return !one('input:checked', x); })[0]; if (!f.checkValidity()) { f.reportValidity(); return; } if (need) { bad('Choose at least one: ' + one('legend', need).textContent.replace(' *', '')); one('input', need).focus(); return; }
      var fd = new FormData(f), trap = fd.get('_gotcha'); fd.delete('_gotcha'); var data = {}, files = false; fd.forEach(function (v, k) { if (v instanceof File) { if (!v.size) return; files = true; data[k] = v.name; } else data[k] = data[k] !== undefined ? data[k] + ', ' + v : v; });
      if (trap || Date.now() - born < 800) { finish({}); return; }
      fire(id, 'submit', { data: data, form: f, preventDefault: function () {} }, f); b.disabled = true;
      send(c, fd, data, files, f, id).then(function (r) { b.disabled = false; finish(r || {}); }, function (x) { b.disabled = false; bad(x && x.show || c.err); fire(id, 'failure', { data: data, error: x, form: f }, f); });
      function finish(r) {
        if (c.exp) { lastForm = data; lastRes = flat(r, ''); forms[id] = { data: data, res: lastRes }; fill(d); }
        fire(id, 'success', { data: data, response: r, form: f }, f);
        if (c.done === 'pay') { if (!c.pay) { bad('Add a payment link to this form.'); return; } var u = new URL(c.pay), em = data.email || data.Email; if (em && /\.stripe\.com$/.test(u.hostname)) u.searchParams.set('prefilled_email', em); if (inFrame) { st.textContent = 'Preview: this opens ' + u.hostname; return; } location.href = u.href; return; }
        if (c.done === 'link') { f.reset(); visit(f.dataset.go); return; }
        var m = el('div', { class: 'sent', role: 'status', tabindex: '-1' }); m.appendChild(one('template', f).content.cloneNode(true)); fill(m); one('.fs', f).hidden = true; one('.fs', f).style.display = 'none'; f.appendChild(m); m.focus();
      }
    });
  }
  function send(c, fd, data, files, f, id) {
    if (inFrame && c.to !== 'js') return Promise.resolve({});
    function setup(t) { var e = new Error(t); e.show = t; return Promise.reject(e); }
    function json(r) { return r.text().then(function (t) { var j = {}; try { j = JSON.parse(t); } catch (e) { /* not JSON */ } if (!r.ok || j.success === false) throw new Error(j.message || j.error || 'HTTP ' + r.status); return j; }); }
    function quiet(u, p) { return fetch(u, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(p) }).then(function () { return {}; }); }
    switch (c.to) {
      case 'mail': if (!c.mail) return setup('Add your email address to this form.'); var body = Object.keys(data).map(function (k) { return k + ': ' + data[k]; }).join('\n'); location.href = 'mailto:' + encodeURIComponent(c.mail).replace(/%40/g, '@') + '?subject=' + encodeURIComponent(data.subject || 'Message from ' + c.sub) + '&body=' + encodeURIComponent(body); return Promise.resolve({});
      case 'web3': if (!c.key) return setup('Add a Web3Forms access key to this form.'); fd.append('access_key', c.key); if (!data.subject) fd.append('subject', 'Message from ' + c.sub); return fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd, headers: { Accept: 'application/json' } }).then(json);
      case 'spree': if (!c.fid) return setup('Add a Formspree form ID to this form.'); return fetch('https://formspree.io/f/' + c.fid, { method: 'POST', body: fd, headers: { Accept: 'application/json' } }).then(json);
      case 'mailchimp': if (!/^https:\/\/[\w.-]+\.list-manage\.com\/subscribe\/post/.test(c.act)) return setup('Paste the form action from Mailchimp into this form.'); return quiet(c.act, { EMAIL: data.email || '', FNAME: data.fname || data.name || '', LNAME: data.lname || '' });
      case 'kit': if (!c.fid) return setup('Add a Kit form ID to this form.'); return quiet('https://app.kit.com/forms/' + c.fid + '/subscriptions', { email_address: data.email || '', 'fields[first_name]': data.fname || data.name || '' });
      case 'buttondown': if (!c.buser) return setup('Add a Buttondown username to this form.'); return quiet('https://buttondown.com/api/emails/embed-subscribe/' + c.buser, { email: data.email || '' });
      case 'url': if (!c.act) return setup('Add an https:// address to this form.'); if (c.fmt === 'get') { var u = new URL(c.act); for (var k in data) u.searchParams.set(k, data[k]); return fetch(u).then(json); } return fetch(c.act, c.fmt === 'form' || files ? { method: 'POST', body: fd, headers: { Accept: 'application/json' } } : { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json', Accept: 'application/json' } }).then(json);
      case 'js': var fn = (hooks[id + '|send'] || [])[0]; return fn ? new Promise(function (ok) { ok(fn.call(f, data, f)); }) : setup('Add code to this form.');
    }
    return Promise.reject(new Error('Unknown destination'));
  }
  function sizes() { w.dispatchEvent(new Event('resize')); }

  function start() {
    if (started) return; started = true; page = one('#page'); if (!page) return; secs = $('section[data-sec]'); swap = page.dataset.flow === 'swap' && secs.length > 1;
    if (page.dataset.flow === 'swap' && secs.length === 1) secs[0].hidden = false;
    fill(d); $('[data-show]').forEach(slideshow); $('.aud').forEach(player); $('[data-timer]').forEach(timer); $('[data-form]').forEach(form);
    var bs = one('#back.slides'); if (bs) { var im = $('img', bs), i = 0; if (im.length > 1 && !calm) setInterval(function () { im[i].classList.remove('on'); i = (i + 1) % im.length; im[i].classList.add('on'); }, bs.dataset.every * 1000); } if (calm) $('#back video').forEach(function (v) { v.pause(); v.removeAttribute('autoplay'); });
    d.addEventListener('click', function (e) {
      var s = e.target.closest('.spoil'); if (s && !s.classList.contains('on')) { e.preventDefault(); s.classList.add('on'); return; }
      var lb = e.target.closest('[data-lb]'), a = e.target.closest('a'), host = e.target.closest('.el'); if (host && (a || lb || e.target.closest('.btn'))) fire(host.id, 'click', e, a || lb); if (e.defaultPrevented) return; if (lb) { lightbox(lb); return; } if (!a) return;
      if (a.dataset.act) { e.preventDefault(); act(a.dataset.act, a); return; } var h = a.getAttribute('href') || '';
      if (h[0] === '#' && !e.metaKey && !e.ctrlKey && a.target !== '_blank') { if (h === '#') { e.preventDefault(); return; } if (byName(h.slice(1)) || d.getElementById(h.slice(1))) { e.preventDefault(); if (h.slice(1) !== current) push(h); go(h); } }
      else if (inFrame && h && !/^(mailto|tel|sms):/.test(h)) { e.preventDefault(); say('Opens ' + (a.hostname || h) + ' on the finished page'); }
    });
    d.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('spoil')) { e.preventDefault(); e.target.classList.add('on'); } });
    w.addEventListener('popstate', function () { var h = location.hash.slice(1); if (!h) { if (swap) show(secs[0].dataset.sec); } else go(h); });
    var pr = one('#prog'); if (pr) { var up = function () { var h = d.documentElement.scrollHeight - innerHeight; pr.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')'; }; w.addEventListener('scroll', up, { passive: true }); w.addEventListener('resize', up); up(); }
    var h = location.hash.slice(1), hit = h && go(h, true); if (!hit || !current) show(secs[0].dataset.sec, true); if (!swap) { chrome(secs[0]); if (seen && secs.length > 1) { var so = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { current = x.target.dataset.sec; mark(); } }); }, { rootMargin: '-45% 0px -50% 0px' }); secs.forEach(function (x) { so.observe(x); }); } }
    motion(d.body);
  }
  w.Broadside = { on: on, start: start, go: visit, show: function (n) { visit('#' + n); }, value: value, say: say, zoned: zoned, replay: function () { motion(d.body, true); } };
})();
