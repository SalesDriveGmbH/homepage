/* recht.js: Inhaltsverzeichnis mit aktivem Abschnitt und Fortschritt, Textsuche mit Markierung, Drucken, Cookie-Auswahl zurücksetzen. */
(() => {
  const text = document.querySelector('[data-rc-text]');
  document.querySelectorAll('[data-rc-print]').forEach(b => b.addEventListener('click', () => window.print()));
  document.querySelectorAll('[data-rc-consent]').forEach(b => b.addEventListener('click', () => {
    try { localStorage.removeItem('sd_consent'); } catch (e) {}
    b.textContent = 'Auswahl zurückgesetzt';
  }));
  if (!text) return;

  /* Aktiver Abschnitt und Lesefortschritt */
  const links = [...document.querySelectorAll('.rc-toc a')];
  const secs = links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  const side = document.querySelector('.rc-side-i');
  let tick = false;
  const upd = () => {
    tick = false;
    const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ln')) || 76) + 40;
    let cur = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top - top <= 0) cur = i; });
    links.forEach((a, i) => { a.classList.toggle('on', i === cur); if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    const r = text.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * .4 - r.top) / r.height));
    if (side) side.style.setProperty('--rp', (p * 100).toFixed(1) + '%');
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener('resize', upd); upd();

  /* Suche: markiert Treffer, Enter springt zum nächsten */
  const q = document.getElementById('rc-q'), out = document.getElementById('rc-qn');
  if (!q) return;
  let hits = [], idx = -1;
  const clear = () => {
    text.querySelectorAll('mark.rc-hit').forEach(m => { const t = document.createTextNode(m.textContent); m.replaceWith(t); });
    text.normalize(); hits = []; idx = -1;
  };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const find = () => {
    clear();
    const v = q.value.trim();
    if (v.length < 2) { out.textContent = ''; return; }
    const rx = new RegExp(esc(v), 'gi');
    const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.rc-anc,script') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => {
      const s = n.nodeValue; rx.lastIndex = 0; if (!rx.test(s)) return;
      rx.lastIndex = 0; const f = document.createDocumentFragment(); let last = 0, m;
      while ((m = rx.exec(s))) {
        f.appendChild(document.createTextNode(s.slice(last, m.index)));
        const mk = document.createElement('mark'); mk.className = 'rc-hit'; mk.textContent = m[0]; f.appendChild(mk); hits.push(mk);
        last = m.index + m[0].length;
      }
      f.appendChild(document.createTextNode(s.slice(last))); n.replaceWith(f);
    });
    out.textContent = hits.length ? hits.length + ' Treffer' : 'Kein Treffer';
    if (hits.length) go(0, false);
  };
  const go = (i, scroll = true) => {
    if (!hits.length) return;
    if (idx >= 0 && hits[idx]) hits[idx].classList.remove('cur');
    idx = (i + hits.length) % hits.length; hits[idx].classList.add('cur');
    if (scroll) hits[idx].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    out.textContent = (idx + 1) + ' / ' + hits.length;
  };
  let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(find, 180); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(idx + (e.shiftKey ? -1 : 1)); } if (e.key === 'Escape') { q.value = ''; find(); } });
})();
