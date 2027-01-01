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
