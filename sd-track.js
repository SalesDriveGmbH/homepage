/* SalesDrive: Cookie-Auswahl und Werbe-Pixel (gleicher Standard wie salesdrive.at)
   Meta-Pixel 1328450886138191 und OpenAI Ads Pixel 68XtHAKwB2dAbFyf7WNDM4 laden erst nach Einwilligung.
   Gleicher Speicher-Schlüssel wie live (localStorage sd_consent: all | essential), damit eine Auswahl beim Umstieg gültig bleibt.
   Außerhalb von salesdrive.at (Vorschau) wird nichts an Meta oder OpenAI gesendet. */
(function () {
  'use strict';
  var KEY = 'sd_consent', el = null, lastFocus = null;
  var H = location.hostname, LIVE = H === 'salesdrive.at' || /\.salesdrive\.at$/.test(H);

  function loadPixel() {
    if (!LIVE) return;
    if (!window.__sdOaiqLoaded) {
      window.__sdOaiqLoaded = 1;
      !function (w, d, st, u) { if (w.oaiq) return; var q = function () { q.q.push(arguments) }; q.q = []; w.oaiq = q; var j = d.createElement(st); j.async = 1; j.src = u; var f = d.getElementsByTagName(st)[0]; f.parentNode.insertBefore(j, f) }(window, document, 'script', 'https://bzrcdn.openai.com/sdk/oaiq.min.js');
      window.oaiq('init', { pixelId: '68XtHAKwB2dAbFyf7WNDM4' });
      if (window.__sdOaiqQ) { window.__sdOaiqQ.forEach(function (a) { window.oaiq.apply(null, a) }); window.__sdOaiqQ = []; }
    }
    if (window.__sdPixelLoaded || !window.__sdPixelSrc) return;
    window.__sdPixelLoaded = 1;
    var t = document.createElement('script'); t.async = true; t.src = window.__sdPixelSrc;
    document.head.appendChild(t);
  }
  window.__sdOaiqTrack = function () {
    var a = [].slice.call(arguments);
    if (window.__sdOaiqLoaded && window.oaiq) window.oaiq.apply(null, a);
    else (window.__sdOaiqQ = window.__sdOaiqQ || []).push(a);
  };
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }

  var CSS = '.sdc{position:fixed;z-index:2147483000;left:20px;bottom:20px;width:min(440px,calc(100vw - 40px));font:400 15px/1.5 Manrope,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#15171c;'
    + 'background:#fff;border-radius:24px;box-shadow:0 0 0 1px rgba(16,24,40,.07),0 2px 4px rgba(16,24,40,.04),0 30px 70px -24px rgba(16,24,40,.38);padding:22px 22px 20px;'
    + 'opacity:0;transform:translateY(16px) scale(.98);transition:opacity .45s cubic-bezier(.2,.7,.2,1),transform .55s cubic-bezier(.2,.7,.2,1)}'
    + '.sdc.on{opacity:1;transform:none}.sdc *{box-sizing:border-box}'
    + '.sdc-top{display:flex;gap:14px;align-items:flex-start}'
    + '.sdc-ic{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(160deg,#eaf4ff,#d9ebff);box-shadow:inset 0 0 0 1px rgba(46,140,255,.18)}'
    + '.sdc-ic svg{width:24px;height:24px}'
    + '.sdc h2{margin:1px 0 4px;font:700 18px/1.25 Manrope,system-ui,sans-serif;letter-spacing:-.02em;color:#15171c}'
    + '.sdc p{margin:0;font-size:14.5px;line-height:1.55;color:#4b5565}'
    + '.sdc a{color:#1f6fe0;text-decoration:underline;text-underline-offset:2px}'
    + '.sdc-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}'
    + '.sdc button{font:700 15px/1 Manrope,system-ui,sans-serif;letter-spacing:-.01em;border-radius:980px;min-height:48px;padding:0 18px;cursor:pointer;transition:filter .2s,transform .15s,background .2s,border-color .2s}'
    + '.sdc button:active{transform:scale(.97)}'
    + '.sdc button:focus-visible{outline:2px solid #1f6fe0;outline-offset:3px}'
    + '.sdc-ok{border:0;color:#fff;background:linear-gradient(180deg,#2f8cff,#1f6fe0);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 12px 24px -12px rgba(46,140,255,.7)}'
    + '.sdc-ok:hover{filter:brightness(1.07)}'
    + '.sdc-no{border:1px solid #d5dbe4;background:#fff;color:#15171c}.sdc-no:hover{border-color:#9aa6b8}'
    + '.sdc-more{display:block;margin:12px auto 0;background:none!important;border:0!important;min-height:0!important;padding:4px 6px!important;font-weight:600!important;font-size:14px!important;color:#4b5565;text-decoration:underline;text-underline-offset:3px}'
    + '.sdc-more:hover{color:#15171c}'
    + '.sdc-set{display:none;margin-top:16px;border-top:1px solid #e6ebf2;padding-top:6px}'
    + '.sdc.is-set .sdc-set{display:block}.sdc.is-set .sdc-more{display:none}'
    + '.sdc-cat{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:12px 0;border-bottom:1px solid #eef1f5}'
    + '.sdc-cat:last-child{border-bottom:0}'
    + '.sdc-cat b{font-size:15px;color:#15171c}.sdc-cat small{grid-column:1/-1;font-size:13px;line-height:1.5;color:#6b7280}'
    + '.sdc-on{font-size:12.5px;font-weight:700;color:#1a7f39;background:#ecf8f0;border-radius:980px;padding:5px 10px}'
    + '.sdc-sw{position:relative;width:48px;height:28px;flex:none}'
    + '.sdc-sw input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer;z-index:1}'
    + '.sdc-sw i{position:absolute;inset:0;border-radius:980px;background:#d5dbe4;transition:background .25s}'
    + '.sdc-sw i::after{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(16,24,40,.25);transition:transform .25s cubic-bezier(.2,.7,.2,1)}'
    + '.sdc-sw input:checked+i{background:#1f6fe0}.sdc-sw input:checked+i::after{transform:translateX(20px)}'
    + '.sdc-sw input:focus-visible+i{outline:2px solid #1f6fe0;outline-offset:2px}'
    + '.sdc-save{display:none;width:100%;margin-top:10px;border:1px solid #15171c!important;background:#15171c!important;color:#fff!important}'
    + '.sdc.is-set .sdc-save{display:block}'
    + '@media(max-width:560px){.sdc{left:10px;right:10px;bottom:10px;width:auto;padding:18px 16px 14px;border-radius:22px}.sdc-ic{width:38px;height:38px;border-radius:12px}.sdc-ic svg{width:21px;height:21px}.sdc h2{font-size:17px}.sdc p{font-size:14px}.sdc-row{margin-top:14px}.sdc.is-set{max-height:calc(100vh - 20px);overflow:auto}}'
    + '@media(prefers-reduced-motion:reduce){.sdc{transition:opacity .2s;transform:none}}';

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="#1f6fe0" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="M12 3a9 9 0 1 0 9 9 3 3 0 0 1-3.5-3A3 3 0 0 1 14 5.5 3 3 0 0 1 12 3z"/>'
    + '<circle cx="8.5" cy="10.5" r="1" fill="#1f6fe0"/><circle cx="12" cy="15.5" r="1" fill="#1f6fe0"/><circle cx="15.8" cy="12.5" r=".9" fill="#1f6fe0"/><circle cx="8" cy="15" r=".8" fill="#1f6fe0"/></svg>';

  function hide() {
    if (!el) return;
    var e = el; el = null;
    e.classList.remove('on');
    setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 450);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (x) {}
  }
  function decide(v) { store(v); if (v === 'all') loadPixel(); hide(); }

  function banner(settings) {
    if (el) { if (settings) el.classList.add('is-set'); return; }
    if (!document.getElementById('sdc-css')) {
      var css = document.createElement('style'); css.id = 'sdc-css'; css.textContent = CSS; document.head.appendChild(css);
    }
    var ds = /datenschutz/.test(location.pathname) ? '#cookies' : '/datenschutz#cookies';
    var mk = read() === 'all';
    el = document.createElement('div');
    el.className = 'sdc' + (settings ? ' is-set' : '');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'false');
    el.setAttribute('aria-labelledby', 'sdc-h'); el.setAttribute('aria-describedby', 'sdc-t');
    el.innerHTML = '<div class="sdc-top"><span class="sdc-ic">' + ICON + '</span><div>'
      + '<h2 id="sdc-h">Darf es ein Cookie sein?</h2>'
      + '<p id="sdc-t">Wir möchten messen, ob unsere Werbung wirkt. Dafür nutzen wir den Meta-Pixel und den OpenAI Ads Pixel, aber nur mit Ihrer Zustimmung. Mehr in der <a href="' + ds + '">Datenschutzerklärung</a>.</p>'
      + '</div></div>'
      + '<div class="sdc-set" id="sdc-set">'
      + '<div class="sdc-cat"><b>Notwendig</b><span class="sdc-on">Immer aktiv</span><small>Speichert Ihre Auswahl und Ihre Eingaben im Formular, solange der Browser offen ist. Kein Tracking.</small></div>'
      + '<label class="sdc-cat"><b>Marketing</b><span class="sdc-sw"><input type="checkbox" id="sdc-mk" aria-label="Marketing erlauben"' + (mk ? ' checked' : '') + '><i></i></span>'
      + '<small>Meta-Pixel (Meta Platforms Ireland Ltd.) und OpenAI Ads Pixel (OpenAI) zur Messung, ob eine Anzeige zu einer Anfrage geführt hat. Eine Übermittlung in die USA ist möglich.</small></label>'
      + '<button type="button" class="sdc-save">Auswahl speichern</button>'
      + '</div>'
      + '<div class="sdc-row"><button type="button" class="sdc-no">Nur notwendige</button><button type="button" class="sdc-ok">Alle akzeptieren</button></div>'
      + '<button type="button" class="sdc-more" aria-controls="sdc-set" aria-expanded="false">Einstellungen</button>';
    document.body.appendChild(el);
    var q = function (s) { return el.querySelector(s); };
    q('.sdc-ok').addEventListener('click', function () { decide('all'); });
    q('.sdc-no').addEventListener('click', function () { decide('essential'); });
    q('.sdc-more').addEventListener('click', function () { el.classList.add('is-set'); this.setAttribute('aria-expanded', 'true'); q('#sdc-mk').focus(); });
    q('.sdc-save').addEventListener('click', function () { decide(q('#sdc-mk').checked ? 'all' : 'essential'); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Escape' && read()) hide(); });
    var shown = false, show = function () { if (!shown && el) { shown = true; el.classList.add('on'); } };
    requestAnimationFrame(function () { requestAnimationFrame(show); });
    setTimeout(show, 400);
    if (settings) setTimeout(function () { var b = el && el.querySelector('#sdc-mk'); if (b) b.focus(); }, 60);
  }
  window.sdConsentOpen = function () { lastFocus = document.activeElement; banner(true); };

  function wire() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-sd-consent],[data-rc-consent]');
      if (!t) return;
      e.preventDefault();
      window.sdConsentOpen();
    });
  }

  var c = read();
  if (c === 'all') loadPixel();
  function boot() { wire(); if (!c) banner(false); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
