/* Small helpers. Every page can be read without them. */
// Copy a citation or a BibTeX entry
const clean = s => s.replace(/\s+/g, ' ').trim();
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
  const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); return ok;
}
document.querySelectorAll('.pubs li').forEach(li => {
  const d = li.dataset, title = clean(li.querySelector('a.t').textContent), link = 'https://doi.org/' + d.doi;
  const place = d.journal + (d.volume ? ` ${d.volume}(${d.issue}): ${d.pages}` : '');
  const plain = `${d.authors} (${d.year}). ${title}. ${place}. ${link}`;
  const names = d.authors.split(', ').map(n => { const p = n.split(' '), i = p.pop(); return p.join(' ') + ', ' + [...i].join('. ') + '.'; }).join(' and ');
  const fields = [['author', names], ['title', title], [d.type === 'article' ? 'journal' : 'publisher', d.journal], ['year', d.year], ['volume', d.volume], ['number', d.issue], ['pages', d.pages.replace('–', '--')], ['doi', d.doi]].filter(f => f[1]);
  const key = d.authors.split(' ')[0].toLowerCase() + d.year + title.split(' ').find(w => w.length > 4).toLowerCase().replace(/\W/g, '');
  const bib = `@${d.type}{${key},\n` + fields.map(f => `  ${f[0]} = {${f[1]}}`).join(',\n') + '\n}';
  for (const [label, text] of [['Copy citation', plain], ['Copy BibTeX', bib]]) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cite'; b.textContent = label; b.setAttribute('aria-label', label + ': ' + title);
    b.onclick = async () => {
      if (!await copy(text)) { prompt('Copy this text:', text); return; }
      b.textContent = 'Copied'; b.setAttribute('aria-label', 'Copied'); setTimeout(() => { b.textContent = label; b.setAttribute('aria-label', label + ': ' + title); }, 2000);
    };
    li.querySelector('div').append(b);
  }
});
// Newest version of a program, read from GitHub. Without internet the line stays hidden.
document.querySelectorAll('[data-repository]').forEach(async p => {
  try {
    const r = await fetch(`https://api.github.com/repos/${p.dataset.repository}/releases/latest`); if (!r.ok) return;
    const j = await r.json(), day = new Date(j.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    p.textContent = `Newest version: ${j.tag_name.replace(/^v/, '')}, published on ${day}.`; p.hidden = false;
  } catch (e) {}
});
// Slideshow in the gallery: goes on by itself while it is in sight, until somebody steers it
document.querySelectorAll('.show').forEach(show => {
  const box = show.querySelector('.slides'), all = [...box.children], n = all.length; if (n < 2) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, SECONDS = 7;
  let now = 0, playing = !calm, seen = false, timer = 0;
  const make = (text, parent, run) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = run; parent.append(b); return b; };
  const bar = document.createElement('div'); bar.className = 'steer'; const thumbs = document.createElement('div'); thumbs.className = 'thumbs'; show.append(bar, thumbs);
  const go = i => { i = (i + n) % n; box.scrollTo({ left: i * box.clientWidth, behavior: calm || Math.abs(i - now) > 1 ? 'instant' : 'smooth' }); mark(i); };
  const by = f => () => { play(false); f(); };
  make('Previous', bar, by(() => go(now - 1))); make('Next', bar, by(() => go(now + 1)));
  const pause = make('Pause', bar, () => play(!playing)), count = document.createElement('span'); bar.append(count);
  const small = all.map((f, i) => { const p = f.querySelector('img'), b = make('', thumbs, by(() => go(i))), t = document.createElement('img'); t.src = p.getAttribute('src'); t.alt = ''; t.loading = 'lazy'; b.append(t); b.setAttribute('aria-label', 'Show photograph ' + (i + 1)); const tall = () => p.classList.toggle('tall', p.naturalHeight > p.naturalWidth); p.complete ? tall() : p.addEventListener('load', tall); return b; });
  function mark(i) { now = i; count.textContent = `${i + 1} of ${n}`; small.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); all.forEach((f, k) => { f.inert = k !== i; }); wait(); }
  function play(on) { playing = on; pause.textContent = on ? 'Pause' : 'Play'; wait(); }
  function wait() { clearTimeout(timer); if (playing && seen && !document.hidden) timer = setTimeout(() => go(now + 1), SECONDS * 1000); }
  let still = 0; box.addEventListener('scroll', () => { clearTimeout(still); still = setTimeout(() => { const i = Math.round(box.scrollLeft / box.clientWidth); if (i !== now) mark(i); }, 120); });
  ['pointerdown', 'wheel'].forEach(e => box.addEventListener(e, ev => { if (e !== 'wheel' || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) play(false); }, { passive: true }));
  box.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); play(false); go(now + d); } });
  new ResizeObserver(() => box.scrollTo({ left: now * box.clientWidth, behavior: 'instant' })).observe(box);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wait(); }, { threshold: .4 }).observe(box);
  document.addEventListener('visibilitychange', wait);
  mark(0); play(playing);
});
