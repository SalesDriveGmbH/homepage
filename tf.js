/* Kostenloses Analysegespräch (formular.html). Gleicher Ablauf wie salesdrive.at/formular, Termin direkt auf der Seite (kein externer Kalender).
   Live (Hostname salesdrive.at): POST /api/lead, GET /api/termin/slots, POST /api/termin.
   Überall sonst (Vorschau, file://): keine Netzwerkaufrufe, Demo-Termine, Buchung wird simuliert.
   Vorgaben für die noch zu bauenden Endpunkte (der Client allein ist keine Sicherung):
   - POST /api/lead wie bisher. Erfolg nur bei HTTP 2xx und ok !== false; lead_id wird an /api/termin weitergegeben.
   - GET /api/termin/slots?von&bis: freie Zeiten aus Alexanders Calendly-Ereignis (api/termin/slots.js). Live zeigt der Kalender
     genau diese Zeiten, Arbeitszeiten, Puffer und Sperrtage stellt Alexander in Calendly ein.
   - POST /api/termin: bucht nur für High-Leads. Der Server sucht den Lead in Close (lead_id, sonst E-Mail) und prüft dort
     "Lead-Qualitaet: high" bzw. Umsatz nicht "Unter 1 Mio €". Das Feld qualitaet aus dem Browser zählt nicht.
     409 = Zeit inzwischen vergeben. Antwort möglichst { ok: true, uid: <iCalUID des Kalendereintrags> }, damit die .ics-Datei
     und die Einladung denselben Termin meinen und Kalender ihn nicht doppelt eintragen. */
(function () {
'use strict';
var root = document.getElementById('tf');
if (!root) return;
function init() { try {
var form = document.getElementById('tf-form'), panes = document.getElementById('tf-panes');
var H = location.hostname || '';
var LIVE = H === 'salesdrive.at' || /\.salesdrive\.at$/.test(H);
var RED = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)').matches : false;
var QUELLE = 'website-2027';
var TEL_SD = '+43 720 257 253';
/* V105: anonyme Schrittmessung (/api/funnel -> Supabase website_funnel_events). Keine Cookies, keine
   personenbezogenen Daten: Sitzungs-ID nur im Arbeitsspeicher, bei Auswahlfragen nur der Antwortschlüssel. */
var FT = (function () {
  var sid = ''; for (var x = 0; x < 16; x++) sid += 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.floor(Math.random() * 36));
  var q = [], t = 0, u = null; try { u = new URLSearchParams(location.search); } catch (_) {}
  var ref = ''; try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (_) {}
  var meta = { sid: sid, d: (window.matchMedia && matchMedia('(max-width: 700px)').matches) ? 'mobile' : 'desktop',
    src: (u && u.get('utm_source')) || (ref && ref !== location.hostname ? ref : (ref ? 'intern' : 'direkt')), cmp: (u && u.get('utm_campaign')) || '' };
  function flush() { if (!q.length) return; var b = JSON.stringify({ sid: meta.sid, d: meta.d, src: meta.src, cmp: meta.cmp, ev: q.splice(0, 20) });
    if (!LIVE) { (window.__sdFunnel = window.__sdFunnel || []).push(JSON.parse(b)); return; }
    try { if (navigator.sendBeacon && navigator.sendBeacon('/api/funnel', new Blob([b], { type: 'application/json' }))) return; } catch (_) {}
    try { fetch('/api/funnel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: b, keepalive: true }); } catch (_) {} }
  function push(e, s, i, v) { q.push({ e: e, s: s || null, i: typeof i === 'number' ? i : null, v: v || null }); clearTimeout(t); t = setTimeout(flush, 700); }
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  return { push: push, flush: flush };
})();
FT.push('start'); FT.push('step', 'angebot', 0);
root.setAttribute('data-mode', LIVE ? 'live' : 'demo');
if (!LIVE) [].forEach.call(root.querySelectorAll('.tf-demo'), function (n) { n.hidden = false; });

function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
function inp(k) { return document.getElementById('tf-' + k); }
/* Ländervorwahl: Auswahl plus Nummer ergeben die vollständige Nummer. Wer selbst +.. oder 00.. eintippt, behält seine Eingabe. */
var ccEl = document.getElementById('tf-cc');
function fullTel(v) { v = String(v || '').trim().replace(/\(0\)/g, ' ').replace(/^00/, '+'); if (!v) return '';
  if (v.charAt(0) === '+') return v.replace(/^\+\s*(4[139])[\s\/.-]*0+/, '+$1 ').replace(/\s+/g, ' ');
  var cc = ccEl ? ccEl.value : ''; if (!cc) return v; var n = v.replace(/\D/g, '');
  if (n.length >= 12 && n.indexOf(cc.slice(1)) === 0) return cc + ' ' + n.slice(2).replace(/^0+/, '');
  return cc + ' ' + v.replace(/^[\s(]*0+\)?\s*/, '').replace(/\s+/g, ' '); }
/* Passt die Nummer zum gewählten Land? Sonst einmal nachfragen, bevor es weitergeht. */
var telJa = '';
function telFrage(v) { var m = /^\+(4[139])(\d+)$/.exec(v.replace(/[^\d+]/g, '')); if (!m) return ''; var c = m[1], n = m[2], l = '', f = { 43: 'Österreich', 49: 'Deutschland', 41: 'die Schweiz' };
  if (c !== '49' && /^1[567]\d{8,9}$/.test(n)) l = '49'; else if (c !== '43' && /^6(50|60|64|76|77|78)\d{6,8}$/.test(n)) l = '43'; else if (c !== '41' && /^7[5-9]\d{7}$/.test(n)) l = '41';
  return l ? 'Das sieht nach einer Handynummer für ' + f[l] + ' aus, gewählt ist ' + f[c] + '. Bitte prüfen Sie das Land. Stimmt alles, klicken Sie noch einmal auf Weiter.' : ''; }
function ccShow() { if (!ccEl) return; ccEl.parentNode.setAttribute('data-cc', ccEl.value); ccEl.parentNode.querySelector('.tf-cc-v').textContent = ccEl.value; }

var PS = $$('.tf-pane', panes);
function paneIx(step) { for (var i = 0; i < PS.length; i++) if (PS[i].getAttribute('data-step') === step) return i; return -1; }
var N = paneIx('final');            /* 6 Fragen-Panes davor */
var P_TERMIN = paneIx('termin'), P_DONE = paneIx('done'), P_RR = paneIx('rueckruf'), P_ABS = paneIx('absage'), P_NEIN = paneIx('nein'), P_U = paneIx('umsatz'), P_W = paneIx('wert'), P_U2 = paneIx('umsatz2'), absFrom = 0;

/* ---------- Werte exakt wie im bisherigen Formular (Payload, sessionStorage). Nicht ändern: Daten für das CRM. ---------- */
var D = String.fromCharCode(8211); /* Halbgeviertstrich wie in den bisherigen Antwortwerten */
var V = {
/* V100 (Vorgabe Lukas): nur noch Ja/Nein-Grenzen, darunter direkte Absage ohne Senden */
umsatz: { u1: 'Unter 2 Mio €', u2: 'Über 2 Mio €' },
wert: { w1: 'Unter 5.000 €', w2: 'Über 5.000 €' },
umsatz2: { v1: 'Unter 500.000 €', v2: '500.000 € bis 2 Mio €' },
kanal: { k1: 'Empfehlungen', k2: 'Website und Werbung', k3: 'Eigene Kaltakquise', k4: 'Messen und Netzwerk' },
angebot: { a1: 'Beratung / Dienstleistung', a2: 'Software / SaaS', a3: 'Produkt / Industrie', a4: 'Etwas anderes' },
ziel: { z1: '5' + D + '10 pro Monat', z2: '10' + D + '20 pro Monat', z3: '20' + D + '40 pro Monat', z4: 'So viele wie möglich' }
};
var CH = ['angebot', 'kanal', 'umsatz', 'wert', 'umsatz2'], TX = ['name', 'firma', 'email', 'phone'], ALL = CH.concat(TX);
var st = { umsatz: '', umsatz2: '', angebot: '', kanal: '', wert: '', ziel: '', name: '', firma: '', email: '', phone: '' };
var cur = 0, far = 0, timer = 0, arrowT = 0, sending = false, booking = false;
var DK = 'sd_form_draft3', TK = 'sd_termin';
function ss(k, v) { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (_) {} }
function sg(k) { try { return sessionStorage.getItem(k); } catch (_) { return null; } }
function label(k, v) { var r = $('input[name="' + k + '"][value="' + v + '"]', panes); if (!r) return ''; var t = r.parentNode.querySelector('.tf-tile-t'); return t ? t.textContent.trim() : ''; }

var IC = {
chk: '<svg viewBox="0 0 24 24"><path d="M5 12.5 9.5 17 19 7.5"/></svg>',
warn: '<svg viewBox="0 0 24 24"><path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.1"/></svg>',
info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.1"/></svg>'
};

/* ---------- Fehleranzeige ---------- */
function errEl(box) { return box.classList.contains('tf-field') || box.classList.contains('tf-tiles') ? $('.tf-err', box) : null; }
function invalid(box, msg) {
  var e = errEl(box); box.classList.remove('is-ok'); box.classList.add('is-bad');
  if (e) { $('span', e).textContent = msg; e.setAttribute('role', 'alert'); }
  var c = box.classList.contains('tf-field') ? $('input', box) : null;
  if (c && e) { c.setAttribute('aria-invalid', 'true'); var d = (c.getAttribute('aria-describedby') || '').split(' ').filter(Boolean); if (d.indexOf(e.id) < 0) { d.push(e.id); c.setAttribute('aria-describedby', d.join(' ')); } }
  if (!RED) { box.classList.remove('tf-shake'); void box.offsetWidth; box.classList.add('tf-shake'); }
}
function clearBox(box) { box.classList.remove('is-bad', 'is-ok', 'tf-shake'); var e = errEl(box); if (e) { $('span', e).textContent = ''; e.removeAttribute('role'); } var c = $('input.tf-in', box); if (c) c.removeAttribute('aria-invalid'); }
function validBox(box) { clearBox(box); box.classList.add('is-ok'); }

/* ---------- Prüfregeln (wie bisher: Pflicht, E-Mail-Muster, mind. 6 Ziffern) ---------- */
var RULE = {
name: function (v) { return v ? '' : 'Bitte geben Sie Ihren Namen an.'; },
firma: function (v) { if (!v) return 'Bitte geben Sie Ihre Website an.'; return /\S\.\S/.test(v) && !/\s/.test(v) ? '' : 'Bitte prüfen Sie die Website, zum Beispiel ihrefirma.at.'; },
email: function (v) { if (!v) return 'Bitte geben Sie Ihre E-Mail-Adresse an.'; return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Bitte prüfen Sie die E-Mail-Adresse, zum Beispiel name@firma.at.'; },
phone: function (v) { if (!v) return 'Bitte geben Sie Ihre Telefonnummer an.'; if (v.charAt(0) !== '+') return 'Bitte wählen Sie zuerst Ihr Land aus.'; return /^\+[1-9]\d{7,14}$/.test(v.replace(/[^\d+]/g, '')) ? '' : 'Bitte geben Sie eine vollständige Telefonnummer an.'; }
};
function check(el, show) { var k = el.getAttribute('data-k'), v = k === 'phone' ? fullTel(el.value) : el.value.trim(), m = RULE[k](v), box = el.closest('.tf-field');
  if (!m) { if (v) validBox(box); else clearBox(box); } else if (show) invalid(box, m); else clearBox(box); return m; }
function paneOk(i) { var s = PS[i] && PS[i].getAttribute('data-step');
  if (s === 'wert') return st.umsatz === 'u1' || !!st.wert;
  if (s === 'umsatz2') return st.umsatz !== 'u1' || !!st.umsatz2;
  if (s === 'umsatz' || s === 'angebot' || s === 'kanal' || s === 'ziel') return !!st[s];
  if (s === 'wer') return !RULE.name(st.name);
  if (s === 'web') return !RULE.firma(st.firma);
  if (s === 'mail') return !RULE.email(st.email);
  if (s === 'kontakt') return !RULE.phone(st.phone);
  return true; }
function firstOpen() { for (var i = 0; i < N; i++) if (!paneOk(i)) return i; return N; }
var low = function () { return false; }; /* V100: wer nicht passt, bekommt direkt die Absage */
/* V106 (Lukas 17.12.2026): unter 2 Mio € geht jede Anfrage an uns, wir entscheiden selbst über den Rückruf. Ab 2 Mio € direkt zum Termin, auch bei kleinem Kundenwert. */
function dqOf(k, v) { return k === 'umsatz2'; }
function neinOf(k, v) { return false; }

/* ---------- Sofort-Feedback (Kriterien laut Qualifizierung, wie live) ---------- */
var ICO = { ok: 'chk', warn: 'warn', info: 'info', note: 'chk' };
function fbFor(k, v) {
  if (k === 'umsatz') return v === 'u1'
    ? { t: 'note', a: 1, h: 'Notiert.', p: 'Dazu noch eine kurze Rückfrage.' }
    : { t: 'ok', a: 1, h: 'Passt.', p: 'Wir arbeiten mit B2B-Unternehmen ab 2 Millionen € Jahresumsatz.' };
  if (k === 'umsatz2') return { t: 'info', a: 0, h: 'Danke.', p: 'Wir sehen uns Ihre Angaben in Ruhe an. Gleich sehen Sie, wie es weitergeht.' };
  if (k === 'wert') return v === 'w1'
    ? { t: 'ok', a: 1, h: 'Notiert.', p: 'Was das für eine Kampagne bedeutet, klären wir im Gespräch.' }
    : { t: 'ok', a: 1, h: 'Passt.', p: 'Genau für solche Angebote telefonieren wir.' };
  if (k === 'kanal') return { t: 'ok', a: 1, h: 'Gut zu wissen.', p: v === 'k1' ? 'Empfehlungen sind wertvoll, aber planbar sind sie nicht. Genau diese Lücke schließt eine Kampagne.'
    : v === 'k2' ? 'Dann kommen Anfragen von selbst. Am Telefon erreichen wir zusätzlich die Entscheider, die nie aktiv suchen würden.'
    : v === 'k3' ? 'Dann wissen Sie, wie viel Zeit das kostet. Genau diesen Teil nehmen wir Ihrem Team ab.'
    : 'Persönlicher Kontakt wirkt. Am Telefon erreichen wir dieselben Entscheider, jede Woche statt ein paar Mal im Jahr.' };
  if (k === 'angebot') return v === 'a4'
    ? { t: 'info', a: 0, h: 'Kurz zur Einordnung:', p: 'Wir arbeiten nur im B2B und im DACH-Raum. Endkundengeschäft (B2C), Coachings, Online-Kurse und Märkte außerhalb des DACH-Raums schließen wir aus.' }
    : { t: 'ok', a: 1, h: 'Gut.', p: 'Wir telefonieren für B2B-Angebote im DACH-Raum, die Beratung brauchen.' };
  return { t: 'note', a: 1, h: 'Notiert.', p: 'Was realistisch ist, hängt von Markt und Angebot ab. Das rechnen wir im Gespräch mit Ihnen durch.' };
}
function goLabel(btn, txt) { var s = $('span', btn); if (s && s.textContent !== txt) s.textContent = txt; }
function showFb(pane, k, v, reveal) {
  var fb = $('.tf-fb', pane); if (!fb) return null; var go = $('.tf-go', pane);
  if (!v) { fb.classList.remove('on'); if (go) { goLabel(go, 'Weiter'); go.classList.remove('tf-att'); } return null; }
  var d = fbFor(k, v); fb.setAttribute('data-t', d.t);
  $('.tf-fb-ic', fb).innerHTML = IC[ICO[d.t]];
  var p = $('p', fb); p.textContent = ''; var b = document.createElement('b'); b.textContent = d.h + ' '; p.appendChild(b); p.appendChild(document.createTextNode(d.p));
  fb.classList.add('on');
  if (go) { goLabel(go, d.a ? 'Weiter' : (dqOf(k, v) || neinOf(k, v)) ? 'Weiter' : 'Verstanden, weiter'); go.classList.toggle('tf-att', !d.a); }
  if (go && !d.a && reveal) setTimeout(function () { var r = go.getBoundingClientRect(); if (r.bottom > innerHeight - 12) { try { go.scrollIntoView({ block: 'end', behavior: RED ? 'auto' : 'smooth' }); } catch (_) {} } }, 420);
  return d;
}

/* ---------- Pass ---------- */
var pass = document.getElementById('tf-pass'), passw = document.getElementById('tf-passw'), pst = document.getElementById('tf-pst');
function passVal(k, anim) {
  var b = $('.tf-pf[data-k="' + k + '"]', pass); if (!b) return; var vEl = $('.tf-pf-v', b), v = st[k];
  var txt = CH.indexOf(k) >= 0 ? (v ? label(k, v) : '') : v;
  if (vEl.textContent !== txt) { vEl.textContent = txt; if (anim && txt && !RED) { vEl.classList.remove('tf-new'); void vEl.offsetWidth; vEl.classList.add('tf-new'); } }
  if (k === 'umsatz2' || k === 'wert') { var lb = $('.tf-pf-l', b), bd = $('.tf-pf-b', lb); if (!bd) { bd = document.createElement('span'); bd.className = 'tf-pf-b'; lb.appendChild(bd); }
    var dq = dqOf(k, v); bd.className = 'tf-pf-b' + (txt ? (dq ? ' tf-w' : ' tf-o') : ''); bd.textContent = txt ? (dq ? 'passt nicht' : 'passt') : ''; }
  var i = +b.getAttribute('data-go'); b.disabled = !(txt && i <= far && cur <= N); b.classList.toggle('is-v', !!txt);
  b.setAttribute('aria-label', (b.getAttribute('data-l') || '') + (txt ? ': ' + txt + (b.disabled ? '' : '. Ändern') : ': noch offen'));
}
function passAll() { ALL.forEach(function (k) { passVal(k, false); }); }
function passState() {
  var open = 0; for (var i = 0; i < N; i++) if (!paneOk(i)) open++;
  var any = false; ALL.forEach(function (k) { if (st[k]) any = true; }); pass.classList.toggle('has-f', any);
  var ready = open === 0, t;
  if (cur === P_DONE) t = 'Termin gebucht';
  else if (cur === P_RR) t = 'Anfrage gesendet';
  else if (cur === P_ABS) t = 'Wir melden uns';
  else if (cur === P_NEIN) t = 'Passt leider nicht';
  else if (ready) t = low() ? 'Bereit zum Absenden' : 'Bereit zur Terminwahl';
  else t = open === 1 ? 'Noch 1 Frage' : 'Noch ' + open + ' Fragen';
  pst.textContent = t; pass.classList.toggle('is-ready', ready);
}

/* ---------- Fortschritt + Zustände ---------- */
var prog = document.getElementById('tf-prog'), pn = document.getElementById('tf-pn'), pr = document.getElementById('tf-pr'), bar = $('.tf-bar', prog);
function ui() {
  var v = cur < N ? Math.max(.06, cur / (N + 1)) : cur === N ? N / (N + 1) : cur === P_TERMIN ? .94 : 1;
  bar.style.setProperty('--v', v.toFixed(3)); bar.setAttribute('aria-valuenow', String(Math.round(v * 100)));
  if (cur < N) pn.innerHTML = 'Frage <b>' + (cur === P_U2 ? P_W + 1 : cur + 1) + '</b> von ' + (N - 1);
  else if (cur === N) pn.innerHTML = '<b>Zusammenfassung</b>';
  else if (cur === P_TERMIN) pn.innerHTML = '<b>Termin wählen</b>';
  else if (cur === P_ABS) pn.innerHTML = '<b>Ihr nächster Schritt</b>';
  else if (cur === P_NEIN) pn.innerHTML = '<b>Ergebnis</b>';
  else pn.innerHTML = '<b>Fertig</b>';
  pr.textContent = cur === 0 ? 'rund 60 Sekunden' : (cur === P_W || cur === P_U2) ? 'Letzte Frage' : cur === N ? (low() ? 'Nur noch absenden' : 'Nur noch der Termin') : cur === P_TERMIN ? '20 Minuten, telefonisch' : '';
  root.setAttribute('data-step', String(cur)); root.setAttribute('data-q', low() ? 'low' : 'high'); root.classList.toggle('is-end', cur >= N);
  if (cur === N) final();
  passAll(); passState(); place();
}
var NEXT_HI = '<li><div><b>Termin wählen</b><span>Tag und Uhrzeit direkt hier auf der Seite.</span></div></li><li><div><b>Einladung per E-Mail</b><span>Die Kalendereinladung kommt sofort in Ihr Postfach.</span></div></li><li><div><b>Ihr Analysegespräch</b><span>20 Minuten am Telefon. Wir prüfen ehrlich, ob die Voraussetzungen passen.</span></div></li>';
var NEXT_LO = '<li><div><b>Anfrage senden</b><span>Ein Klick, dann sind Ihre Angaben bei uns.</span></div></li><li><div><b>Alexander ruft Sie an</b><span>Unter der Nummer, die Sie angegeben haben.</span></div></li><li><div><b>Ehrliche Einschätzung</b><span>Ob eine Kampagne für Sie passt, sagen wir Ihnen offen.</span></div></li>';
function final() {
  var lo = low();
  document.getElementById('tf-final-g').textContent = lo ? 'Jetzt nur noch absenden.' : 'Jetzt nur noch Ihr Termin.';
  document.getElementById('tf-final-s').textContent = lo ? 'Nach dem Absenden ruft Alexander Sie an. Sie müssen keinen Termin buchen.' : 'Im nächsten Schritt wählen Sie Tag und Uhrzeit für Ihr Analysegespräch mit Alexander. Direkt hier auf der Seite.';
  document.getElementById('tf-next').innerHTML = lo ? NEXT_LO : NEXT_HI;
  goLabel(document.getElementById('tf-send'), lo ? 'Anfrage senden' : 'Weiter zur Terminwahl');
  var ul = document.getElementById('tf-fit'); ul.innerHTML = '';
  function li(t, txt) { var l = document.createElement('li'); l.className = t === 'ok' ? 'tf-o' : 'tf-w'; l.innerHTML = '<span class="tf-fb-ic" aria-hidden="true">' + IC[t === 'ok' ? 'chk' : 'warn'] + '</span>'; var s = document.createElement('span'); s.textContent = txt; l.appendChild(s); ul.appendChild(l); }
  li('ok', 'Ihr Jahresumsatz passt zu unseren Kriterien. Den Rest klären wir im Gespräch.');
  if (st.angebot === 'a4') li('warn', 'Voraussetzung ist ein B2B-Angebot im DACH-Raum.');
}
/* Pass: Desktop rechts, mobil in der Zusammenfassung */
var mq = window.matchMedia ? matchMedia('(max-width: 1099px)') : null, slot = document.getElementById('tf-passslot'), side = $('.tf-side');
function place() { var want = (mq && mq.matches && cur === N) ? slot : side; if (passw.parentNode === want) return; if (want === side) side.insertBefore(passw, side.firstChild); else slot.appendChild(passw); }
if (mq) { if (mq.addEventListener) mq.addEventListener('change', place); else if (mq.addListener) mq.addListener(place); }

/* ---------- Speichern im Browser (nur diese Sitzung) ---------- */
function save() { var d = { v: 1, step: Math.min(cur, N) }; if (cur === P_ABS && !absDone) d.step = absFrom; if (cur === P_NEIN) d.step = P_U2; ALL.forEach(function (k) { d[k] = st[k]; }); ss(DK, JSON.stringify(d)); }
function restore() {
  var d = null; try { d = JSON.parse(sg(DK) || 'null'); } catch (_) {}
  if (!d || d.v !== 1) { var f = null; try { f = JSON.parse(sg('sd_form') || 'null'); } catch (_) {}
    if (f && typeof f === 'object') { d = { v: 1 }; CH.forEach(function (k) { for (var x in V[k]) if (V[k][x] === f[k]) d[k] = x; }); TX.forEach(function (k) { if (f[k]) d[k] = String(f[k]); }); } }
  if (!d) return false; var any = false;
  CH.forEach(function (k) { if (d[k] && V[k][d[k]]) { st[k] = d[k]; var r = $('input[name="' + k + '"][value="' + d[k] + '"]', panes); if (r) { r.checked = true; any = true; } } });
  TX.forEach(function (k) { if (typeof d[k] === 'string' && d[k]) { st[k] = d[k].trim(); inp(k).value = d[k]; any = true; } });
  var cm = /^(\+4[139])\s*(.*)$/.exec(st.phone || ''); if (cm && ccEl) { ccEl.value = cm[1]; inp('phone').value = cm[2]; ccShow(); }
  st.phone = fullTel(inp('phone').value); tip();
  return any;
}

/* ---------- Navigation ---------- */
function focusPane(i, field) {
  var p = PS[i], t = null;
  if (field) t = $$('.tf-in', p).filter(function (x) { return !x.value.trim(); })[0] || $('.tf-in', p);
  if (!t) t = $('.tf-q, .tf-done-h', p);
  if (t) setTimeout(function () { try { t.focus({ preventScroll: true }); } catch (_) {} }, RED ? 0 : 60);
}
function show(i, back) {
  PS.forEach(function (p, j) { var on = j === i; p.hidden = !on; p.classList.toggle('on', on); p.classList.remove('in-f', 'in-b'); });
  if (!RED) { void PS[i].offsetWidth; PS[i].classList.add(back ? 'in-b' : 'in-f'); }
}
function go(i, back, focusField, quiet) {
  if (i < 0 || i >= PS.length || i === cur) return; clearTimeout(timer);
  var top = root.getBoundingClientRect().top + scrollY - 90;
  if (scrollY > top + 4) { try { scrollTo({ top: Math.max(0, top), behavior: 'auto' }); } catch (_) { scrollTo(0, Math.max(0, top)); } }
  hideToast(); show(i, back); cur = i; FT.push('step', PS[i].getAttribute('data-step'), i);
  if (i === P_TERMIN) FT.push('outcome', 'termin', i, 'termin'); else if (i === P_ABS) FT.push('outcome', 'absage', i, 'dd'); else if (i === P_NEIN) FT.push('outcome', 'nein', i, 'nein'); if (i > far && i <= N) far = i; save(); ui();
  if (!quiet) focusPane(i, focusField); /* beim Wiederherstellen nach Neuladen keinen Fokus setzen */
  if (i === P_TERMIN) termInit();
}
function next() {
  clearTimeout(timer); if (sending || booking) return;
  var p = PS[cur], s = p.getAttribute('data-step');
  if (s === 'final') { send(); return; }
  if (s === 'absage') { send(document.getElementById('tf-abs-send'), true); return; }
  if (s === 'termin') { book(); return; }
  if (cur > N) return;
  var fs = $('.tf-tiles[data-k]', p);
  if (fs) { if (!$('input:checked', fs)) { invalid(fs, 'Bitte wählen Sie eine Antwort.'); var r0 = $('input', fs); try { r0.focus(); } catch (_) {} return; }
    if (neinOf(s, st[s])) { go(P_NEIN, false); return; }
    if (dqOf(s, st[s])) { absage(s); return; }
    if (s === 'umsatz') { go(st.umsatz === 'u1' ? P_U2 : P_W, false); return; }
    if (s === 'wert') { send($('.tf-go', p)); return; } }
  else { var bad = null; $$('.tf-in', p).forEach(function (el) { var k = el.getAttribute('data-k'); st[k] = k === 'phone' ? fullTel(el.value) : el.value.trim(); if (check(el, true) && !bad) bad = el;
      if (k === 'phone' && !bad) { tip(); var tq = telFrage(st.phone); if (tq && telJa !== st.phone) { telJa = st.phone; invalid(el.closest('.tf-field'), tq); bad = el; } } });
    if (bad) { try { bad.focus(); } catch (_) {} return; } }
  /* Wer schon bis zur Zusammenfassung kam und über den Pass zurückspringt, landet danach wieder dort (oder bei der ersten offenen Frage) */
  var t = far >= N ? firstOpen() : cur + 1; if (t <= cur) t = cur + 1;
  /* V83: nach der letzten Frage direkt zur Terminwahl, ohne Zwischenseite */
  if (t === N) { send($('.tf-go', p)); return; }
  go(t, false, !!(PS[t] && $('.tf-in', PS[t])));
}
var absDone = false;
function absage(k) {
  absFrom = cur;
  document.getElementById('tf-abs-s').textContent = k === 'wert'
    ? 'Eine laufende Kampagne rechnet sich meist erst ab einem Kundenwert von 5.000 €.'
    : 'Eine laufende Kampagne passt meist erst ab 2 Millionen € Jahresumsatz ins Budget.';
  go(P_ABS, false);
}
function absSent() {
  absDone = true; FT.push('outcome', 'absage', P_ABS, 'dd_sent'); FT.flush(); document.getElementById('tf-abs-pre').hidden = true; document.getElementById('tf-abs-ok').hidden = false;
  var h = document.getElementById('tf-abs-h'); h.innerHTML = 'Danke, Ihre Anfrage <span class="gr2">ist bei uns.</span>'; try { h.focus({ preventScroll: true }); } catch (_) {}
  passState();
}
var absBack = document.getElementById('tf-abs-back');
if (absBack) absBack.addEventListener('click', function () { go(absFrom, true); });
var neinBack = document.getElementById('tf-nein-back'); if (neinBack) neinBack.addEventListener('click', function () { go(P_U2, true); });
form.addEventListener('submit', function (e) { e.preventDefault(); next(); });
panes.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-back]'); if (!b) return; e.preventDefault();
  if (cur === P_TERMIN) { go(P_W, true, true); return; }
  if (cur === P_U2 || cur === P_W) { go(P_U, true); return; } go(cur - 1, true, !!$('.tf-in', PS[cur - 1])); });
panes.addEventListener('keydown', function (e) { var t = e.target; if (!t || t.type !== 'radio' || !t.closest('.tf-tiles')) return;
  if (/^Arrow/.test(e.key)) arrowT = Date.now();
  if (e.key === 'Enter') { e.preventDefault(); if (!t.checked) { arrowT = Date.now(); t.checked = true; t.dispatchEvent(new Event('change', { bubbles: true })); } next(); } });
panes.addEventListener('change', function (e) { var r = e.target; if (!r || r.type !== 'radio') return; var fs = r.closest('.tf-tiles'), k = fs && fs.getAttribute('data-k'); if (!k) return;
  if (fs.closest('.tf-pane') !== PS[cur]) { var keep = st[k] ? $('input[name="' + k + '"][value="' + st[k] + '"]', panes) : null; if (keep) keep.checked = true; else r.checked = false; return; }
  st[k] = r.value; clearBox(fs); save(); passVal(k, true); passState(); FT.push('answer', k, cur, r.value);
  var d = showFb(PS[cur], k, r.value, true); clearTimeout(timer);
  if (d && d.a && Date.now() - arrowT > 250) { var here = cur; timer = setTimeout(function () { if (cur === here) next(); }, RED ? 120 : 260); }
});
/* Tastatur: A bis D wählen die Antwort der aktiven Frage */
document.addEventListener('keydown', function (e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return; var t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== 'radio')) return;
  var ch = (e.key || '').toUpperCase(); if (ch.length !== 1 || ch < 'A' || ch > 'D') return;
  var g = PS[cur] && $('.tf-tiles[data-k]', PS[cur]); if (!g) return;
  var r = $$('input[type=radio]', g)[ch.charCodeAt(0) - 65]; if (!r) return;
  e.preventDefault(); r.click(); try { r.focus(); } catch (_) {}
}, true);
$$('.tf-in', panes).forEach(function (el) { var k = el.getAttribute('data-k');
  el.addEventListener('input', function () { st[k] = k === 'phone' ? fullTel(el.value) : el.value.trim(); save(); passVal(k, false); passState(); var f = el.closest('.tf-field'); if (f.classList.contains('is-bad') || f.classList.contains('is-ok')) check(el, false); });
  el.addEventListener('change', function () { passVal(k, true); });
  el.addEventListener('blur', function () { if (el.value.trim() && !(k === 'phone' && telJa === st.phone && el.closest('.tf-field').classList.contains('is-bad'))) check(el, true); if (k === 'phone') tip(); });
  if (k === 'phone') el.addEventListener('input', function () { var m = /^(\+|00)\s*(4[139])/.exec(el.value.trim()); if (m && ccEl && ccEl.value !== '+' + m[2]) { ccEl.value = '+' + m[2]; ccShow(); } tip(); });
  if (k === 'phone' && ccEl) ccEl.addEventListener('change', function () { ccShow(); if (/^(\+|00)\s*4[139]/.test(el.value.trim())) el.value = el.value.trim().replace(/^(\+|00)\s*4[139]\s*/, ''); st.phone = fullTel(el.value); save(); passVal('phone', false); passState(); if (el.value.trim()) check(el, true); tip(); });
  el.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; var all = $$('.tf-in', el.closest('.tf-pane')), i = all.indexOf(el);
    if (i < all.length - 1 && !RULE[k](el.value.trim())) { e.preventDefault(); all[i + 1].focus(); } });
});
$$('.tf-pf', pass).forEach(function (b) { if (b.tagName !== 'BUTTON') return; b.addEventListener('click', function () { var i = +b.getAttribute('data-go'); if (i <= far && cur <= N) go(i, i < cur, !!$('.tf-in', PS[i])); }); });
/* Unter dem Feld steht immer die vollständige Nummer, unter der wir anrufen */
var phH = document.getElementById('tf-h-phone'), phT0 = phH ? phH.textContent : '';
function tip() { if (!phH) return; var ok = st.phone && !RULE.phone(st.phone), txt = ok ? 'Wir rufen Sie an unter ' + st.phone : phT0;
  phH.classList.toggle('tf-tel-ok', !!ok); if (phH.textContent !== txt) phH.textContent = txt; }

function busy(btn, on) { btn.classList.toggle('is-busy', on); btn.setAttribute('aria-busy', on ? 'true' : 'false'); btn.disabled = !!on; }
function setErr(id, msg) { var e = document.getElementById(id); e.textContent = msg || ''; e.classList.toggle('on', !!msg); }

/* ---------- Absenden: Payload identisch zum bisherigen Formular, Quelle website-2027 ---------- */
function answersNow() {
  var a = {}; a.umsatz = V.umsatz[st.umsatz]; a.angebot = V.angebot[st.angebot]; a.ziel = V.ziel[st.ziel];
  a.name = st.name; a.firma = st.firma; a.email = st.email; a.phone = st.phone;
  a.wert = V.wert[st.wert]; a.kanal = V.kanal[st.kanal]; a.umsatz2 = V.umsatz2[st.umsatz2];
  a.quality = st.umsatz === 'u1' ? 'low' : 'high'; return a;
}
function leadBody(a) {
  var _n = (a.name || '').trim(), _p = _n.split(/\s+/);
  return JSON.stringify({ vorname: _p[0] || _n || '-', nachname: _p.slice(1).join(' ') || _p[0] || '-', email: a.email || '', telefon: a.phone || '', firma: a.firma || '-', umsatz: a.umsatz || '', quelle: QUELLE,
    anliegen: [a.angebot ? ('Angebot: ' + a.angebot) : '', a.wert ? ('Kundenwert: ' + a.wert) : '', a.kanal ? ('Neukunden bisher: ' + a.kanal) : '', a.umsatz2 ? ('Umsatz genauer: ' + a.umsatz2) : '', a.ziel ? ('Ziel pro Monat: ' + a.ziel) : '', ('Lead-Qualitaet: ' + a.quality), a.quality === 'low' ? 'Unter 2 Mio: Rückruf entscheiden' : ''].filter(Boolean).join('\n'), page: '/formular', qualitaet: a.quality, kundenwert: a.wert || '' });
}
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function post(url, body) {
  var ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
  return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: body, signal: ctl ? ctl.signal : undefined })
    .then(function (r) { clearTimeout(tm); return r; }, function (e) { clearTimeout(tm); throw e; });
}
function send(srcBtn, dq) {
  if (sending) return; for (var i = 0; i < (dq ? absFrom + 1 : N); i++) if (!paneOk(i)) { go(i, true, true); return; }
  var a = answersNow(); ss('sd_form', JSON.stringify(a));
  var body = leadBody(a), sent = sg('sd_lead_sig');
  function after() { sending = false; busy(btn, false); if (a.quality === 'low') { if (cur !== P_ABS) absage(st.umsatz === 'u1' ? 'umsatz2' : 'wert'); absSent(); } else { if (LIVE) { try { if (window.fbq) fbq('track', 'InitiateCheckout', { lead_quality: a.quality, content_name: 'Terminseite' }); } catch (e) {} } go(P_TERMIN, false); } }
  var btn = srcBtn || document.getElementById('tf-send'); setErr('tf-send-err', '');
  /* Gleiche Angaben schon gesendet (zum Beispiel nach Zurück)? Dann kein zweiter Lead, kein zweites Lead-Event. */
  if (sent === body) { after(); return; }
  sending = true; busy(btn, true);
  var req = LIVE
    ? post('/api/lead', body).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json().catch(function () { return {}; }).then(function (j) { if (j && j.ok === false) throw new Error('lead'); return j || {}; });
      })
    : wait(RED ? 100 : 200).then(function () { return {}; });
  req.then(function (j) {
    if (j && j.lead_id) ss('sd_lead_id', String(j.lead_id));
    if (LIVE) {
      try { if (window.fbq) fbq('track', 'Lead', { lead_quality: a.quality, content_name: 'Analysegespraech-Formular' }); } catch (e) {}
      try { (window.__sdOaiqTrack || function () { (window.__sdOaiqQ = window.__sdOaiqQ || []).push([].slice.call(arguments)); })('measure', 'checkout_started', { type: 'contents' }); } catch (e) {}
    }
    ss('sd_lead_sig', body); after();
  }, function () {
    sending = false; busy(btn, false); if (srcBtn && !dq) go(N, false);
    setErr(dq ? 'tf-abs-err' : 'tf-send-err', 'Das Senden hat nicht geklappt. Bitte versuchen Sie es noch einmal oder rufen Sie uns an: ' + TEL_SD + '.');
  });
}

/* =====================================================================================
   Terminwahl: nächste 10 Werktage (Mo bis Fr, ohne gesetzliche Feiertage in Österreich), Wiener Zeit,
   frühestens am nächsten Werktag. 20 Minuten, Beginn 09:00 bis 16:30 alle 30 Minuten.
   ===================================================================================== */
var WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], WDS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
var MON = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
var MONS = ['Jän.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
var TIMES = []; for (var hh = 9; hh < 17; hh++) { TIMES.push(p2(hh) + ':00'); TIMES.push(p2(hh) + ':30'); }
var DAUER = 20;
function p2(n) { return (n < 10 ? '0' : '') + n; }
function ymd(t) { var d = new Date(t); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); }
/* Sommerzeit in der EU: letzter Sonntag im März bis letzter Sonntag im Oktober (01:00 UTC) */
function lastSun(y, m) { var d = new Date(Date.UTC(y, m + 1, 0)); return Date.UTC(y, m, d.getUTCDate() - d.getUTCDay(), 1); }
function viennaOff(utcMs) { var y = new Date(utcMs).getUTCFullYear(); return (utcMs >= lastSun(y, 2) && utcMs < lastSun(y, 9)) ? 120 : 60; }
function viennaParts(utcMs) { var d = new Date(utcMs + viennaOff(utcMs) * 6e4); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes() }; }
function isoVienna(day, time) { /* day 'YYYY-MM-DD', time 'HH:MM' -> ISO mit Wiener Offset */
  var y = +day.slice(0, 4), m = +day.slice(5, 7), d = +day.slice(8, 10), h = +time.slice(0, 2), mi = +time.slice(3, 5);
  var off = viennaOff(Date.UTC(y, m - 1, d, h, mi) - 60 * 6e4);
  return day + 'T' + time + ':00+' + p2(off / 60) + ':00';
}
function keyOf(iso) { var t = Date.parse(iso); if (isNaN(t)) return ''; var v = viennaParts(t); return v.y + '-' + p2(v.m) + '-' + p2(v.d) + 'T' + p2(v.h) + ':' + p2(v.mi); }
function easter(y) { var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return Date.UTC(y, mo - 1, da); }
function holidaysAT(y) { var e = easter(y), dd = 864e5, o = {};
  /* gesetzliche Feiertage plus 24.12. und 31.12. (Büro zu) */
  ['01-01', '01-06', '05-01', '08-15', '10-26', '11-01', '12-08', '12-24', '12-25', '12-26', '12-31'].forEach(function (s) { o[y + '-' + s] = 1; });
  [1, 39, 50, 60].forEach(function (n) { o[ymd(e + n * dd)] = 1; }); return o; }
function workdays(n) {
  var now = viennaParts(Date.now()), t = Date.UTC(now.y, now.m - 1, now.d), out = [], hol = {}, guard = 0;
  while (out.length < n && guard++ < 60) { t += 864e5; var dt = new Date(t), wd = dt.getUTCDay(), y = dt.getUTCFullYear();
    if (!hol[y]) hol[y] = holidaysAT(y); var s = ymd(t); if (wd === 0 || wd === 6 || hol[y][s]) continue;
    out.push({ key: s, wd: wd, d: dt.getUTCDate(), m: dt.getUTCMonth(), y: y }); }
  return out;
}
/* Demo: feste Pseudo-Belegung je Tag und Uhrzeit, damit die Vorschau immer gleich aussieht */
function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function demoSlots(days) { var out = []; days.forEach(function (d, di) { TIMES.forEach(function (tm) { var x = hash(d.key + tm) % 100; if (x >= (di === 0 ? 55 : 38)) out.push(isoVienna(d.key, tm)); }); }); return out; }

var DAYS = [], FREE = {}, selDay = '', selTime = '', loaded = false, loading = false;
var slotsSt = document.getElementById('tf-slots-st');
function say(t) { if (slotsSt && slotsSt.textContent !== t) slotsSt.textContent = t; }
var daysEl = document.getElementById('tf-days'), slotsEl = document.getElementById('tf-slots'), pickT = document.getElementById('tf-pick-t'), bookBtn = document.getElementById('tf-book');
function dayLong(d) { return WD[d.wd] + ', ' + d.d + '. ' + MON[d.m]; }
function dayOf(k) { for (var i = 0; i < DAYS.length; i++) if (DAYS[i].key === k) return DAYS[i]; return null; }
function endTime(t) { var m = +t.slice(0, 2) * 60 + +t.slice(3, 5) + DAUER; return p2(Math.floor(m / 60)) + ':' + p2(m % 60); }
function freeCount(k) { var n = 0; TIMES.forEach(function (t) { if (FREE[k + 'T' + t]) n++; }); return n; }
/* V107 (Lukas 17.12.2026): Echte Verknappung. Alexander gibt pro Tag nur PRO_TAG Zeiten für Analysegespräche frei:
   immer die früheste, dazu je eine aus dem späteren Vormittag und dem Nachmittag (je Tag fest, nicht zufällig pro Aufruf). */
var PRO_TAG = 3;
function capSlots() { DAYS.forEach(function (d) { var ts = TIMES.filter(function (t) { return FREE[d.key + 'T' + t]; }); if (ts.length <= PRO_TAG) return;
  var keep = [ts[0]], seg = (ts.length - 1) / (PRO_TAG - 1);
  for (var i = 1; i < PRO_TAG; i++) { var a = Math.floor(1 + (i - 1) * seg), b = Math.max(a + 1, Math.floor(1 + i * seg)); keep.push(ts[a + hash(d.key + i) % (b - a)]); }
  ts.forEach(function (t) { if (keep.indexOf(t) < 0) delete FREE[d.key + 'T' + t]; }); }); }
function termInit() { if (!loaded && !loading) loadSlots(); else renderDays(); updPick(); }
function wkOf(k) { var t = Date.parse(k + 'T12:00:00Z'), wd = new Date(t).getUTCDay(); return ymd(t - ((wd + 6) % 7) * 864e5); }
function wkName(w) { var n = viennaParts(Date.now()), t0 = Date.UTC(n.y, n.m - 1, n.d), w0 = wkOf(ymd(t0)), diff = Math.round((Date.parse(w + 'T12:00:00Z') - Date.parse(w0 + 'T12:00:00Z')) / 6048e5);
  return diff <= 0 ? 'Diese Woche' : diff === 1 ? 'Nächste Woche' : diff === 2 ? 'Übernächste Woche' : 'In ' + diff + ' Wochen'; }
function wkRange(w) { var t = Date.parse(w + 'T12:00:00Z'), a = new Date(t), e = new Date(t + 4 * 864e5); return a.getUTCDate() + '.' + (a.getUTCMonth() !== e.getUTCMonth() ? ' ' + MONS[a.getUTCMonth()] : '') + ' bis ' + e.getUTCDate() + '. ' + MONS[e.getUTCMonth()]; }
var selWk = '', wkEl = document.getElementById('tf-wk'), nextEl = document.getElementById('tf-soon-g');
function freeDays() { return DAYS.filter(function (d) { return !loaded || freeCount(d.key) > 0; }); }
function weeks() { var o = []; freeDays().forEach(function (d) { var w = wkOf(d.key); if (o.indexOf(w) < 0) o.push(w); }); return o; }
function renderWeeks() {
  var ws = weeks(); if (ws.indexOf(selWk) < 0) selWk = selDay ? wkOf(selDay) : (ws[0] || '');
  wkEl.innerHTML = ''; wkEl.hidden = ws.length < 2;
  ws.forEach(function (w) { var b = document.createElement('button'); b.type = 'button'; b.className = 'tf-wk-b'; b.setAttribute('aria-pressed', w === selWk ? 'true' : 'false'); b.dataset.w = w;
    b.innerHTML = '<b>' + wkName(w) + '</b><span>' + wkRange(w) + '</span>'; wkEl.appendChild(b); });
}
function nextSlots(n) { var o = []; for (var i = 0; i < DAYS.length && o.length < n; i++) for (var j = 0; j < TIMES.length && o.length < n; j++) if (FREE[DAYS[i].key + 'T' + TIMES[j]]) o.push({ d: DAYS[i], t: TIMES[j] }); return o; }
function relDay(d) { var n = viennaParts(Date.now()), tm = ymd(Date.UTC(n.y, n.m - 1, n.d) + 864e5); return (d.key === tm ? 'Morgen' : WD[d.wd]) + ', ' + d.d + '. ' + MON[d.m]; }
function renderNext() {
  nextEl.innerHTML = '';
  if (!loaded) { for (var i = 0; i < 3; i++) { var s = document.createElement('span'); s.className = 'tf-nx tf-sk'; nextEl.appendChild(s); } return; }
  var l = nextSlots(3); document.getElementById('tf-soon').hidden = !l.length;
  l.forEach(function (x, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'tf-nx' + (i === 0 ? ' is-first' : '');
    var on = selDay === x.d.key && selTime === x.t; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.dataset.d = x.d.key; b.dataset.t = x.t;
    b.innerHTML = (i === 0 ? '<i>Frühester Termin</i>' : '') + '<b>' + x.t + ' Uhr</b><span>' + relDay(x.d) + '</span>';
    b.setAttribute('aria-label', relDay(x.d) + ', ' + x.t + ' Uhr'); nextEl.appendChild(b); });
}
function renderDays() {
  renderWeeks(); renderNext(); daysEl.innerHTML = '';
  freeDays().filter(function (d) { return !selWk || wkOf(d.key) === selWk; }).forEach(function (d) { var n = loaded ? freeCount(d.key) : 0;
    var l = document.createElement('label'); l.className = 'tf-day';
    l.innerHTML = '<input type="radio" name="tf-day" value="' + d.key + '"' + (selDay === d.key ? ' checked' : '') + '><span class="tf-day-w">' + WDS[d.wd] + '</span><span class="tf-day-d">' + d.d + '</span><span class="tf-day-m">' + MONS[d.m] + '</span>' + (loaded ? '<span class="tf-day-n' + (n === 1 ? ' is-low' : '') + '">' + (n === 1 ? 'nur 1 frei' : n + ' frei') + '</span>' : '');
    l.querySelector('input').setAttribute('aria-label', dayLong(d) + (loaded ? ', ' + n + ' freie Zeiten' : ''));
    daysEl.appendChild(l); });
}
wkEl.addEventListener('click', function (e) { var b = e.target.closest('.tf-wk-b'); if (!b || b.dataset.w === selWk) return; selWk = b.dataset.w;
  if (!selDay || wkOf(selDay) !== selWk) { selDay = ''; selTime = ''; var f = freeDays().filter(function (d) { return wkOf(d.key) === selWk; })[0]; if (f) selDay = f.key; }
  renderDays(); renderSlots(); updPick(); setErr('tf-book-err', ''); });
nextEl.addEventListener('click', function (e) { var b = e.target.closest('.tf-nx'); if (!b || !b.dataset.d) return; selDay = b.dataset.d; selTime = b.dataset.t; selWk = wkOf(selDay);
  renderDays(); renderSlots(); updPick(); setErr('tf-book-err', '');
  if (mq && mq.matches) setTimeout(function () { var r = bookBtn.getBoundingClientRect(); if (r.bottom > innerHeight - 12) { try { bookBtn.scrollIntoView({ block: 'end', behavior: RED ? 'auto' : 'smooth' }); } catch (_) {} } }, 80); });
function renderSlots() {
  slotsEl.innerHTML = ''; slotsEl.setAttribute('aria-busy', 'false');
  var d = dayOf(selDay); document.getElementById('tf-slots-l').textContent = d ? 'Freie Zeiten am ' + dayLong(d) : 'Uhrzeit wählen';
  if (!d) return;
  var nf = freeCount(d.key); say(dayLong(d) + ': ' + (nf === 1 ? '1 freie Uhrzeit' : nf + ' freie Uhrzeiten') + '.');
  TIMES.forEach(function (t) { var free = !!FREE[d.key + 'T' + t]; if (!free) return;
    var l = document.createElement('label'); l.className = 'tf-slot' + (free ? '' : ' is-taken');
    l.innerHTML = '<input type="radio" name="tf-time" value="' + t + '"' + (free ? '' : ' disabled') + (selTime === t && free ? ' checked' : '') + '><span>' + t + '</span>';
    l.querySelector('input').setAttribute('aria-label', t + ' Uhr' + (free ? '' : ', vergeben'));
    slotsEl.appendChild(l); });
}
function skeleton() { slotsEl.setAttribute('aria-busy', 'true'); slotsEl.innerHTML = ''; for (var i = 0; i < 12; i++) { var s = document.createElement('span'); s.className = 'tf-slot tf-sk'; slotsEl.appendChild(s); } }
function loadSlots(refocus) {
  loading = true; DAYS = workdays(10); selDay = selDay && dayOf(selDay) ? selDay : ''; renderDays(); skeleton(); document.getElementById('tf-load-err').hidden = true;
  var von = DAYS[0].key, bis = DAYS[DAYS.length - 1].key;
  var req = LIVE
    ? fetch('/api/termin/slots?von=' + von + '&bis=' + bis, { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }).then(function (j) { return (j && j.slots) || []; })
    : wait(RED ? 60 : 180).then(function () { return demoSlots(DAYS); });
  req.then(function (list) {
    FREE = {}; var minK = DAYS[0].key + 'T00:00';
    if (LIVE) { /* Live: Tage und Uhrzeiten kommen 1:1 aus Alexanders Calendly-Ereignis, kein festes Raster */
      var maxK = DAYS[DAYS.length - 1].key + 'T23:59', ts = {}, ds = {};
      list.forEach(function (iso) { var k = keyOf(String(iso)); if (k && k >= minK && k <= maxK) { FREE[k] = 1; ts[k.slice(11)] = 1; ds[k.slice(0, 10)] = 1; } });
      TIMES = Object.keys(ts).sort();
      Object.keys(ds).forEach(function (s) { if (!dayOf(s)) { var dt = new Date(Date.parse(s + 'T12:00:00Z')); DAYS.push({ key: s, wd: dt.getUTCDay(), d: dt.getUTCDate(), m: dt.getUTCMonth(), y: dt.getUTCFullYear() }); } });
      DAYS.sort(function (a, b) { return a.key < b.key ? -1 : 1; });
    } else list.forEach(function (iso) { var k = keyOf(String(iso)); if (k && k >= minK && TIMES.indexOf(k.slice(11)) >= 0) FREE[k] = 1; });
    capSlots(); loaded = true; loading = false;
    if (!selDay || !freeCount(selDay)) { selDay = ''; for (var i = 0; i < DAYS.length; i++) if (freeCount(DAYS[i].key)) { selDay = DAYS[i].key; break; } } if (selDay) selWk = wkOf(selDay);
    if (selTime && !FREE[selDay + 'T' + selTime]) selTime = '';
    renderDays(); renderSlots(); updPick();
    if (refocus && selDay) { var f0 = $('input[name="tf-time"]:not(:disabled)', slotsEl); if (f0) try { f0.focus({ preventScroll: true }); } catch (_) {} }
    if (!selDay) { slotsEl.innerHTML = '<p class="tf-none">In den nächsten zwei Wochen ist leider nichts mehr frei. Rufen Sie uns an: <a href="tel:+43720257253">' + TEL_SD + '</a></p>'; }
  }, function () {
    loading = false; slotsEl.innerHTML = ''; slotsEl.setAttribute('aria-busy', 'false'); document.getElementById('tf-load-err').hidden = false;
  });
}
document.getElementById('tf-retry').addEventListener('click', function () { loadSlots(); });
daysEl.addEventListener('change', function (e) { var r = e.target; if (!r || r.name !== 'tf-day') return; selDay = r.value; selTime = ''; renderNext(); renderSlots(); updPick(); setErr('tf-book-err', ''); });
slotsEl.addEventListener('change', function (e) { var r = e.target; if (!r || r.name !== 'tf-time') return; selTime = r.value; renderNext(); updPick(); setErr('tf-book-err', '');
  if (mq && mq.matches) setTimeout(function () { var b = bookBtn.getBoundingClientRect(); if (b.bottom > innerHeight - 12) { try { bookBtn.scrollIntoView({ block: 'end', behavior: RED ? 'auto' : 'smooth' }); } catch (_) {} } }, 80); });
function updPick() {
  var d = dayOf(selDay), ok = !!(d && selTime);
  var pk = document.getElementById('tf-pick'); pk.classList.toggle('on', ok);
  pickT.innerHTML = ok ? '<b>' + dayLong(d) + '</b><span>' + selTime + ' bis ' + endTime(selTime) + ' Uhr · Telefon · 20 Minuten</span>' : (loaded ? 'Bitte wählen Sie eine Uhrzeit.' : 'Freie Zeiten werden geladen.');
  bookBtn.setAttribute('aria-disabled', ok ? 'false' : 'true');
  var tr = document.getElementById('tf-pf-t'); tr.hidden = !ok; document.getElementById('tf-pf-tv').textContent = ok ? WDS[d.wd] + ', ' + d.d + '. ' + MONS[d.m] + ', ' + selTime + ' Uhr' : '';
}
function book() {
  if (booking) return; if (low()) { go(N, true); return; } /* Nur High-Leads buchen (der Server prüft das zusätzlich) */
  var d = dayOf(selDay);
  if (!d || !selTime) { setErr('tf-book-err', loaded ? 'Bitte wählen Sie zuerst Tag und Uhrzeit.' : 'Einen Moment, die freien Zeiten werden noch geladen.'); var f = $('input[name="tf-time"]:not(:disabled)', slotsEl); if (f) try { f.focus(); } catch (_) {} return; }
  var a = answersNow(), start = isoVienna(selDay, selTime);
  var tb = { name: a.name, firma: a.firma, email: a.email, telefon: a.phone, start: start, dauer_min: DAUER, qualitaet: a.quality, quelle: QUELLE };
  var lid = sg('sd_lead_id'); if (lid) tb.lead_id = lid;
  var body = JSON.stringify(tb);
  booking = true; busy(bookBtn, true); setErr('tf-book-err', '');
  var req = LIVE ? post('/api/termin', body).then(function (r) { if (r.status === 409) { var e = new Error('taken'); e.taken = 1; throw e; } if (!r.ok) throw new Error('http ' + r.status);
                   return r.json().catch(function () { return {}; }).then(function (j) { if (j && j.ok === false) throw new Error('termin'); return j || {}; }); })
                 : wait(RED ? 100 : 300).then(function () { return {}; });
  req.then(function (j) {
    booking = false; busy(bookBtn, false);
    var uid = j && (j.uid || j.ical_uid) ? String(j.uid || j.ical_uid) : '';
    ss(TK, JSON.stringify({ start: start, sig: sg('sd_lead_sig') || '', uid: uid }));
    done(start, uid);
  }, function (e) {
    booking = false; busy(bookBtn, false);
    if (e && e.taken) { FREE[selDay + 'T' + selTime] = 0; selTime = ''; loaded = false; loadSlots(true);
      setErr('tf-book-err', 'Diese Uhrzeit wurde gerade vergeben. Bitte wählen Sie eine andere.'); }
    else setErr('tf-book-err', 'Die Buchung hat nicht geklappt. Bitte versuchen Sie es noch einmal oder rufen Sie uns an: ' + TEL_SD + '.');
  });
}
var booked = '', bookedUid = '';
function done(start, uid, quiet) {
  booked = start; bookedUid = uid || ''; if (!quiet) { FT.push('outcome', 'termin', P_TERMIN, 'booked'); FT.flush(); } var k = start.slice(0, 10), t = start.slice(11, 16), y = +k.slice(0, 4), m = +k.slice(5, 7) - 1, dd = +k.slice(8, 10), wd = new Date(Date.UTC(y, m, dd)).getUTCDay();
  document.getElementById('tf-c-day').textContent = WD[wd] + ', ' + dd + '. ' + MON[m] + ' ' + y;
  document.getElementById('tf-c-time').textContent = t + ' bis ' + endTime(t) + ' Uhr';
  document.getElementById('tf-c-tel').textContent = st.phone;
  document.getElementById('tf-c-mail').textContent = st.email;
  var tr = document.getElementById('tf-pf-t'); tr.hidden = false; document.getElementById('tf-pf-tv').textContent = WDS[wd] + ', ' + dd + '. ' + MONS[m] + ', ' + t + ' Uhr';
  if (!quiet) { try { sessionStorage.removeItem('sd_sched_done'); } catch (_) {} location.href = '/danke'; return; }
  go(P_DONE, false, false, quiet);
}
/* .ics für den eigenen Kalender, im Browser erzeugt */
function icsEsc(s) { return String(s).replace(/\\/g, '\\\\').replace(/[,;]/g, function (c) { return '\\' + c; }).replace(/\n/g, '\\n'); }
/* RFC 5545: Zeilen nach höchstens 75 Oktetten falten (UTF-8, Fortsetzung mit führendem Leerzeichen) */
function icsFold(line) {
  var out = [], cur0 = '', n = 0, lim = 75;
  for (var i = 0; i < line.length; i++) { var c = line[i], cc = line.charCodeAt(i), b = cc < 0x80 ? 1 : cc < 0x800 ? 2 : (cc >= 0xD800 && cc <= 0xDBFF) ? 4 : (cc >= 0xDC00 && cc <= 0xDFFF) ? 0 : 3;
    if (n + b > lim) { out.push(cur0); cur0 = ' '; n = 1; lim = 75; } cur0 += c; n += b; }
  out.push(cur0); return out.join('\r\n');
}
function icsT(ms) { var d = new Date(ms); return d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()) + 'T' + p2(d.getUTCHours()) + p2(d.getUTCMinutes()) + '00Z'; }
document.getElementById('tf-ics').addEventListener('click', function () {
  if (!booked) return; var s = Date.parse(booked), e = s + DAUER * 6e4;
  var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SalesDrive GmbH//Analysegespraech//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    'UID:' + (bookedUid ? icsEsc(bookedUid) : icsT(s) + '-' + hash(st.email + booked).toString(36) + '@salesdrive.at'), 'DTSTAMP:' + icsT(Date.now()), 'DTSTART:' + icsT(s), 'DTEND:' + icsT(e),
    'SUMMARY:' + icsEsc('Analysegespräch mit Alexander Kiraly (SalesDrive)'),
    'DESCRIPTION:' + icsEsc('Kostenloses Analysegespräch, 20 Minuten am Telefon.\nAlexander Kiraly ruft Sie unter ' + st.phone + ' an.\nFragen vorab: ' + TEL_SD),
    'LOCATION:' + icsEsc('Telefon: ' + st.phone), 'STATUS:CONFIRMED',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('Analysegespräch mit Alexander Kiraly'), 'TRIGGER:-PT15M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'];
  var txt = L.map(icsFold).join('\r\n') + '\r\n', a = document.createElement('a');
  try { a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar;charset=utf-8' })); } catch (_) { a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(txt); }
  a.download = 'SalesDrive-Analysegespraech.ics'; document.body.appendChild(a); a.click();
  setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (_) {} a.remove(); }, 1500);
});

/* ---------- Hinweis "Willkommen zurück": nur nach wiederhergestelltem Entwurf, verschwindet beim Weitergehen ---------- */
var toast = document.getElementById('tf-toast'), toastT = 0;
function showToast() { if (!toast) return; toast.hidden = false; clearTimeout(toastT);
  toastT = setTimeout(function () { toast.classList.add('on'); toastT = setTimeout(hideToast, 6000); }, RED ? 0 : 500); }
function hideToast() { if (!toast || toast.hidden) return; clearTimeout(toastT);
  var f = document.activeElement && toast.contains(document.activeElement);
  toast.classList.remove('on'); toastT = setTimeout(function () { toast.hidden = true; }, RED ? 0 : 450);
  if (f) focusPane(cur, true); }
if (toast) document.getElementById('tf-reset').addEventListener('click', function () { wipe();
  ALL.forEach(function (k) { st[k] = ''; }); $$('input[type=radio]', panes).forEach(function (r) { r.checked = false; }); TX.forEach(function (k) { inp(k).value = ''; clearBox(inp(k).closest('.tf-field')); });
  $$('.tf-fb', panes).forEach(function (f) { f.classList.remove('on'); }); $$('.tf-go', panes).forEach(function (g) { goLabel(g, 'Weiter'); g.classList.remove('tf-att'); });
  far = 0; selDay = ''; selTime = ''; if (ccEl) { ccEl.value = ''; ccShow(); } tip(); hideToast(); if (cur === 0) { ui(); focusPane(0, false); } else go(0, true); ui(); });
panes.addEventListener('change', function () { hideToast(); });

/* ---------- Neu ausfüllen: alle gespeicherten Angaben dieser Sitzung löschen (auch per Link mit ?neu oder #neu) ---------- */
function wipe() { [DK, TK, 'sd_lead_id', 'sd_lead_sig', 'sd_form'].forEach(function (k) { ss(k, null); }); }
var NEU = /[?&#]neu\b/.test(location.search + location.hash);
[].slice.call(document.querySelectorAll('.tf-again')).forEach(function (b) { b.addEventListener('click', function () { wipe(); if (NEU) location.reload(); else location.replace(location.href.split('#')[0]); }); });
if (NEU) wipe();

/* ---------- Start ---------- */
var had = restore();
CH.forEach(function (k) { if (st[k]) showFb($('.tf-tiles[data-k="' + k + '"]', panes).closest('.tf-pane'), k, st[k]); });
var start0 = 0;
if (had) {
  start0 = firstOpen(); far = start0;
  /* Schon gebucht (gleiche Angaben)? Dann direkt die Bestätigung zeigen. */
  var tk = null; try { tk = JSON.parse(sg(TK) || 'null'); } catch (_) {}
  var a0 = start0 === N ? answersNow() : null;
  if (tk && a0 && a0.quality === 'high' && tk.sig && tk.sig === leadBody(a0) && tk.start) { cur = start0; done(tk.start, tk.uid, true); start0 = -1; }
  /* Low-Anfrage mit genau diesen Angaben schon gesendet? Dann wieder die Bestätigung, nicht noch einmal "Anfrage senden". */
  else if (a0 && a0.quality === 'low' && sg('sd_lead_sig') === leadBody(a0)) { cur = start0; document.getElementById('tf-rr-tel').textContent = a0.phone; go(P_RR, false, false, true); start0 = -1; }
  else showToast();
}
if (start0 >= 0) { show(start0, false); cur = start0; PS[start0].classList.remove('in-f'); }
ui();
} catch (e) { console.error('formular', e); } }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* V92 Ländervorwahl als Fahnen-Knöpfe (das Auswahlfeld bleibt für Tastatur und Screenreader die Quelle) */
(function () { var cc = document.getElementById('tf-cc'); if (!cc) return; var bs = [].slice.call(document.querySelectorAll('.tf-flag'));
  function sync() { bs.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === cc.value ? 'true' : 'false'); }); }
  bs.forEach(function (b) { b.addEventListener('click', function () { cc.value = b.getAttribute('data-v'); cc.dispatchEvent(new Event('change')); sync(); var i = document.getElementById('tf-phone'); if (i) i.focus(); }); });
  cc.addEventListener('change', sync); new MutationObserver(sync).observe(cc.parentNode, { attributes: true, attributeFilter: ['data-cc'] }); sync(); })();
