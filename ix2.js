/* ix2.js: Startseite, wenige Eingangsanimationen (Zeitleiste, MacBook, Team, Medienkacheln) und die Podcast-Wellenform.
   Ohne JS oder bei reduzierter Bewegung bleibt alles ohne Animation sichtbar. */
(() => {
  const crw = document.querySelector('.crw-st');
  if (crw) crw.classList.add('ax');
  const pod = document.querySelector('.mdpod');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window)) return;
  // Wellenform nur abspielen, solange die Karte zu sehen ist
  if (pod && !RM) new IntersectionObserver(es => es.forEach(e => pod.classList.toggle('pdon', e.isIntersecting))).observe(pod);
  if (RM) return;
  const els = [...document.querySelectorAll('.ax')];
  // Bereits sichtbare oder überscrollte Elemente nicht verstecken (Sprung per Anker, Neuladen mitten auf der Seite)
  const vh = innerHeight;
  els.forEach(el => { if (el.getBoundingClientRect().top < vh * .85) el.classList.add('in'); });
  // Ausgangszustand ohne Übergang setzen, sonst blenden verzögerte Übergänge erst aus und dann wieder ein
  const H = document.documentElement;
  H.classList.add('ix2', 'ix2-0');
  requestAnimationFrame(() => requestAnimationFrame(() => H.classList.remove('ix2-0')));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
  }), { threshold: .25, rootMargin: '0px 0px -8% 0px' });
  els.forEach(el => { if (!el.classList.contains('in')) io.observe(el); });
})();

/* MacBook: Bildschirminhalt als feste 1168x730-Fläche, passend skaliert */
(function(){var s=document.querySelector('#hub .mbp-scr');if(!s)return;function f(){var w=s.clientWidth;if(w)s.style.setProperty('--mbk',(w/1168).toFixed(4))}f();if(window.ResizeObserver)new ResizeObserver(f).observe(s);else addEventListener('resize',f)})();
