/* sub.js · Unterseiten: Inhaltsverzeichnis mit aktiver Markierung, Video per Klick, Trichter. Leise und schnell. */
(function () {
  'use strict';
  var de = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desk = matchMedia('(min-width: 1001px)');

  /* Inhaltsverzeichnis: am Handy zugeklappt, am Desktop offen; aktiver Abschnitt wird markiert */
  var tocs = [].slice.call(document.querySelectorAll('.sb-toc'));
  tocs.forEach(function (t) {
    var d = t.querySelector('details');
    if (d) {
      var sync = function () { d.open = desk.matches; };
      sync();
      if (desk.addEventListener) desk.addEventListener('change', sync);
      t.addEventListener('click', function (e) { if (e.target.closest('a') && !desk.matches) d.open = false; });
    }
  });
  var links = [].slice.call(document.querySelectorAll('.sb-toc a[href^="#"]'));
  var heads = links.map(function (a) { return document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))); });
  if (links.length) {
    var cur = -1, tick = false;
    var upd = function () {
      tick = false;
      var y = 140, k = -1;
      for (var i = 0; i < heads.length; i++) { if (heads[i] && heads[i].getBoundingClientRect().top < y) k = i; }
      if (k !== cur) {
        if (cur > -1) links[cur].classList.remove('on');
        if (k > -1) links[k].classList.add('on');
        cur = k;
      }
    };
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* Video-Statements: Vimeo wird erst nach Klick geladen */
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.sb-vid') : null;
    if (!b) return;
    var id = b.getAttribute('data-v'), h = b.getAttribute('data-h');
    if (!/^\d+$/.test(id || '')) return;
    var f = document.createElement('iframe');
    f.src = 'https://player.vimeo.com/video/' + id + '?' + (h ? 'h=' + encodeURIComponent(h) + '&' : '') + 'autoplay=1&title=0&byline=0&portrait=0';
    f.allow = 'autoplay; fullscreen; picture-in-picture';
    f.setAttribute('allowfullscreen', '');
    f.title = (b.getAttribute('aria-label') || 'Video').replace(/ abspielen$/, '');
    b.parentNode.appendChild(f); b.hidden = true;
  });

  /* Trichter: Balken wachsen einmal, wenn sie ins Bild kommen */
  var tr = [].slice.call(document.querySelectorAll('.sb-tr'));
  if (tr.length && !reduce && 'IntersectionObserver' in window) {
    de.classList.add('sb-anim');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    tr.forEach(function (t) {
      var r = t.getBoundingClientRect();
      if (r.top < innerHeight) t.classList.add('in'); else io.observe(t);
    });
  }
})();
