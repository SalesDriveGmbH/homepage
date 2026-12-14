/* bc.js: Bruchstellen-Check. 6 Bruchstellen x 3 Ja/Nein-Fragen. Je Bruchstelle: 0 Nein grün, 1 Nein gelb, 2 oder 3 Nein rot.
   Läuft nur im Browser, speichert nichts. Ohne JavaScript bleiben Fragen und Anleitung sichtbar. */
(() => {
  const f = document.getElementById('bcform');
  if (!f) return;
  document.documentElement.classList.add('bc-js');
  const $ = id => document.getElementById(id);
  const NAMES = ['Das Erstgespräch', 'Das Angebot, das versandet', 'Leitfäden, die nicht zusammenpassen', 'Die Pipeline ohne Frühwarnung', 'Der Kopf, an dem alles hängt', 'Verkäufer, die verwalten statt verkaufen'];
  const ST = { g1: 'grün', g2: 'gelb', g3: 'rot', '': 'offen' };
  const rows = [...document.querySelectorAll('#bcrows li')];
  const groups = [...f.querySelectorAll('.bc-g')];
  const dockDots = [...document.querySelectorAll('#bcdg i')];
  const msg = $('bcmsg'), acts = $('bcacts');
  let lastMsg = '';

  const val = (g, j) => { const c = f.querySelector(`input[name="q${g}${j}"]:checked`); return c ? +c.value : null; };

  function render() {
    let answered = 0; const cnt = { g1: 0, g2: 0, g3: 0 }; const states = [];
    for (let g = 0; g < 6; g++) {
      const v = [0, 1, 2].map(j => val(g, j));
      const done = v.filter(x => x !== null).length; answered += done;
      const no = v.filter(x => x === 0).length;
      const s = done === 3 ? (no === 0 ? 'g1' : no === 1 ? 'g2' : 'g3') : '';
      states.push(s); if (s) cnt[s]++;
      const li = rows[g];
      li.dataset.s = s;
      [...li.querySelectorAll('.bc-gauge s')].forEach((el, j) => { el.className = v[j] === 1 ? 'y' : v[j] === 0 ? 'n' : ''; });
      li.querySelector('.bc-st').textContent = done === 3 ? ST[s] : done ? `${done} von 3` : 'offen';
      const amp = groups[g].querySelector('.bc-amp'); amp.dataset.s = s;
      groups[g].dataset.s = s;
      if (dockDots[g]) dockDots[g].className = s;
    }
    $('bcn').textContent = answered; $('bcdn').textContent = answered;
    $('bcpbar').style.transform = `scaleX(${answered / 18})`;
    $('bcg').textContent = cnt.g1; $('bcy').textContent = cnt.g2; $('bcr').textContent = cnt.g3;

    let html, cls = '';
    const red = cnt.g3, complete = answered === 18;
    if (!answered) html = '<p><b>So lesen Sie die Ampel:</b> Zählen Sie je Bruchstelle Ihre Nein. Kein Nein ist grün, ein Nein ist gelb, zwei oder drei Nein sind rot.</p>';
    else if (red >= 3) { cls = 'r'; html = `<p><b>Drei oder mehr rote Felder?</b> Dann wissen Sie jetzt, dass da etwas ist. In der Sales Due Diligence finden wir heraus, wie viel es Sie kostet und was Sie zuerst reparieren.</p>${complete ? '' : `<p class="bc-left">Noch ${18 - answered} ${18 - answered === 1 ? 'Frage' : 'Fragen'} offen.</p>`}`; }
    else if (!complete) html = `<p><b>Noch ${18 - answered} ${18 - answered === 1 ? 'Frage' : 'Fragen'} offen.</b> Die Ampeln füllen sich, sobald alle drei Fragen einer Bruchstelle beantwortet sind.</p>`;
    else if (red > 0) { cls = 'y'; html = `<p><b>${red === 1 ? 'Ein rotes Feld' : 'Zwei rote Felder'}.</b> Das ist eine klare Spur. Im kostenlosen Webinar sehen Sie, was hinter diesen Bruchstellen steckt und was Sie selbst als Erstes ändern können.</p>`; }
    else if (cnt.g2 > 0) { cls = 'y'; html = '<p><b>Kein rotes Feld.</b> Gelbe Felder sind Stellen, die heute noch halten, aber nicht von selbst. Schauen Sie dort zuerst hin, bevor Ihr Team wächst.</p>'; }
    else { cls = 'g'; html = '<p><b>Alles grün.</b> An diesen sechs Stellen ist Ihr Vertrieb gut aufgestellt. Ein Blick von außen lohnt sich trotzdem, bevor Sie in Wachstum investieren.</p>'; }
    if (html !== lastMsg) { msg.innerHTML = html; lastMsg = html; }
    msg.dataset.c = cls;
    acts.dataset.c = (red >= 3) ? 'dd' : 'wb';

    const erg = $('bcerg'); /* PDF-Formular steht weiter unten im Dokument */
    if (erg) erg.value = answered
      ? `${answered} von 18 beantwortet. ${cnt.g1} grün, ${cnt.g2} gelb, ${cnt.g3} rot. ` + states.map((s, g) => `${NAMES[g]}: ${ST[s]}`).join('; ')
      : 'Check nicht ausgefüllt';
    document.documentElement.classList.toggle('bc-any', answered > 0);
  }

  f.addEventListener('change', render);
  f.addEventListener('reset', () => setTimeout(render, 0));
  render();
  document.addEventListener('DOMContentLoaded', render);

  /* Leiste am Handy: nur zeigen, solange die Fragen im Bild sind und das Ergebnis nicht */
  const dock = $('bcdock'), res = $('bcres'), qs = f.querySelector('.bc-qs');
  if (dock && 'IntersectionObserver' in window) {
    let qIn = false, rIn = false;
    const upd = () => dock.classList.toggle('on', qIn && !rIn);
    new IntersectionObserver(e => { qIn = e[0].isIntersecting; upd(); }, { rootMargin: '-30% 0px -30% 0px' }).observe(qs);
    new IntersectionObserver(e => { rIn = e[0].isIntersecting; upd(); }).observe(res);
  }
})();
