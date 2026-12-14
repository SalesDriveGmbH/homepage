{
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, c) => (c || document).querySelector(s);
const $$ = (s, c) => [...(c || document).querySelectorAll(s)];
const cl = (v, a, b) => Math.min(b, Math.max(a, v));
document.documentElement.classList.add('js');

/* Kopfzeile wie auf salesdrive.at */
const de = document.documentElement, gn = $('#gn');
if (gn) {
  const dd = $('.gn-dd', gn), btn = dd && $('button', dd); let tm;
  const setDD = o => { if (!dd) return; dd.classList.toggle('open', o); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); };
  if (btn) {
    btn.addEventListener('click', () => setDD(!dd.classList.contains('open')));
    if (matchMedia('(hover: hover)').matches) {
      dd.addEventListener('mouseenter', () => { clearTimeout(tm); setDD(true); });
      dd.addEventListener('mouseleave', () => { tm = setTimeout(() => setDD(false), 180); });
    }
    document.addEventListener('click', e => { if (!dd.contains(e.target)) setDD(false); });
  }
  /* gleitende Markierung unter der Maus */
  const nav = $('.gn-l', gn), ind = $('.gn-ind', gn);
  if (nav && ind) {
    $$(':scope>a,:scope>.gn-dd>button', nav).forEach(el => el.addEventListener('mouseenter', () => {
      const r = el.getBoundingClientRect(), n = nav.getBoundingClientRect();
      ind.style.width = r.width + 'px'; ind.style.transform = `translateX(${r.left - n.left}px)`; ind.style.opacity = 1;
    }));
    nav.addEventListener('mouseleave', () => { ind.style.opacity = 0; });
  }
  /* Menü am Handy */
  const bg = $('.gn-burger', gn), m = $('#gn-m');
  const setM = o => {
    de.classList.toggle('gn-open', o); de.classList.toggle('gn-lock', o);
    bg.setAttribute('aria-expanded', o ? 'true' : 'false'); bg.setAttribute('aria-label', o ? 'Menü schließen' : 'Menü öffnen');
    $$('.gn-st', m).forEach((el, i) => el.style.transitionDelay = o ? (0.04 + i * 0.035).toFixed(3) + 's' : '0s');
  };
  if (bg && m) {
    bg.addEventListener('click', () => setM(!de.classList.contains('gn-open')));
    $$('a', m).forEach(a => a.addEventListener('click', () => setM(false)));
    addEventListener('resize', () => { if (innerWidth > 1000 && de.classList.contains('gn-open')) setM(false); });
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { setDD(false); if (bg && m) setM(false); } });
}

/* Wörter für die Lichtszene aufteilen */
$$('.ws p').forEach(p => {
  let i = 0; const walk = n => {
    [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) f.append(w); else { const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--i', i++); f.append(s); } });
        c.replaceWith(f);
      } else if (c.nodeType === 1) { if (c.classList.contains('grad')) { c.style.setProperty('--i', i++); } else walk(c); }
    });
  };
  walk(p); (p.closest('[data-scene]') || p).style.setProperty('--n', i);
});

/* Szenen: Fortschritt beim normalen Scrollen, nichts wird festgehalten */
const scenes = $$('[data-scene]');
const mob = matchMedia('(max-width:834px)');
const darks = $$('[data-theme="dark"]').filter(e => e !== document.documentElement && e !== document.body);
let vh = innerHeight, ticking = false, navSc = null, navDk = null;
function navUpd() {
  if (gn) {
    const sc = scrollY > 10; if (sc !== navSc) { navSc = sc; de.classList.toggle('gn-sc', sc); }
    const y = gn.offsetHeight / 2 + 4, dk = darks.some(d => { const r = d.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
    if (dk !== navDk) { navDk = dk; if (dk) de.setAttribute('data-navtheme', 'dark'); else de.removeAttribute('data-navtheme'); }
  }
}
function frame() {
  ticking = false;
  for (const s of scenes) {
    const r = s.getBoundingClientRect();
    if (r.bottom < -80 || r.top > vh + 80) continue;
    const m = s.dataset.mode; let p;
    if (m === 'out') p = -r.top / Math.max(1, r.height);
    else if (m === 'pass') p = (vh - r.top) / (vh + r.height);
    else if (m === 'enter') p = (vh - r.top) / (vh * .8);
    else if (m === 'read') p = (vh * .85 - r.top) / (vh * .3 + r.height);
    else if (m === 'mid') p = (vh * .92 - r.top) / (vh * .5);
    else p = (vh * .66 - r.top) / Math.max(1, r.height);
    p = cl(p, 0, 1);
    if (s._p !== undefined && Math.abs(s._p - p) < .0004) continue; s._p = p;
    s.style.setProperty('--p', p.toFixed(4));
    if (s.dataset.scene === 'steps') steps(s);
    if (s.dataset.flow) flow(s, p);
  }
  navUpd();
}
function flow(s, p) {
  const it = s._f || (s._f = $$(s.dataset.flow, s)), n = it.length;
  it.forEach((e, i) => {
    let on;
    if (mob.matches) on = e.getBoundingClientRect().top < vh * .78;
    else on = p + .001 >= (e.dataset.at !== undefined ? +e.dataset.at : (n > 1 ? i / (n - 1) : 0));
    if (e._on !== on) { e._on = on; e.classList.toggle('on', on); }
  });
}
function steps(s) {
  const st = s._st || (s._st = $$('.st', s)), n = st.length, line = vh * .66;
  let idx = -1;
  st.forEach((e, i) => { const r = e.getBoundingClientRect(); const ref = mob.matches ? r.top + 34 : r.top + r.height / 2; if (ref < line) idx = i; });
  if (s._i === idx) return; s._i = idx;
  st.forEach((e, i) => { e.classList.toggle('on', i === Math.max(idx, 0)); e.classList.toggle('done', i <= idx); });
  if (mob.matches) return;
  const host = s.closest('section');
  const ticks = $$('.note li', host), sp = $('.stamp', host);
  ticks.forEach((li, i) => li.classList.toggle('ok', i <= idx));
  if (sp) sp.classList.toggle('on', idx === n - 1);
  ring(host, s, idx);
}
function ring(host, s, idx) {
  const rg = $('.ring', host); if (!rg || !s.dataset.vals) return;
  const v = s.dataset.vals.split('|'), f = s.dataset.fr.split('|');
  rg.style.setProperty('--rf', idx < 0 ? 0 : f[idx]);
  $('.c b', rg).textContent = idx < 0 ? '0 h' : v[idx];
}
const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
/* Kopfzeile nach dem Laden, nach Schriften und bei jeder Größenänderung neu einordnen, damit das Logo nie im falschen Zustand hängen bleibt */
const navRe = () => { navDk = null; navUpd(); };
addEventListener('load', navRe); addEventListener('pageshow', navRe); addEventListener('resize', navRe);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(navRe);
if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(navUpd)).observe(document.body);
setTimeout(navRe, 400); setTimeout(navRe, 1500);
if (!RM) {
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', () => { vh = innerHeight; scenes.forEach(s => { s._p = undefined; s._i = undefined; }); req(); });
  frame();
} else {
  addEventListener('scroll', navUpd, { passive: true }); navUpd();
  $$('.st').forEach(e => e.classList.add('on', 'done')); $$('.note li').forEach(e => e.classList.add('ok')); $$('.stamp').forEach(e => e.classList.add('on'));
  $$('[data-scene="steps"]').forEach(s => { const h = s.closest('section'); const st = $$('.st', s); ring(h, s, st.length - 1); });
  $$('[data-flow]').forEach(s => { s.style.setProperty('--p', 1); $$(s.dataset.flow, s).forEach(e => e.classList.add('on')); });
  $$('[data-scene="hub"],[data-scene="crew"]').forEach(s => s.style.setProperty('--p', 1));
}
/* Am Handy steht Notiz und Ring nach den Schritten: dort beim Hineinscrollen abhaken */
if (!RM) {
  const mo = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || !mob.matches) return; mo.unobserve(e.target);
    const host = e.target.closest('section'), s = $('[data-scene="steps"]', host);
    if (e.target.classList.contains('note')) {
      const ticks = $$('li', e.target);
      ticks.forEach((li, i) => setTimeout(() => li.classList.add('ok'), 200 + i * 230));
      setTimeout(() => { const sp = $('.stamp', e.target); if (sp) sp.classList.add('on'); }, 260 + ticks.length * 230);
    } else if (s) ring(host, s, $$('.st', s).length - 1);
  }), { rootMargin: '0px 0px -20% 0px' });
  $$('.ts .note,.tl .ring').forEach(el => mo.observe(el));
}

/* Einblenden, Zahlen, Ringe */
const fmt = n => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; const el = e.target; io.unobserve(el); el.classList.add('in');
  if (el.dataset.n) {
    const n = +el.dataset.n, pre = el.dataset.pre || '', suf = el.dataset.s || '', dd = +el.dataset.d || 0;
    const show = v => dd ? v.toFixed(dd).replace('.', ',') : fmt(Math.round(v));
    if (RM) { el.textContent = pre + show(n) + suf; return; }
    let t0; const step = t => { t0 = t0 || t; let q = Math.min(1, (t - t0) / 1600); q = 1 - Math.pow(1 - q, 4); el.textContent = pre + show(n * q) + suf; if (q < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
}), { rootMargin: '0px 0px -10% 0px' });
$$('.rv,.zi,[data-n],.seal,.ms>div,.slots,.g12,.qr,.hstage,.lwf').forEach(el => RM ? el.classList.add('in') : io.observe(el));

/* Video im Startbild */
const v = $('.hs video'), vp = $('.vp');
if (v) {
  if (RM) { v.removeAttribute('autoplay'); v.pause(); if (vp) vp.classList.add('pz'); }
  new IntersectionObserver(es => es.forEach(e => { if (!vp || !vp.classList.contains('pz')) { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); } })).observe(v);
  if (vp) vp.addEventListener('click', () => { const z = vp.classList.toggle('pz'); z ? v.pause() : v.play().catch(() => {}); vp.setAttribute('aria-label', z ? 'Video abspielen' : 'Video anhalten'); });
}

/* Karussells */
$$('.carw').forEach(w => {
  const c = $('.car', w), pv = $('.prev', w), nx = $('.next', w), dots = $('.dots', w);
  const items = [...c.children];
  if (dots) dots.innerHTML = items.map(() => '<i></i>').join('');
  const upd = () => {
    const max = c.scrollWidth - c.clientWidth - 4;
    if (pv) pv.disabled = c.scrollLeft < 4; if (nx) nx.disabled = c.scrollLeft > max;
    const pad = parseFloat(getComputedStyle(c).paddingLeft);
    let k = 0, best = 1e9; items.forEach((it, i) => { const d = Math.abs(it.offsetLeft - pad - c.scrollLeft); if (d < best) { best = d; k = i; } });
    if (c.scrollLeft > max) k = items.length - 1;
    if (dots) [...dots.children].forEach((d, i) => d.classList.toggle('on', i === k));
  };
  const by = dir => c.scrollBy({ left: dir * (items[0].getBoundingClientRect().width + 20), behavior: RM ? 'auto' : 'smooth' });
  if (pv) pv.addEventListener('click', () => by(-1)); if (nx) nx.addEventListener('click', () => by(1));
  c.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true }); addEventListener('resize', upd); upd();
});

/* Hub: Reiter, Seitenleiste und Ansichten laufen synchron, wechseln von selbst, bis jemand klickt */
const hw = $('.hwin');
if (hw) {
  const tb = $$('.htab2 button'), nv = $$('.hsd .nv[data-t]'), pn = $$('.hpane', hw), ds = $('.hdesc'), bar = $('.htab2');
  let cur = 0, auto = !RM && !matchMedia('(max-width:834px)').matches, tm = 0, seen = false;
  const show = (k, user) => {
    cur = k;
    tb.forEach((b, i) => { b.classList.toggle('on', i === k); b.classList.remove('run'); b.setAttribute('aria-selected', i === k); });
    nv.forEach(n => n.classList.toggle('on', +n.dataset.t === k));
    pn.forEach((p, i) => p.classList.toggle('on', i === k));
    if (ds) ds.textContent = tb[k].dataset.d;
    const b = tb[k];
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: RM ? 'auto' : 'smooth' });
    if (user) { auto = false; clearTimeout(tm); }
    if (auto && seen) { void b.offsetWidth; b.classList.add('run'); clearTimeout(tm); tm = setTimeout(() => show((cur + 1) % tb.length), 7000); }
  };
  tb.forEach((b, i) => b.addEventListener('click', () => show(i, true)));
  nv.forEach(n => n.addEventListener('click', () => show(+n.dataset.t, true)));
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { hw.classList.add('in'); if (!seen) { seen = true; show(cur); } else if (auto) show(cur); }
    else { clearTimeout(tm); tb.forEach(b => b.classList.remove('run')); }
  }), { threshold: .35 }).observe(hw);
  if (RM) hw.classList.add('in');
}

/* Umschalter im Vergleich */
$$('.seg').forEach(sg => {
  const bs = $$('button', sg), host = sg.closest('section'), ps = $$('.segp', host);
  bs.forEach((b, i) => b.addEventListener('click', () => {
    bs.forEach((x, j) => { x.classList.toggle('on', j === i); x.setAttribute('aria-selected', j === i); });
    ps.forEach((p, j) => p.classList.toggle('on', j === i));
    $$('.rv', ps[i]).forEach(r => r.classList.add('in'));
  }));
});

/* Selbstcheck */
const ch = $$('#chk input'), cn = $('#cn'), cr = $('#cr'), mt = $('#mt');
if (ch.length) {
  const up = () => {
    const k = ch.filter(c => c.checked).length; cn.textContent = k; $('#chk').classList.toggle('ok', k === ch.length); mt.style.width = (k / ch.length * 100) + '%';
    cr.innerHTML = k === ch.length ? '<b><i class="chk-ok" aria-hidden="true"></i>Passt. Lassen Sie uns reden.</b><p>Alle vier Punkte treffen zu. Alexander Kiraly führt das Analysegespräch persönlich.</p>'
      : k === 0 ? '<b>Nach vier Fragen wissen Sie, ob wir die Richtigen für Sie sind.</b><p>Schalten Sie ein, was zutrifft. Es wird nichts gespeichert oder gesendet.</p>'
      : (ch.filter(c => c.dataset.t).length < ch.length ? '<b>' + k + ' von ' + ch.length + ' treffen zu.</b><p>Schalten Sie alle Punkte ein, die zutreffen. Danach sehen Sie, ob wir passen.</p>' : '<b>Noch nicht ganz.</b><p>Nicht alle Punkte treffen zu. Dann passen wir vermutlich nicht zusammen, das sagen wir Ihnen auch im Gespräch offen.</p>');
  };
  ch.forEach(c => c.addEventListener('change', () => { c.dataset.t = 1; up(); }));
}

/* Formular im Entwurf */
const f = $('#bookf');
if (f) f.addEventListener('submit', e => { e.preventDefault(); $('#done').classList.add('on'); });
}

/* Entwurfs-Umschalter: beim Abwärtsscrollen ausblenden */
(function(){var y=scrollY,t=0,h=document.documentElement;addEventListener('scroll',function(){if(t)return;t=requestAnimationFrame(function(){t=0;var n=scrollY,end=n+innerHeight>=h.scrollHeight-160;if(end||n<120||n<y-6)h.classList.remove('dr-h');else if(n>y+6)h.classList.add('dr-h');y=n})},{passive:true})})();

/* Fußzeile: Spalten am Handy aufklappbar (wie salesdrive.at) */
document.querySelectorAll('.gf-t').forEach(function (b) { b.addEventListener('click', function () { if (!matchMedia('(max-width:734px)').matches) return; var c = b.closest('.gf-col'), o = c.classList.toggle('open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); }); });

/* Entwurfsleiste: aktive Seite in den sichtbaren Bereich holen, wenn die Leiste am Handy wischbar ist */
(function () { var d = document.querySelector('.draft'), o = d && d.querySelector('a.on'); if (d && o && d.scrollWidth > d.clientWidth + 1) d.scrollLeft = o.offsetLeft - (d.clientWidth - o.offsetWidth) / 2; })();

/* Ladezeit: Endlos-Animationen (Logo-Laufband, Karten, Pulse) laufen nur, solange ihr Bereich sichtbar ist. Optik unverändert. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  var els = document.querySelectorAll('.lgx,.sp-mqs,.mapc,.mapw,.ofc,.cso-netw,.sp-g2,.sp-phone-c,.orb,.wave,.cal5,.mk');
  if (!els.length) return;
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('anim-off', !e.isIntersecting); }); }, { rootMargin: '200px 0px' });
  els.forEach(function (el) { io.observe(el); });
})();

/* DACH-Kundenkarte: Tippen öffnet die Kundenstimme, Tippen daneben schließt sie */
(() => {
  const pins = document.querySelectorAll('.dm-pin');
  if (!pins.length) return;
  const close = ex => pins.forEach(p => { if (p !== ex) { p.classList.remove('on'); p.querySelector('.dm-b').setAttribute('aria-expanded', 'false'); } });
  pins.forEach(p => p.querySelector('.dm-b').addEventListener('click', e => {
    e.stopPropagation(); close(p);
    const on = p.classList.toggle('on'); e.currentTarget.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (!on) e.currentTarget.blur();
  }));
  document.addEventListener('click', e => { if (!e.target.closest('.dm-pin')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); document.activeElement && document.activeElement.blur && document.activeElement.closest('.dm-pin') && document.activeElement.blur(); } });
})();

/* Ton-Matrix: Beispiel wählen, Akzentfarbe wechselt; läuft von selbst weiter, bis jemand wählt */
(() => {
  const g = document.querySelector('.tm-g'); if (!g) return;
  const dots = [...g.querySelectorAll('.tm-dot')], tpl = [...g.querySelectorAll('template')];
  const $ = s => g.querySelector(s);
  let cur = 0, auto = !matchMedia('(prefers-reduced-motion: reduce)').matches, timer;
  const set = (i, focus) => {
    cur = (i + dots.length) % dots.length; const t = tpl[cur].dataset;
    dots.forEach((d, n) => { d.setAttribute('aria-selected', n === cur ? 'true' : 'false'); d.tabIndex = n === cur ? 0 : -1; });
    g.style.setProperty('--c', t.c);
    const pl = $('.tm-pl'); pl.style.setProperty('--gx', dots[cur].style.getPropertyValue('--x')); pl.style.setProperty('--gy', dots[cur].style.getPropertyValue('--y'));
    g.classList.add('sw');
    setTimeout(() => {
      $('.tm-tx').textContent = tpl[cur].innerHTML.replace(/&amp;/g, '&');
      $('.tm-st').textContent = t.st; $('.tm-d').textContent = t.d; $('.tm-a').textContent = t.a; $('.tm-t').textContent = t.t; $('.tm-au').textContent = t.au;
      g.classList.remove('sw');
    }, 220);
    if (focus) dots[cur].focus();
  };
  const stop = () => { auto = false; clearInterval(timer); };
  dots.forEach((d, i) => {
    d.addEventListener('click', () => { stop(); set(i); });
    d.addEventListener('keydown', e => {
      if (['ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); stop(); set(cur + 1, true); }
      if (['ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); stop(); set(cur - 1, true); }
    });
  });
  set(0);
  if (auto && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => {
      clearInterval(timer);
      if (e.isIntersecting && auto) timer = setInterval(() => set(cur + 1), 4200);
    }), { threshold: .4 }).observe(g);
  }
})();

/* DSGVO-Sequenz: der Schritt, der die Lesezeile überquert hat, steuert die Bühne */
(() => {
  document.querySelectorAll('[data-dq]').forEach(q => {
    const st = [...q.querySelectorAll('.dq-st')], sc = [...q.querySelectorAll('.dq-sc')], rl = [...q.querySelectorAll('.dq-rail li')];
    let cur = -1, tk = false;
    const set = i => {
      if (i === cur) return; cur = i;
      st.forEach((e, n) => e.classList.toggle('on', n === i));
      sc.forEach((e, n) => e.classList.toggle('on', n === i));
      rl.forEach((e, n) => { e.classList.toggle('on', n === i); e.classList.toggle('done', n < i); });
    };
    const upd = () => {
      tk = false; const line = innerHeight * (innerWidth <= 900 ? .7 : .58); let k = 0;
      st.forEach((e, n) => { if (e.getBoundingClientRect().top < line) k = n; });
      set(k);
    };
    addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener('resize', upd); upd();
  });
})();

/* ADA-Würfel: dreht sich sanft, folgt der Maus, hebt Ebene und Punkt des gewählten Beispiels hervor; Beschriftungen folgen den Punkten in 2D */
(() => {
  const pl = document.querySelector('.tm-pl.ad'); if (!pl) return;
  const planes = [...pl.querySelectorAll('.ad-pl')], pts = [...pl.querySelectorAll('.ad-p')], dots = [...pl.querySelectorAll('.ad-ov .tm-dot')];
  const mark = () => { const i = Math.max(0, dots.findIndex(x => x.getAttribute('aria-selected') === 'true')); const pi = +pts[i].style.getPropertyValue('--pi');
    planes.forEach((p, n) => p.classList.toggle('on', n === pi)); pts.forEach((p, n) => p.classList.toggle('on', n === i)); };
  new MutationObserver(mark).observe(pl, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] }); mark();
  const place = () => { const r = pl.getBoundingClientRect(); pts.forEach((p, i) => { const q = p.querySelector('.tm-pt').getBoundingClientRect();
    dots[i].style.left = (q.left + q.width / 2 - r.left).toFixed(1) + 'px'; dots[i].style.top = (q.top + q.height / 2 - r.top).toFixed(1) + 'px'; }); };
  addEventListener('resize', place); place(); setTimeout(place, 300);
  const RMQ = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rx = -16, ry = -34, tx = rx, ty = ry, bx = -16, by = -34, ox = 0, oy = 0, vis = false, raf = 0, drag = null, idle = 0;
  /* Ziehen mit Maus oder Finger dreht den Würfel (senkrecht scrollt die Seite weiter), Mausposition neigt leicht */
  pl.addEventListener('pointerdown', e => { if (e.target.closest('.tm-dot')) return; drag = { x: e.clientX, y: e.clientY, by, bx, moved: false }; pl.classList.add('drag'); pl.setPointerCapture(e.pointerId); });
  pl.addEventListener('pointermove', e => {
    const r = pl.getBoundingClientRect();
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) > 3) drag.moved = true;
      by = drag.by + dx * .45; bx = Math.max(-60, Math.min(20, drag.bx - dy * .3)); idle = performance.now(); if (!raf) raf = requestAnimationFrame(loop); return; }
    if (e.pointerType === 'mouse') { oy = ((e.clientX - r.left) / r.width - .5) * 14; ox = -((e.clientY - r.top) / r.height - .5) * 8; }
  });
  const end = () => { if (drag) { drag = null; pl.classList.remove('drag'); idle = performance.now(); } };
  pl.addEventListener('pointerup', end); pl.addEventListener('pointercancel', end);
  pl.addEventListener('pointerleave', () => { ox = 0; oy = 0; });
  const loop = t => {
    const sway = RMQ || drag || t - idle < 3500 ? 0 : 1;
    ty = by + oy + sway * Math.sin(t / 2600) * 9; tx = bx + ox + sway * Math.sin(t / 3700) * 4;
    rx += (tx - rx) * (drag ? .25 : .07); ry += (ty - ry) * (drag ? .25 : .07);
    pl.style.setProperty('--rx', rx.toFixed(2) + 'deg'); pl.style.setProperty('--ry', ry.toFixed(2) + 'deg'); place();
    raf = vis && !(RMQ && !drag && Math.abs(tx - rx) + Math.abs(ty - ry) < .05) ? requestAnimationFrame(loop) : 0;
  };
  new IntersectionObserver(es => es.forEach(e => { vis = e.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(loop); }), { rootMargin: '100px' }).observe(pl);
})();

/* Zusammenarbeit: sechs Schritte als Tabs, läuft im Blick automatisch weiter */
(function(){
  var w=document.querySelector('[data-zs]');if(!w)return;
  var tr=w.querySelector('.zs-tr'),tb=[].slice.call(w.querySelectorAll('.zs-t')),pn=[].slice.call(w.querySelectorAll('.zs-s'));
  var cur=0,auto=true,vis=false,t0=0,raf=0,DUR=8000,rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  w.classList.add('rdy');
  function set(i,focus){
    cur=(i+tb.length)%tb.length;
    tb.forEach(function(b,k){var on=k===cur;b.classList.toggle('on',on);b.classList.toggle('dn',k<cur);b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;});
    pn.forEach(function(p,k){p.classList.toggle('on',k===cur);});
    tr.style.setProperty('--p',cur);
    if(focus)tb[cur].focus();
    t0=performance.now();
  }
  function stop(){auto=false;tb.forEach(function(b){b.classList.remove('au');b.style.removeProperty('--zt');});}
  tb.forEach(function(b,k){b.addEventListener('click',function(){stop();set(k);});
    b.addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(e.key==='Home'){d=-cur;}if(e.key==='End'){d=tb.length-1-cur;}if(d){e.preventDefault();stop();set(cur+d,true);}});});
  w.querySelectorAll('.zs-nx[data-go]').forEach(function(n){n.addEventListener('click',function(){stop();set(+n.dataset.go);var r=w.getBoundingClientRect();if(r.top<0)w.scrollIntoView({behavior:rm?'auto':'smooth',block:'start'});});});
  w.addEventListener('pointerdown',function(e){if(e.target.closest('.zs-pn'))stop();});
  function loop(now){raf=0;if(!auto||!vis)return;var f=(now-t0)/DUR;
    if(f>=1){if(cur>=tb.length-1){stop();return;}set(cur+1);f=0;}
    tb[cur].classList.add('au');tb[cur].style.setProperty('--zt',f.toFixed(3));
    tb.forEach(function(b,k){if(k!==cur){b.classList.remove('au');}});
    raf=requestAnimationFrame(loop);}
  if(rm)auto=false;
  if('IntersectionObserver' in window){new IntersectionObserver(function(es){es.forEach(function(e){var v=e.isIntersecting;if(v&&!vis){vis=true;t0=performance.now()-((parseFloat(tb[cur].style.getPropertyValue('--zt'))||0)*DUR);if(auto&&!raf)raf=requestAnimationFrame(loop);}else if(!v){vis=false;}});},{threshold:.45}).observe(w);}
  set(0);
})();

/* Kapitelleiste: zeigt, wo man auf der Seite steht */
(function(){
  var k=document.querySelector('.kap');if(!k)return;
  var a=[].slice.call(k.querySelectorAll('a')),s=a.map(function(x){return document.querySelector(x.getAttribute('href'));});
  var dk=[].slice.call(document.querySelectorAll('section.dark,[data-theme="dark"]'));var tk=0;
  function up(){tk=0;var y=innerHeight*.4,cur=0;
    s.forEach(function(e,i){if(e&&e.getBoundingClientRect().top<=y)cur=i;});
    a.forEach(function(x,i){x.classList.toggle('on',i===cur);x.classList.toggle('dn',i<cur);if(i===cur)x.setAttribute('aria-current','true');else x.removeAttribute('aria-current');});
    k.style.setProperty('--kp',(cur/(a.length-1)).toFixed(3));
    k.classList.toggle('vis',scrollY>innerHeight*.7);
    var r=k.getBoundingClientRect(),m=r.top+r.height/2,d=false;
    dk.forEach(function(e){var b=e.getBoundingClientRect();if(b.top<m&&b.bottom>m)d=true;});k.classList.toggle('drk',d);}
  addEventListener('scroll',function(){if(!tk)tk=requestAnimationFrame(up);},{passive:true});addEventListener('resize',up);up();
})();

/* Zusammenarbeit als Scroll-Sequenz: Linie füllt sich, Schritte leuchten auf */
(function(){
  var q=document.querySelector('[data-zq]');if(!q)return;
  var st=[].slice.call(q.querySelectorAll('.zq-s')),tk=0;
  function up(){tk=0;var r=q.getBoundingClientRect(),m=innerHeight*.62;
    var p=Math.max(0,Math.min(1,(m-r.top)/r.height));q.style.setProperty('--zp',p.toFixed(4));
    st.forEach(function(s){var b=s.getBoundingClientRect();if(b.top<innerHeight*.72)s.classList.add('on');});}
  if(!('IntersectionObserver' in window)||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){st.forEach(function(s){s.classList.add('on');});}
  addEventListener('scroll',function(){if(!tk)tk=requestAnimationFrame(up);},{passive:true});addEventListener('resize',up);up();
})();
/* Startplätze: Monatsnamen ab dem aktuellen Datum */
(function(){var M=['Jänner','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],n=new Date().getMonth();
[].slice.call(document.querySelectorAll('[data-mo]')).forEach(function(e){e.textContent=M[(n+ +e.getAttribute('data-mo'))%12];});})();

/* Karussell im Apple-Stil: klicken, wischen, Pfeiltasten; läuft im Bild von selbst weiter */
(function(){
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,DUR=7000;
  [].slice.call(document.querySelectorAll('[data-ac]')).forEach(function(c){
    var tr=c.querySelector('.ac-tr'),sl=[].slice.call(c.querySelectorAll('.ac-sl')),dt=[].slice.call(c.querySelectorAll('.ac-d')),pp=c.querySelector('.ac-pp');
    var cur=-1,t0=0,el=0,vis=false,paused=RM,ended=false,raf=0,st=0;
    function mark(i){if(i===cur)return;cur=i;
      sl.forEach(function(s,n){var on=n===i;s.classList.toggle('on',on);s.setAttribute('aria-hidden',on?'false':'true');
        [].slice.call(s.querySelectorAll('.dq-sc')).forEach(function(x){if(on){x.classList.remove('on');void x.offsetWidth;}x.classList.add('on');});});
      dt.forEach(function(d,n){d.classList.toggle('on',n===i);d.classList.toggle('done',n<i);if(n===i)d.setAttribute('aria-current','true');else d.removeAttribute('aria-current');});
      el=0;t0=performance.now();}
    function go(i){i=Math.max(0,Math.min(sl.length-1,i));var s=sl[i];tr.scrollTo({left:s.offsetLeft-(tr.clientWidth-s.offsetWidth)/2,behavior:RM?'auto':'smooth'});mark(i);}
    function near(){var m=tr.scrollLeft+tr.clientWidth/2,b=0,bd=1e9;sl.forEach(function(s,n){var d=Math.abs(s.offsetLeft+s.offsetWidth/2-m);if(d<bd){bd=d;b=n;}});return b;}
    function setState(){c.classList.toggle('paused',paused&&!ended);c.classList.toggle('ended',ended);
      pp.setAttribute('aria-label',ended?'Nochmal abspielen':(paused?'Abspielen':'Anhalten'));}
    function tick(now){raf=requestAnimationFrame(tick);if(!vis||paused||ended||document.hidden){t0=now-el;return;}
      el=now-t0;var p=Math.min(1,el/DUR);if(dt[cur])dt[cur].style.setProperty('--p',p.toFixed(3));
      if(p>=1){if(cur<sl.length-1)go(cur+1);else{ended=true;setState();}}}
    var sr=0;tr.addEventListener('scroll',function(){if(sr)return;sr=requestAnimationFrame(function(){sr=0;var n=near();if(n!==cur){mark(n);if(dt[n])dt[n].style.setProperty('--p',0);}});},{passive:true});
    dt.forEach(function(d,n){d.addEventListener('click',function(){ended=false;go(n);setState();});});
    sl.forEach(function(s,n){s.addEventListener('click',function(){if(n!==cur){go(n);}});});
    pp.addEventListener('click',function(){if(ended){ended=false;paused=false;dt.forEach(function(d){d.style.setProperty('--p',0);});go(0);}else paused=!paused;setState();});
    tr.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();go(cur+1);}else if(e.key==='ArrowLeft'){e.preventDefault();go(cur-1);}});
    ['pointerdown','touchstart','wheel'].forEach(function(ev){tr.addEventListener(ev,function(e){if(ev==='wheel'&&Math.abs(e.deltaX)<Math.abs(e.deltaY))return;paused=true;setState();},{passive:true});});
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;},{threshold:.45}).observe(tr);else vis=true;
    mark(0);setState();raf=requestAnimationFrame(tick);
  });
})();

/* Roadmap: geschwungene Laufbahn durch die Schritte, füllt sich beim Scrollen */
(function(){
  var q=document.querySelector('.zq-dark [data-zq]');if(!q)return;
  var sv=q.querySelector('.zq-path');if(!sv)return;
  var pb=sv.querySelector('.b'),pf=sv.querySelector('.f'),dt=sv.querySelector('.d'),L=0,tk=0;
  function build(){var r=q.getBoundingClientRect(),ns=[].slice.call(q.querySelectorAll('.zq-n span')),g=q.querySelector('.zq-goal');
    var pts=ns.map(function(n){var b=n.getBoundingClientRect();return [b.left+b.width/2-r.left,b.top+b.height/2-r.top];});
    if(g){var gb=g.getBoundingClientRect();pts.push([innerWidth<=900&&pts.length?pts[pts.length-1][0]:gb.left+gb.width/2-r.left,gb.top-r.top]);}
    if(pts.length<2)return;var mob=innerWidth<=900,bu=mob?14:120;
    var d='M'+pts[0][0]+' '+(pts[0][1]-40);d+=' L'+pts[0][0]+' '+pts[0][1];
    for(var i=1;i<pts.length;i++){var a=pts[i-1],c=pts[i],s=(i%2?1:-1),h=c[1]-a[1];
      d+=' C'+(a[0]+s*bu)+' '+(a[1]+h*.3)+' '+(c[0]+s*bu)+' '+(c[1]-h*.3)+' '+c[0]+' '+c[1];}
    sv.setAttribute('viewBox','0 0 '+r.width+' '+r.height);pb.setAttribute('d',d);pf.setAttribute('d',d);
    L=pf.getTotalLength();pf.style.strokeDasharray=L+' '+L;up();}
  function up(){tk=0;if(!L)return;var r=q.getBoundingClientRect(),m=innerHeight*.62,p=Math.max(0,Math.min(1,(m-r.top)/r.height));
    pf.style.strokeDashoffset=(L*(1-p)).toFixed(1);var pt=pf.getPointAtLength(L*p);dt.setAttribute('cx',pt.x.toFixed(1));dt.setAttribute('cy',pt.y.toFixed(1));}
  addEventListener('scroll',function(){if(!tk)tk=requestAnimationFrame(up);},{passive:true});
  var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(build,150);});
  addEventListener('load',build);setTimeout(build,600);build();
  if('ResizeObserver' in window)new ResizeObserver(function(){clearTimeout(rt);rt=setTimeout(build,120);}).observe(q);
})();
/* Roadmap V80: Liste links, Bühne rechts (Desktop), Grafik unter dem Text (Handy) */
(function(){var z=document.querySelector('[data-zr]');if(!z)return;
var col=z.querySelector('.zr-col'),rl=z.querySelector('.zr-rl'),fi=rl.querySelector('i'),st=[].slice.call(z.querySelectorAll('.zr-s')),
ns=st.map(function(s){return s.querySelector('.zr-n');}),vs=st.map(function(s){return s.querySelector('.zr-v');}),mv=st.map(function(s){return s.querySelector('.zr-mv');}),
stg=z.querySelector('.zr-stg'),fr=z.querySelector('.zr-st'),cc=z.querySelector('.zr-c :is(b,sd-b)'),tt=z.querySelector('.zr-tt'),sg=[].slice.call(z.querySelectorAll('.zr-sg i')),
mq=window.matchMedia?matchMedia('(min-width:901px)'):{matches:false},RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,cur=-1,tk=0,desk=null;
function geo(){var r=col.getBoundingClientRect(),a=ns[0].getBoundingClientRect(),b=ns[ns.length-1].getBoundingClientRect();
 rl.style.left=(a.left+a.width/2-r.left-.5)+'px';rl.style.top=(a.top+a.height/2-r.top)+'px';rl.style.height=Math.max(0,b.top-a.top)+'px';
 if(desk){var h=0;vs.forEach(function(v){var c=v.firstElementChild;if(c)h=Math.max(h,c.offsetHeight);});stg.style.setProperty('--zrs',(h+8)+'px');z.style.setProperty('--zrh',(h+90)+'px');}}
function place(){var d=!!mq.matches;if(d===desk)return;desk=d;z.classList.toggle('js',d);
 vs.forEach(function(v,i){(d?stg:mv[i]).appendChild(v);v.classList.remove('on');});cur=-1;geo();up();}
function up(){tk=0;var m=innerHeight*(desk?.52:.72),act=-1;
 ns.forEach(function(n,i){if(n.getBoundingClientRect().top<m){act=i;st[i].classList.add('seen');}});
 var rr=rl.getBoundingClientRect(),p=rr.height?Math.max(0,Math.min(1,(m-rr.top)/rr.height)):0;fi.style.transform='scaleY('+p.toFixed(4)+')';
 if(desk){var a=Math.max(0,act);if(a!==cur){cur=a;st.forEach(function(s,i){s.classList.toggle('act',i===a);s.classList.toggle('done',i<a);});
   vs.forEach(function(v,i){v.classList.toggle('on',i===a);});cc.textContent=('0'+(a+1)).slice(-2);tt.textContent=vs[a].getAttribute('data-t');
   sg.forEach(function(g,i){g.classList.toggle('d',i<=a);});}}
 else{st.forEach(function(s,i){s.classList.toggle('act',i===act);if(vs[i].getBoundingClientRect().top<innerHeight*.86)vs[i].classList.add('on');});}}
if(RM&&!mq.matches){st.forEach(function(s,i){s.classList.add('seen');vs[i].classList.add('on');});}
place();addEventListener('scroll',function(){if(!tk)tk=requestAnimationFrame(up);},{passive:true});
var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){place();geo();up();},120);});
addEventListener('load',function(){geo();up();});setTimeout(function(){geo();up();},700);
if('ResizeObserver' in window)new ResizeObserver(function(){clearTimeout(rt);rt=setTimeout(function(){geo();up();},120);}).observe(col);
})();
/* Operativer Start: Hub-Sequenz läuft im Bild in Schleife */
(function(){var z=document.querySelector('.zl2');if(!z)return;var tm=z.querySelector('.zl2-tm');
if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window)){z.classList.add('rm');return;}
var D=4200,st=0,vis=false,t0=0,el=0,sec=108;z.style.setProperty('--zd',D+'ms');
function fmt(s){return ('0'+Math.floor(s/60)).slice(-2)+':'+('0'+s%60).slice(-2);}
function set(n){st=n;z.setAttribute('data-st','x');void z.offsetWidth;z.setAttribute('data-st',String(n));if(n===0){sec=108;tm.textContent=fmt(sec);}el=0;t0=performance.now();}
function tick(now){requestAnimationFrame(tick);if(!vis||document.hidden){t0=now-el;z.style.animationPlayState='paused';return;}el=now-t0;
if(st===0){var s=108+Math.floor(el/1000);if(s!==sec){sec=s;tm.textContent=fmt(sec);}}if(el>=D)set((st+1)%3);}
new IntersectionObserver(function(es){var v=es[0].isIntersecting;if(v&&!vis&&!z.dataset.go){z.dataset.go=1;set(0);}vis=v;z.classList.toggle('pz',!v);},{threshold:.4}).observe(z);
requestAnimationFrame(tick);})();
/* Film auf der Startseite: Vimeo lädt erst nach Klick */
(function(){document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.vs-p');if(!b)return;var id=b.getAttribute('data-v');if(!/^\d+$/.test(id||''))return;
var f=document.createElement('iframe');f.src='https://player.vimeo.com/video/'+id+'?autoplay=1&title=0&byline=0&portrait=0';f.allow='autoplay; fullscreen; picture-in-picture';f.setAttribute('allowfullscreen','');f.title='Film: Kundenstimmen im Zusammenschnitt';
b.parentNode.appendChild(f);b.hidden=true})})();
