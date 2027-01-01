/* Study material: sign-in, list of notes, reader. The notes come from the teacher's private Google Drive. */
(() => {
  const $ = id => document.getElementById(id), room = $('room'); if (!room) return;
  const { client, service, pdf } = room.dataset, KEY = 'study';
  let me = null, files = [], doc = null, zoom = 1, watch = null, busy = false;
  const keep = v => { me = v; try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch (e) {} };
  const only = (...ids) => ['door', 'ask', 'shelf', 'me'].forEach(i => { $(i).hidden = !ids.includes(i); });
  const say = t => { $('say').textContent = t; $('say').hidden = !t; };

  async function call(action, more = {}) {
    for (let n = 0; ; n++) {
      try { // plain text, so that the browser asks the service directly
        const r = await fetch(service, { method: 'POST', body: JSON.stringify({ action, session: me && me.session, ...more }) });
        if (!r.ok) throw new Error(r.status); return await r.json();
      } catch (e) { if (n === 2) return { ok: false, code: 'net', text: 'The notes cannot be reached. Check your internet connection and try again.' }; await new Promise(f => setTimeout(f, 900 * (n + 1) + Math.random() * 900)); }
    }
  }
  function door(text) { keep(null); files = []; only('door'); say(text || 'Sign in with the Google account that your teacher has on the list.'); }
  async function signedIn(answer) {
    say('Checking your sign-in…'); only();
    const a = await call('login', { credential: answer.credential });
    if (!a.session) return door(a.text); keep({ session: a.session, email: a.email, name: a.name }); react(a);
  }
  function react(a) {
    $('me').firstElementChild.textContent = me ? `Signed in as ${me.email}.` : ''; $('again').hidden = a.code !== 'waiting' && a.code !== 'net';
    if (a.code === 'signin') return door(a.text);
    if (a.ok) return shelf();
    if (a.code === 'ask') { only('ask', 'me'); pick(a.classes); say(a.text + ' If you are a student of this class, send a request.'); if (!$('ask').elements.name.value) $('ask').elements.name.value = me.name || ''; return; }
    only('me'); say(a.text);
  }
  function pick(list) { // the classes of the teacher's list; without a list the student types
    const typed = document.querySelector('#ask input[name=group]'), sel = document.querySelector('#ask select'), on = !!(list && list.length), was = sel.value;
    typed.hidden = typed.disabled = on; sel.hidden = sel.disabled = !on; if (!on) return;
    sel.replaceChildren(new Option('Choose your class', ''), ...list.map(c => new Option(c, c))); if (list.includes(was)) sel.value = was;
  }
  async function shelf() {
    say('Getting the notes…'); only('me'); const a = await call('list'); if (!a.ok) return react(a);
    files = a.files; only('shelf', 'me'); say(files.length ? '' : 'There are no notes for your class yet.'); $('shelf').hidden = !files.length; draw();
  }
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  function draw() {
    const words = $('find').value.toLowerCase().split(/\s+/).filter(Boolean), hit = files.filter(f => { const t = `${f.name} ${f.subject} ${f.part}`.toLowerCase(); return words.every(w => t.includes(w)); });
    $('count').textContent = words.length ? (hit.length === 1 ? '1 note found' : `${hit.length} notes found`) : `${files.length} notes`;
    const box = $('files'); box.replaceChildren();
    [...new Set(hit.map(f => f.subject))].forEach(s => {
      const own = hit.filter(f => f.subject === s), d = make('details'), sum = make('summary', '', s); sum.append(make('span', '', String(own.length))); d.append(sum); d.open = !!words.length || new Set(files.map(f => f.subject)).size === 1;
      [...new Set(own.map(f => f.part))].forEach(p => { if (p) d.append(make('h3', '', p)); const ul = make('ul', 'links'); own.filter(f => f.part === p).forEach(f => { const li = make('li'), b = make('button', 'noteb', f.name); b.type = 'button'; b.onclick = () => read(f, b); li.append(b, make('span', '', new Date(f.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }))); ul.append(li); }); d.append(ul); });
      box.append(d);
    });
  }

  // ---------- reader ----------
  async function read(f, b) {
    if (busy) return; busy = true; b.setAttribute('aria-busy', 'true'); say(`Opening “${f.name}”…`);
    const a = await call('open', { id: f.id }); b.removeAttribute('aria-busy'); busy = false;
    if (!a.ok) { if (['missing', 'large', 'error', 'net'].includes(a.code)) return say(a.text); return react(a); }
    say(''); $('title').textContent = f.name; $('where').textContent = ''; $('pages').replaceChildren(); zoom = 1; $('reader').showModal();
    try {
      const raw = Uint8Array.from(atob(a.data), c => c.charCodeAt(0));
      if (a.type.startsWith('image/')) { const im = await createImageBitmap(new Blob([raw], { type: a.type })); doc = { n: 1, size: async () => [im.width, im.height], paint: async (i, c, s) => { c.drawImage(im, 0, 0, im.width * s, im.height * s); return ''; } }; }
      else {
        const lib = await import(pdf + 'pdf.min.js'); lib.GlobalWorkerOptions.workerSrc = pdf + 'pdf.worker.min.js';
        const d = await lib.getDocument({ data: raw, standardFontDataUrl: pdf + 'fonts/', isEvalSupported: false }).promise;
        doc = { n: d.numPages, size: async i => { const v = (await d.getPage(i)).getViewport({ scale: 1 }); return [v.width, v.height]; }, paint: async (i, c, s) => { const p = await d.getPage(i); await p.render({ canvasContext: c, viewport: p.getViewport({ scale: s }) }).promise; return (await p.getTextContent()).items.map(t => t.str).join(' '); }, end: () => d.destroy() };
      }
      await lay();
    } catch (e) { console.error(e); $('pages').replaceChildren(make('p', '', 'This file cannot be shown. Please tell your teacher its name.')); }
  }
  async function lay() {
    const box = $('pages'), at = box.scrollHeight ? box.scrollTop / box.scrollHeight : 0, [w0, h0] = await doc.size(1); if (watch) watch.disconnect(); box.replaceChildren();
    const wide = Math.min(box.clientWidth - 20, 900) * zoom;
    watch = new IntersectionObserver(es => es.forEach(async e => {
      const h = e.target, i = +h.dataset.i; if (!e.isIntersecting) { if (h.firstChild && h.dataset.done) { h.replaceChildren(); delete h.dataset.done; } return; }
      if (h.dataset.done) return; h.dataset.done = 1;
      const [w, t] = await doc.size(i), dpr = Math.min(devicePixelRatio || 1, 2), s = wide / w, c = make('canvas'); c.width = Math.round(w * s * dpr); c.height = Math.round(t * s * dpr); h.style.height = t * s + 'px';
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); const text = await doc.paint(i, g, s * dpr); if (!h.dataset.done) return; mark(g, c.width, c.height);
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Page ${i}. ${text}`); h.replaceChildren(c);
    }), { root: box, rootMargin: '900px 0px' });
    for (let i = 1; i <= doc.n; i++) { const h = make('div', 'sheet'); h.dataset.i = i; h.style.width = wide + 'px'; h.style.height = wide * h0 / w0 + 'px'; box.append(h); watch.observe(h); }
    box.scrollTop = at * box.scrollHeight; place();
  }
  function mark(g, w, h) { // the reader's address in pale letters
    g.save(); g.globalAlpha = .1; g.fillStyle = '#000'; g.font = `${Math.round(w / 34)}px sans-serif`; g.textAlign = 'center'; g.translate(w / 2, h / 2); g.rotate(-.5);
    for (let y = -h; y < h; y += h / 4) g.fillText(me.email, 0, y); g.restore();
  }
  function place() { const box = $('pages'), mid = box.scrollTop + box.clientHeight / 2, all = [...box.children]; let i = all.findIndex(c => c.offsetTop + c.offsetHeight > mid); if (i < 0) i = all.length - 1; if (doc) $('where').textContent = `Page ${i + 1} of ${doc.n}`; }
  $('pages').addEventListener('scroll', place, { passive: true });
  const size = d => () => { zoom = Math.min(3, Math.max(.6, zoom * d)); if (doc) lay(); }; $('moreb').onclick = size(1.25); $('less').onclick = size(.8);
  $('close').onclick = () => $('reader').close(); $('reader').addEventListener('close', () => { if (watch) watch.disconnect(); if (doc && doc.end) doc.end(); doc = null; $('pages').replaceChildren(); });

  // ---------- start ----------
  $('find').oninput = draw; $('again').onclick = async () => { say('Checking…'); react(await call('list').then(a => a.ok ? { ok: true } : a)); };
  $('out').onclick = () => { if (window.google) google.accounts.id.disableAutoSelect(); door('You are signed out.'); };
  $('ask').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); say('Sending…'); react(await call('ask', Object.fromEntries(f))); };
  let tries = 0; (function button() {
    if (window.google && google.accounts && google.accounts.id) { google.accounts.id.initialize({ client_id: client, callback: signedIn }); google.accounts.id.renderButton($('button'), { theme: 'filled_blue', size: 'large', text: 'signin_with' }); return; }
    if (tries++ < 60) setTimeout(button, 250); else if (!me) say('The Google sign-in cannot be loaded. Check your internet connection, or switch off an ad blocker for this page.');
  })();
  try { me = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {} if (me) shelf(); else door();
})();
