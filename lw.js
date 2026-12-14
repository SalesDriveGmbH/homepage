/* Logo-Wand #kunden: Pause-Knopf für das mobile Laufband (WCAG 2.2.2). Ohne JS bleibt der Knopf verborgen. */
(function(){var w=document.querySelector('.lgx'),b=document.querySelector('.lgx-p');if(!w||!b)return;b.parentNode.hidden=false;
b.addEventListener('click',function(){var on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on?'true':'false');w.classList.toggle('is-paused',on)})})();
