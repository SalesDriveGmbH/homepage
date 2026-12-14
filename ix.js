/* ix.js: Startseite */
(() => {
  /* Büro: Punkt oder Knopf zoomt ins Gebäude und blendet ins Büro über */
  const mob = matchMedia('(max-width:834px)');

  /* Hub am Handy: kein automatischer Reiterwechsel, sonst springt die Seite beim Lesen (ein Klick beendet den Wechsel in app.js) */
  const hubOn = document.querySelector('#hub .htab2 button.on');
  if (hubOn && mob.matches) hubOn.click();

  /* Wischbereiche am Handy: Punkte zeigen, wie viele Karten es gibt und wo man ist */
  document.querySelectorAll('#leistung .pipe, #team .team3').forEach(c => {
    const items = [...c.children]; if (items.length < 2) return;
    const d = document.createElement('div'); d.className = 'sdots'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = items.map(() => '<i></i>').join(''); c.after(d);
    const dots = [...d.children];
    const upd = () => {
      const pad = parseFloat(getComputedStyle(c).paddingLeft) || 0; let k = 0, best = 1e9;
      items.forEach((it, i) => { const v = Math.abs(it.offsetLeft - pad - c.scrollLeft); if (v < best) { best = v; k = i; } });
      if (c.scrollLeft >= c.scrollWidth - c.clientWidth - 4) k = items.length - 1;
      dots.forEach((x, i) => x.classList.toggle('on', i === k));
    };
    c.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true }); addEventListener('resize', upd); upd();
  });

  const o = document.getElementById('ofc');
  if (!o) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const v = o.querySelector('.ofc-v'), pl = o.querySelector('.ofc-pl'), pin = o.querySelector('.ofc-pin');
  const inn = o.querySelector('.ofc-in'), go = o.querySelector('.ofc-go'), lbl = go.querySelector('span'), x = o.querySelector('.ofc-x');
  const th = [...o.querySelectorAll('.ofc-gal button')], ph = [...o.querySelectorAll('.ofc-ph i')], cap = o.querySelector('.ofc-cap');
  let open = false, t1 = 0, t2 = 0;

  /* Innenbilder erst laden, wenn das Modul in die Nähe kommt */
  if ('IntersectionObserver' in window) {
    const lo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.classList.add('ld'); lo.disconnect(); } }), { rootMargin: '800px 0px' });
    lo.observe(o);
  } else o.classList.add('ld');

  /* Ziel: Marker in die Mitte, Fläche bleibt immer gefüllt. Gemessen am Layout, nicht an der laufenden Transformation. */
  const target = () => {
    const s = v.clientWidth < 600 ? 3.3 : 3.0;
    const vw = v.clientWidth, vh = v.clientHeight, ox = pl.offsetLeft, oy = pl.offsetTop, W = pl.offsetWidth, H = pl.offsetHeight;
    const px = pin.offsetLeft + pin.offsetWidth / 2, py = pin.offsetTop + pin.offsetHeight / 2;
    let tx = vw / 2 - ox - s * px, ty = vh / 2 - oy - s * py;
    tx = Math.min(-ox, Math.max(vw - ox - s * W, tx));
    ty = Math.min(-oy, Math.max(vh - oy - s * H, ty));
    return `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${s})`;
  };

  const show = (on, focusTo) => {
    if (on === open) return;
    open = on; clearTimeout(t1); clearTimeout(t2);
    o.classList.toggle('open', on);
    go.setAttribute('aria-expanded', on ? 'true' : 'false');
    lbl.textContent = on ? 'Zurück zum Gebäude' : 'Ins Büro schauen';
    pin.tabIndex = on ? -1 : 0;
    if (on) {
      o.classList.add('ld');
      inn.removeAttribute('inert'); inn.setAttribute('aria-hidden', 'false');
      if (RM.matches) o.classList.add('z', 'i');
      else {
        pl.style.transform = target(); o.classList.add('z');
        t1 = setTimeout(() => o.classList.add('i'), 700);
      }
    } else {
      inn.setAttribute('inert', ''); inn.setAttribute('aria-hidden', 'true');
      o.classList.remove('i');
      if (RM.matches) { o.classList.remove('z'); pl.style.transform = ''; }
      else t2 = setTimeout(() => { o.classList.remove('z'); pl.style.transform = ''; }, 260);
    }
    if (focusTo) focusTo.focus({ preventScroll: true });
  };

  pin.addEventListener('click', () => show(true, go));
  const tag = o.querySelector('.ofc-tag');
  if (tag) tag.addEventListener('click', () => show(true, go));
  go.addEventListener('click', () => show(!open));
  if (x) x.addEventListener('click', () => show(false, go));
  o.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { e.stopPropagation(); show(false, go); } });
  addEventListener('resize', () => { if (open && !RM.matches) pl.style.transform = target(); });

  th.forEach((b, i) => b.addEventListener('click', () => {
    th.forEach((t, j) => t.setAttribute('aria-pressed', i === j ? 'true' : 'false'));
    ph.forEach((p, j) => p.classList.toggle('on', i === j));
    if (cap) cap.textContent = b.dataset.c;
  }));
})();
