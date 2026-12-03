(function(){
'use strict';
var red=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Logo-Laufband: Streifen doppelt für nahtlose Schleife */
[].forEach.call(document.querySelectorAll('.mq .tk'),function(t){t.innerHTML+=t.innerHTML});
/* Analyse-Instrument */
var ins=document.querySelector('[data-ins]');
if(ins){
 var wave=ins.querySelector('.wave'),N=110,seed=7,bars=[];
 function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
 var hot0=Math.round(N*.58),hot1=Math.round(N*.68);
 for(var i=0;i<N;i++){var e=.25+.75*Math.abs(Math.sin(i/6.5))*(.55+.45*rnd());var b=document.createElement('i');b.style.height=Math.max(8,Math.round(e*100))+'%';wave.appendChild(b);bars.push(b)}
 var ph=document.createElement('span');ph.className='ph';wave.appendChild(ph);
 var pin=ins.querySelector('.pin');pin.style.left=((hot0+hot1)/2/N*100)+'%';
 var lines=[].slice.call(ins.querySelectorAll('.ln')),cuts=[0,.24,.52,.62];
 var fills=[].slice.call(ins.querySelectorAll('.bar div i'));
 var clock=ins.querySelector('[data-clock]'),DUR=14000,t0=null;
 function frame(ts){
  if(t0===null)t0=ts;var p=((ts-t0)%DUR)/DUR;
  ph.style.left=(p*100)+'%';
  var k=Math.floor(p*N);
  for(var j=0;j<N;j++){var c=j<=k?(j>=hot0&&j<=hot1?'hot':'on'):'';if(bars[j].className!==c)bars[j].className=c}
  pin.classList.toggle('show',p>hot0/N);
  lines.forEach(function(l,ix){l.classList.toggle('on',p>=cuts[ix])});
  if(clock){var s=Math.floor(p*184);clock.textContent=Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
  requestAnimationFrame(frame)}
 function done(){bars.forEach(function(b,j){b.className=j>=hot0&&j<=hot1?'hot':'on'});ph.style.left='100%';pin.classList.add('show');lines.forEach(function(l){l.classList.add('on')})}
 setTimeout(function(){fills.forEach(function(f){f.style.width=f.getAttribute('data-v')+'%'})},300);
 if(red)done();else requestAnimationFrame(frame);
}
/* Zeitachse füllt sich beim Scrollen */
var ax=document.querySelector('[data-axis]');
if(ax){var steps=[].slice.call(ax.querySelectorAll('.st'));
 function upd(){var r=ax.getBoundingClientRect(),vh=innerHeight;var p=Math.min(1,Math.max(0,(vh*.85-r.top)/(r.height+vh*.35)));if(red)p=1;ax.style.setProperty('--p',(p*100)+'%');steps.forEach(function(s,i){s.classList.toggle('on',p>=i/steps.length+.02)})}
 addEventListener('scroll',upd,{passive:true});upd()}
/* Formulare im Entwurf */
[].forEach.call(document.querySelectorAll('form[data-draft]'),function(f){f.addEventListener('submit',function(e){e.preventDefault();var o=f.querySelector('.ok');if(o)o.hidden=false})});
})();
