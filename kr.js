/* Karriere-Übersicht: Einblende-Animationen (Gehaltsbalken, Training, Karrierepfad, Team) und Stellenfilter. Ohne JS ist alles sichtbar. */
(function () {
  'use strict';
  try {
    var secs = document.querySelectorAll('.krx');
    if (!secs.length) return;
    var red = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var els = document.querySelectorAll('.krx .krx-pay, .krx .krx-path, .krx .krx-avs, .krx .krx-topics');
    if (!red && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.35 });
      [].forEach.call(secs, function (s) { s.classList.add('krx-on'); });
      [].forEach.call(els, function (el) { io.observe(el); });
    } else {
      [].forEach.call(els, function (el) { el.classList.add('in'); });
    }
    /* Stellenfilter */
    [].forEach.call(document.querySelectorAll('.krx-st'), function (root) {
      var fb = [].slice.call(root.querySelectorAll('.krx-filter button'));
      var items = [].slice.call(root.querySelectorAll('.krx-row, .krx-feat'));
      fb.forEach(function (b) {
        b.addEventListener('click', function () {
          var f = b.getAttribute('data-f');
          fb.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          items.forEach(function (r) { r.hidden = !(f === 'alle' || r.getAttribute('data-f') === f); });
          var more = root.querySelector('.krx-more');
          if (more) more.hidden = !root.querySelector('.krx-row:not([hidden])');
        });
      });
    });
  } catch (e) { if (window.console) console.error('karriere', e); }
})();
