/* Startbereich-Varianten: Zähler, Neigung, Film-Pause, Kalender-Schleife */
(function(){
  var h=document.querySelector('.hv');if(!h)return;
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fmt(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');}
  [].slice.call(h.querySelectorAll('[data-c]')).forEach(function(b){
    var to=+b.dataset.c,s=b.dataset.s||'';if(RM)return;var t0=null,D=1800;
    function f(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/D);p=1-Math.pow(1-p,3);b.textContent=fmt(Math.round(to*p))+s;if(p<1)requestAnimationFrame(f);}
    setTimeout(function(){requestAnimationFrame(f);},500);
  });
  /* A: Neigung mit der Maus, Kalender füllt sich immer wieder */
  if(h.classList.contains('hva')){
    var tl=h.querySelector('.hva-tilt');
    if(!RM&&tl&&matchMedia('(hover:hover)').matches){h.addEventListener('pointermove',function(e){var r=h.getBoundingClientRect();tl.style.setProperty('--my',((e.clientX-r.left)/r.width-.5).toFixed(3));tl.style.setProperty('--mx',((e.clientY-r.top)/r.height-.5).toFixed(3));});}
    if(!RM)setInterval(function(){if(document.hidden)return;h.classList.add('rs');void h.offsetWidth;h.classList.remove('rs');},11000);
  }
  /* C: Gesprächsdauer läuft, Gespräch beginnt alle 14 Sekunden neu */
  var tm=h.querySelector('[data-tm]');
  if(tm&&!RM){var t0=Date.now();setInterval(function(){var s=Math.floor((Date.now()-t0)/1000)%60;tm.textContent='00:'+(s<10?'0':'')+s;},1000);
    setInterval(function(){if(document.hidden)return;h.classList.add('rs');void h.offsetWidth;h.classList.remove('rs');t0=Date.now();},14000);}
  /* C: Hintergrundfilm anhalten */
  var v=h.querySelector('.hvc-vid video'),pz=h.querySelector('.hvc-pz');
  if(v&&pz){
    function st(p){pz.setAttribute('aria-pressed',p?'true':'false');pz.setAttribute('aria-label',p?'Hintergrundfilm abspielen':'Hintergrundfilm anhalten');}
    if(RM){v.pause();v.removeAttribute('autoplay');st(true);}
    pz.addEventListener('click',function(){if(v.paused){v.play();st(false);}else{v.pause();st(true);}});
  }
  /* Bausequenz: läuft in Schleife neu */
  var lp=+h.getAttribute('data-loop');
  if(lp&&!RM)setInterval(function(){if(document.hidden)return;h.classList.add('rs');void h.offsetWidth;h.classList.remove('rs');},lp);
})();
