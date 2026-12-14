/* fx-fall.js · Fallstudien: Zahlen zählen einmal hoch, wenn sie ins Bild kommen. Der echte Wert steht immer im HTML. */
(function () {
  'use strict';
  var els = [].slice.call(document.querySelectorAll('[data-fx-n]'));
  if (!els.length || !('IntersectionObserver' in window)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var run = function (el) {
    var n = +el.getAttribute('data-fx-n'), pre = el.getAttribute('data-fx-pre') || '', suf = el.getAttribute('data-fx-suf') || '';
    var fin = el.getAttribute('data-fx-t'), t0 = 0, dur = n < 20 ? 900 : 1700;
    var step = function (t) {
      t0 = t0 || t;
      var q = Math.min(1, (t - t0) / dur); q = 1 - Math.pow(1 - q, 4);
      el.textContent = q < 1 ? pre + fmt(Math.round(n * q)) + suf : fin;
      if (q < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var d = e.target.closest('.fx-tr li') ? 350 + 300 * (+getComputedStyle(e.target.closest('li')).getPropertyValue('--i') || 0) : 0;
      setTimeout(function () { run(e.target); }, d);
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  els.forEach(function (el) {
    el.setAttribute('data-fx-t', el.textContent);
    el.setAttribute('aria-label', el.textContent);
    var n = +el.getAttribute('data-fx-n');
    if (n < 2) return;
    el.textContent = (el.getAttribute('data-fx-pre') || '') + '0' + (el.getAttribute('data-fx-suf') || '');
    io.observe(el);
  });
})();
