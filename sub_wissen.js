/* sub_wissen.js · Wissen: Lesefortschritt (Leiste oben, Prozent in der Seitenleiste) und Seitenleiste,
   die sich der Fensterhöhe anpasst (erst ohne Foto, dann ohne Gesprächskarte). Ohne Abhängigkeiten. */
(function () {
  'use strict';
  var bar = document.querySelector('.mz-pr i');
  if (!bar) return;
  var sec = document.querySelector('.mz-art');
  var art = document.querySelector('.mz-art .sb-art-c');
  var rail = document.querySelector('.mz-art .sb-art-s');
  var pct = document.querySelector('.mz-pct');
  var pw = document.querySelector('.mz-side-p');
  var last = -1, tick = false;
  function fit() {
    if (!sec || !rail) return;
    sec.classList.remove('mz-eng', 'mz-eng2');
    if (rail.scrollHeight > rail.clientHeight + 2) {
      sec.classList.add('mz-eng');
      if (rail.scrollHeight > rail.clientHeight + 2) sec.classList.add('mz-eng2');
    }
  }
  function upd() {
    tick = false;
    var p;
    if (art) {
      var r = art.getBoundingClientRect();
      var h = r.height - innerHeight * 0.55;
      p = h > 0 ? (innerHeight * 0.35 - r.top) / h : 0;
    } else {
      var d = document.documentElement;
      p = scrollY / Math.max(1, d.scrollHeight - innerHeight);
    }
    p = Math.max(0, Math.min(1, p));
    var k = Math.round(p * 100);
    bar.style.setProperty('--p', p.toFixed(4));
    if (k !== last) {
      last = k;
      if (pct) pct.textContent = k + ' %';
      if (pw) pw.style.setProperty('--pw', k + '%');
    }
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener('resize', function () { fit(); upd(); });
  addEventListener('load', fit);
  fit();
  upd();
})();
