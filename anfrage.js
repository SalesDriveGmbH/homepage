/* anfrage.js: gemeinsamer Helfer für die Anfrageformulare (Sales Due Diligence, Sales Sparring, Externer Vertriebsleiter).
   Ein Formular mit data-anfrage="<Angebot>" macht beim Absenden genau eines: Es schickt die Angaben an /api/anfrage,
   dort geht eine E-Mail „Lead-Eingang: <Angebot>“ an office@salesdrive.at. Kein CRM, kein Kalender, keine Automatik.
   Nur auf salesdrive.at wird wirklich gesendet. In der Vorschau (Artifact, file://) wird der Versand simuliert.
   Markup:
     form[data-anfrage]               Angebot im Klartext
     [data-l]                         Beschriftung des Feldes in der E-Mail (sonst name)
     [required]                       Pflichtfeld; Fehlermeldung aus data-m (oder Element per aria-describedby mit data-m)
     .af-hp input                     Honigtopf gegen Spam, für Menschen unsichtbar
     [data-af-body]                   wird nach dem Senden ausgeblendet (optional)
     [data-af-ok]                     Bestätigung, wird eingeblendet und fokussiert
     [data-af-fehler]                 Fehlermeldung bei gescheitertem Versand (wird sonst angelegt) */
(() => {
  const forms = [...document.querySelectorAll('form[data-anfrage]')];
  if (!forms.length) return;
  const LIVE = /(^|\.)salesdrive\.at$/i.test(location.hostname);
  const TEL = '+43 720 257 253', TELH = 'tel:+43720257253';
  const MAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/; /* gleiches Muster wie api/anfrage.js */

  if (!document.getElementById('af-css')) {
    const st = document.createElement('style'); st.id = 'af-css';
    st.textContent = '.af-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}'
      + '.af-err{display:block;font-size:12.5px;line-height:1.35;font-weight:600;color:#c2412d}.af-err:empty{display:none}'
      + 'form[data-anfrage] .bad{border-color:#e5634d!important;box-shadow:0 0 0 4px rgba(229,99,77,.12)!important}'
      + 'form[data-anfrage] fieldset.bad{border:0!important;box-shadow:none!important}'
      + '.af-fehler{margin:0;padding:12px 14px;border-radius:12px;background:#fdf0ed;box-shadow:inset 0 0 0 1px #f3c9bf;color:#8a2c1b;font-size:14px;line-height:1.45;font-weight:500}'
      + '.af-fehler a{color:#8a2c1b;font-weight:700;white-space:nowrap}.af-fehler[hidden]{display:none!important}'
      + 'form[data-anfrage] button[type=submit][disabled]{opacity:.72;cursor:progress}'
      + '.af-note{display:inline-block;margin-top:6px;padding:4px 10px;border-radius:999px;background:#eef6fa;color:#24617f;font-size:12px;font-weight:600}';
    document.head.appendChild(st);
  }

  /* Feld prüfen: Pflicht, E-Mail-Format, Gruppen (Checkboxen mit data-min) */
  const errEl = x => {
    const id = x.getAttribute('aria-describedby'), byId = id && document.getElementById(id);
    if (byId && byId.dataset.m) return byId;
    if (x._afErr) return x._afErr;
    const e = document.createElement('small'); e.className = 'af-err'; e.setAttribute('aria-live', 'polite');
    e.id = 'af-e-' + Math.random().toString(36).slice(2, 8); e.dataset.m = x.dataset.m || 'Bitte füllen Sie dieses Feld aus.';
    const host = x.closest('label, .af-fld, .sp-fld, fieldset') || x;
    host.insertAdjacentElement(host === x ? 'afterend' : 'beforeend', e);
    x.setAttribute('aria-describedby', ((id || '') + ' ' + e.id).trim());
    return (x._afErr = e);
  };
  const check = x => {
    let ok;
    if (x.tagName === 'FIELDSET') ok = x.querySelectorAll('input:checked').length >= (+x.dataset.min || 1);
    else ok = x.value.trim() !== '' && (x.type !== 'email' || MAIL.test(x.value.trim())) && x.checkValidity();
    const e = errEl(x);
    x.classList.toggle('bad', !ok); x.setAttribute('aria-invalid', ok ? 'false' : 'true');
    e.textContent = ok ? '' : e.dataset.m;
    return ok;
  };

  /* Angaben einsammeln: Beschriftung als Schlüssel, bei Auswahl der sichtbare Text */
  const text = el => (el.closest('label') || el).textContent.replace(/\s+/g, ' ').trim();
  const collect = f => {
    const out = {}, seen = new Set();
    [...f.elements].forEach(el => {
      if (!el.name || el.disabled || el.closest('.af-hp') || seen.has(el.name) || el.type === 'submit') return;
      const key = (el.dataset.l || (el.closest('fieldset') && el.closest('fieldset').dataset.l) || el.name).replace(/\s+/g, ' ').trim();
      let v = '';
      if (el.type === 'radio' || el.type === 'checkbox') {
        seen.add(el.name);
        v = [...f.querySelectorAll(`input[name="${el.name}"]:checked`)].map(text).join(', ');
      } else if (el.tagName === 'SELECT') v = el.value ? el.selectedOptions[0].textContent.trim() : '';
      else v = el.value.trim();
      if (v) out[key] = v;
    });
    return out;
  };

  forms.forEach(f => {
    f.noValidate = true;
    const btn = f.querySelector('button[type=submit]'), label = btn ? btn.innerHTML : '';
    const body = f.querySelector('[data-af-body]'), ok = f.querySelector('[data-af-ok]') || document.querySelector(f.dataset.afOk || '#_');
    let fail = f.querySelector('[data-af-fehler]');
    if (!fail) { fail = document.createElement('p'); fail.className = 'af-fehler'; fail.hidden = true; fail.setAttribute('role', 'alert'); if (btn) btn.insertAdjacentElement('afterend', fail); else f.appendChild(fail); }
    const req = [...f.querySelectorAll('[required], fieldset[data-min]')];
    req.forEach(x => { const h = () => { if (x.getAttribute('aria-invalid') === 'true') check(x); }; x.addEventListener('input', h); x.addEventListener('change', h); });
    let busy = false;

    const done = sim => {
      if (body) body.hidden = true;
      if (ok) {
        const n = ok.querySelector('.af-note'); if (n) n.remove();
        if (sim) { const s = document.createElement('span'); s.className = 'af-note'; s.textContent = 'Vorschau: E-Mail wird simuliert'; ok.appendChild(s); }
        ok.hidden = false; ok.classList.add('on');
        ok.setAttribute('tabindex', '-1'); ok.focus({ preventScroll: true });
        const r = (body && !body.hidden ? body : f).getBoundingClientRect();
        if (r.top < 70) scrollTo({ top: scrollY + r.top - 100, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
      f.classList.add('af-sent');
      f.dispatchEvent(new CustomEvent('anfrage:gesendet', { bubbles: true }));
    };

    f.addEventListener('submit', async e => {
      e.preventDefault();
      if (busy) return;
      fail.hidden = true;
      let bad = null; req.forEach(x => { if (!check(x) && !bad) bad = x; });
      if (bad) { (bad.tagName === 'FIELDSET' ? bad.querySelector('input') : bad).focus(); return; }
      const hp = f.querySelector('.af-hp input');
      if (hp && hp.value) { done(!LIVE); return; } /* Spam: so tun, als wäre alles gut, aber nichts senden */
      busy = true;
      if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = 'Wird gesendet …'; }
      const payload = { angebot: f.dataset.anfrage.replace(/\s+/g, ' ').trim(), felder: collect(f), seite: location.href.split('#')[0], zeit: new Date().toISOString(), website: '' };
      try {
        if (LIVE) {
          const ctl = 'AbortController' in window ? new AbortController() : null, to = ctl && setTimeout(() => ctl.abort(), 15000);
          const r = await fetch('/api/anfrage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctl && ctl.signal });
          if (to) clearTimeout(to);
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.ok) {
            const em = j.error === 'invalid_email' && f.querySelector('input[type=email]');
            if (em) { const ee = errEl(em); em.classList.add('bad'); em.setAttribute('aria-invalid', 'true'); ee.textContent = ee.dataset.m; em.focus(); return; }
            throw new Error('nicht gesendet');
          }
          done(false);
        } else {
          await new Promise(res => setTimeout(res, 650));
          done(true);
        }
      } catch (err) {
        fail.innerHTML = `Das hat leider nicht geklappt. Bitte versuchen Sie es gleich noch einmal oder rufen Sie uns an: <a href="${TELH}">${TEL}</a>`;
        fail.hidden = false;
      } finally {
        busy = false;
        if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.innerHTML = label; }
      }
    });
  });
})();
