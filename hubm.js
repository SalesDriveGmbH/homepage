/* hubm.js: Hub am Handy. Folgt den Reitern über dem Hub (.htab2, Logik in app.js) und schaltet die Ansicht im Handy um. */
(() => {
  const m = document.querySelector('#hub .hmp'), bar = document.querySelector('#hub .htab2');
  if (!m || !bar) return;
  const tb = [...bar.querySelectorAll('button')], pg = [...m.querySelectorAll('.hm-pg')];
  const nv = [...m.querySelectorAll('.hm-bar span')], tt = m.querySelector('.hm-tt');
  const set = () => {
    const k = Math.max(0, tb.findIndex(b => b.classList.contains('on')));
    if (+m.dataset.s === k && pg[k].classList.contains('on')) return;
    m.dataset.s = k;
    pg.forEach((p, i) => p.classList.toggle('on', i === k));
    nv.forEach((n, i) => n.classList.toggle('on', i === +pg[k].dataset.nv));
    tt.textContent = pg[k].dataset.ti;
  };
  new MutationObserver(set).observe(bar, { subtree: true, attributes: true, attributeFilter: ['class'] });
  nv.forEach(n => { if (n.dataset.go) n.addEventListener('click', () => tb[+n.dataset.go].click()); });
  set();
  if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { m.classList.add('in'); o.disconnect(); } }), { threshold: .3 }).observe(m);
  else m.classList.add('in');
})();
