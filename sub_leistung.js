/* sub_leistung.js · Kaltakquise-Rechner auf /lohnt-sich. Logik 1:1 wie auf salesdrive.at/lohnt-sich.
   3 Monate = 3.000, 6 Monate = 6.000, 12 Monate = 12.000 Wählversuche. 1,8 % werden Ersttermin, 80 % Show-up, 30 % weiter, 90 % Show-up,
   dann Abschlussrate und Kundenwert. Hochlauf je Woche wie live. Alle Zahlen stehen als [data-k] im HTML. */
(function () {
  'use strict';
  var root = document.getElementById('lsr');
  if (!root) return;
  var aov = document.getElementById('lsr-aov'), rate = document.getElementById('lsr-rate');
  var segs = [].slice.call(root.querySelectorAll('[data-camp]'));
  var bars = [].slice.call(document.querySelectorAll('.sbleistung-fc-b li'));
  var camp = 12;

  function f0(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function f1(n) { var s = n.toFixed(1).split('.'); return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + s[1]; }
  function eur(n) { return f0(n) + ' €'; }
  function ramp(i) { var w = i + 1; return w <= 1 ? 0 : w === 2 ? .12 : w === 3 ? .32 : w === 4 ? .52 : w === 5 ? .70 : w === 6 ? .84 : w === 7 ? .94 : 1; }
  function calc(m, a, r) {
    var n = Math.round(m * 4.345), wv = m * 1000;
    var t = wv * .018, eg = t * .8, av = eg * .3, ah = av * .9, k = ah * r / 100, rev = k * a;
    var w = [], s = 0, i;
    for (i = 0; i < n; i++) { w.push(ramp(i)); s += w[i]; }
    var cum = [], acc = 0;
    for (i = 0; i < n; i++) { acc += t * w[i] / s; cum.push(acc); }
    var mon = [];
    for (var j = 1; j <= m; j++) mon.push(cum[Math.min(n, Math.round(j * 4.345)) - 1] * rev / t);
    return { wv: wv, t: t, eg: eg, av: av, ah: ah, k: k, rev: rev, revM: rev / m, mon: mon };
  }
  function set(k, v) {
    var es = document.querySelectorAll('[data-k="' + k + '"]');
    for (var i = 0; i < es.length; i++) if (es[i].textContent !== v) es[i].textContent = v;
  }
  function render() {
    var a = +aov.value, r = +rate.value, c = calc(camp, a, r), c3 = calc(3, a, r), c6 = calc(6, a, r), c12 = calc(12, a, r);
    set('aov', eur(a)); set('rate', r + ' %'); set('m', String(camp));
    aov.setAttribute('aria-valuetext', f0(a) + ' Euro'); rate.setAttribute('aria-valuetext', r + ' Prozent');
    set('wv', f0(c.wv)); set('t', f0(c.t)); set('eg', f0(c.eg)); set('av', f0(c.av)); set('ah', f0(c.ah));
    set('k', f1(c.k)); set('rev', eur(c.rev)); set('revM', eur(c.revM));
    [[3, c3], [6, c6], [12, c12]].forEach(function (x) { var m = x[0], v = x[1];
      set('t' + m, f0(v.t)); set('k' + m, f1(v.k)); set('r' + m, eur(v.rev)); set('m' + m, eur(v.revM)); });
    set('fc', 'Bis Monat ' + camp + ': ' + eur(c.mon[camp - 1]) + ' Auftragseingang kumuliert');
    var mx = c.mon[camp - 1] || 1;
    bars.forEach(function (li, i) {
      li.hidden = i >= camp;
      if (i < camp) li.firstChild.style.transform = 'scaleY(' + (c.mon[i] / mx).toFixed(4) + ')';
    });
  }
  segs.forEach(function (b) {
    b.addEventListener('click', function () {
      camp = +b.getAttribute('data-camp');
      segs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      render();
    });
  });
  aov.addEventListener('input', render);
  rate.addEventListener('input', render);
  root.classList.add('on');
  render();
})();
