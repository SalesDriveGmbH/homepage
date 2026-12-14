/**
 * SalesDrive · Mail-Vorlagen (kein Endpunkt, Dateien mit _ legt Vercel nicht als Funktion an)
 *
 * Vier Mails, alle mit Alexanders Foto und Signatur:
 *   bestaetigung  sofort nach der Buchung (Interessent ab 1 Mio € Umsatz), die Einladung selbst kommt von Google
 *   erinnerung    eine Stunde vor dem Termin
 *   eingang       sofort nach der Anfrage (unter 1 Mio € Umsatz, kein Termin)
 *   intern        an das Team bei jeder Buchung
 * Bewusst ohne Link zum Verschieben oder Absagen.
 *
 * Bilder liegen auf der Website (MAIL_ASSET_BASE, Standard https://salesdrive.at):
 *   /img/alex-mail.jpg (Alexander, quadratisch), /img/tuv-mail.png, /img/logo-mail.png
 */

const TZ = 'Europe/Vienna';
const DAUER_MIN = 20;
const FIRMA = {
  tel: '+43 720 257 253', telHref: '+43720257253', web: 'salesdrive.at', mail: 'office@salesdrive.at',
  adr: 'Obere Donaustraße 25, 1020 Wien',
  recht: 'SalesDrive GmbH · Obere Donaustraße 25, 1020 Wien · FN 599821s, Handelsgericht Wien · UID ATU79430518',
};
const C = { ink: '#1d2330', ink2: '#5b6474', line: '#e3e8f0', blue: '#1f6fe0', soft: '#f5f8fd', green: '#00b67a' };
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function teile(iso) {
  const d = new Date(iso);
  const f = (o) => new Intl.DateTimeFormat('de-AT', Object.assign({ timeZone: TZ }, o)).format(d);
  const ende = new Date(d.getTime() + DAUER_MIN * 60000);
  const uhr = (x) => new Intl.DateTimeFormat('de-AT', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(x);
  return {
    wt: f({ weekday: 'long' }), wtk: f({ weekday: 'short' }).replace('.', ''),
    tag: f({ day: 'numeric' }), mon: f({ month: 'long' }), monk: f({ month: 'short' }).replace('.', '').slice(0, 3).toUpperCase(),
    jahr: f({ year: 'numeric' }), von: uhr(d), bis: uhr(ende), start: d, ende,
  };
}
function utcStamp(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }

/* Kalender-Links und .ics */
function kalender(iso, telefon, uid) {
  const t = teile(iso);
  const titel = 'Analysegespräch mit Alexander Kiraly (SalesDrive)';
  const info = `Alexander Kiraly ruft Sie an${telefon ? ' unter ' + telefon : ''}. Dauer rund ${DAUER_MIN} Minuten.`;
  const google = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(titel) +
    '&dates=' + utcStamp(t.start) + '/' + utcStamp(t.ende) + '&details=' + encodeURIComponent(info) + '&ctz=' + TZ;
  const outlook = 'https://outlook.office.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=' +
    encodeURIComponent(titel) + '&startdt=' + t.start.toISOString() + '&enddt=' + t.ende.toISOString() + '&body=' + encodeURIComponent(info);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SalesDrive GmbH//Termin//DE', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    'UID:' + (uid || 'sd-' + utcStamp(t.start) + '@salesdrive.at'), 'DTSTAMP:' + utcStamp(new Date()),
    'DTSTART:' + utcStamp(t.start), 'DTEND:' + utcStamp(t.ende), 'SUMMARY:' + titel, 'DESCRIPTION:' + info.replace(/,/g, '\\,'),
    'ORGANIZER;CN=Alexander Kiraly:mailto:' + FIRMA.mail,
    'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:' + titel, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return { google, outlook, ics };
}

/* Bausteine */
function rahmen(preheader, inhalt) {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title></title><style>@media (max-width:480px){.sd-av{display:none!important}.sd-sig td{display:block!important;border-left:0!important;padding-left:0!important}}</style></head>
<body style="margin:0;padding:0;background:#ffffff;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#fff;">${esc(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;"><tr><td style="padding:28px 20px 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;"><tr><td style="font-family:${FONT};font-size:15px;line-height:1.6;color:${C.ink};">
${inhalt}
</td></tr></table></td></tr></table></body></html>`;
}
const p = (t, extra) => `<p style="margin:0 0 14px;${extra || ''}">${t}</p>`;

function terminKarte(iso, telefon, base, kompakt) {
  const t = teile(iso);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 ${kompakt ? 18 : 8}px;border:1px solid ${C.line};border-radius:14px;border-collapse:separate;">
<tr><td width="76" valign="top" style="padding:14px 0 14px 14px;">
 <table role="presentation" width="62" cellpadding="0" cellspacing="0" border="0" style="border-radius:11px;border-collapse:separate;overflow:hidden;">
 <tr><td align="center" style="background:${C.blue};border-radius:11px 11px 0 0;font-family:${FONT};font-size:11px;font-weight:700;letter-spacing:.08em;color:#ffffff;padding:4px 0 3px;">${esc(t.monk)}</td></tr>
 <tr><td align="center" style="background:${C.soft};border-radius:0 0 11px 11px;font-family:${FONT};padding:4px 0 6px;"><div style="font-size:24px;font-weight:800;line-height:1.1;color:${C.ink};">${esc(t.tag)}</div><div style="font-size:11px;color:${C.ink2};">${esc(t.wtk)}</div></td></tr>
 </table></td>
<td valign="top" style="padding:14px 16px 14px 14px;font-family:${FONT};">
 <div style="font-size:15.5px;font-weight:700;color:${C.ink};line-height:1.35;">Analysegespräch mit Alexander Kiraly</div>
 <div style="font-size:14.5px;color:${C.ink};line-height:1.5;margin-top:3px;">${esc(t.wt)}, ${esc(t.tag)}. ${esc(t.mon)} ${esc(t.jahr)}<br>${esc(t.von)} bis ${esc(t.bis)} Uhr, Wiener Zeit</div>
 <div style="font-size:14px;color:${C.ink2};line-height:1.5;margin-top:3px;">Telefon. Ich rufe Sie an${telefon ? ' unter <span style="color:' + C.ink + ';white-space:nowrap;">' + esc(telefon) + '</span>' : ''}.</div>
</td>
<td class="sd-av" width="58" valign="top" style="padding:14px 14px 0 0;"><img src="${base}/img/alex-mail.jpg" width="44" height="44" alt="Alexander Kiraly" style="display:block;width:44px;height:44px;border-radius:50%;border:0;"></td></tr></table>`;
}

function signatur(base, gruss) {
  return `<p style="margin:22px 0 18px;">${gruss}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
<tr><td valign="top" style="padding:0 14px 0 0;"><img src="${base}/img/alex-mail.jpg" width="68" height="68" alt="Alexander Kiraly" style="display:block;width:68px;height:68px;border-radius:50%;border:0;"></td>
<td valign="top" style="font-family:${FONT};padding-top:3px;">
 <div style="font-size:16px;font-weight:700;color:${C.ink};line-height:1.3;">Alexander Kiraly</div>
 <div style="font-size:13.5px;color:${C.ink2};line-height:1.45;">Gründer und Geschäftsführer, SalesDrive GmbH</div>
 <div style="font-size:13.5px;line-height:1.6;margin-top:5px;"><a href="tel:${FIRMA.telHref}" style="color:${C.ink};text-decoration:none;">${FIRMA.tel}</a><span style="color:#b6becb;">&nbsp; | &nbsp;</span><a href="https://${FIRMA.web}" style="color:${C.blue};text-decoration:none;font-weight:600;">${FIRMA.web}</a></div>
 <div style="font-size:13px;color:${C.ink2};line-height:1.5;">${FIRMA.adr}</div>
</td></tr></table>
<table class="sd-sig" role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;border-top:1px solid ${C.line};border-collapse:collapse;">
<tr><td style="padding:12px 14px 0 0;" valign="middle"><img src="${base}/img/logo-mail.png" width="104" alt="SalesDrive" style="display:block;width:104px;height:auto;border:0;"></td>
<td style="padding:12px 14px 0 14px;border-left:1px solid ${C.line};" valign="middle"><img src="${base}/img/tuv-mail.png" width="92" alt="TÜV Rheinland geprüfte Qualifikation" style="display:block;width:92px;height:auto;border:0;"></td>
<td style="padding:12px 0 0 14px;border-left:1px solid ${C.line};font-family:${FONT};font-size:12.5px;line-height:1.35;color:${C.ink};" valign="middle"><span style="color:${C.green};font-size:14px;letter-spacing:1px;">&#9733;&#9733;&#9733;&#9733;&#9733;</span><br><b>Hervorragend</b> auf Trustpilot</td></tr></table>
<p style="margin:16px 0 0;font-size:11.5px;line-height:1.5;color:#8a93a3;">${FIRMA.recht}</p>`;
}

/* 1 Terminbestätigung */
function bestaetigung({ name, start, telefon, uid }, base = 'https://salesdrive.at') {
  const t = teile(start);
  const sub = `Bestätigt: unser Gespräch am ${t.wt}, ${t.tag}. ${t.mon} um ${t.von} Uhr`;
  const html = rahmen(`${t.wt}, ${t.tag}. ${t.mon} um ${t.von} Uhr. Ich rufe Sie an.`,
    p(`Guten Tag ${esc(name)},`) +
    p('danke für Ihre Buchung. Unser Analysegespräch ist fix eingetragen und ich freue mich darauf.') +
    terminKarte(start, telefon, base) +
    `<p style="margin:0 0 22px;font-size:14px;line-height:1.55;color:${C.ink2};">Die Kalendereinladung kommt gleich in einer eigenen Mail von mir. Bitte nehmen Sie sie kurz an, dann steht der Termin bei uns beiden im Kalender.</p>` +
    p('Damit sich die 20 Minuten für Sie lohnen, sehe ich mir Ihre Website und Ihr Angebot vorher an. Im Gespräch geht es dann um drei Dinge:', 'margin-bottom:8px;') +
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">` +
    ['Welche Kunden Sie gewinnen möchten und wer bei ihnen entscheidet.', 'Wie man diese Entscheider am Telefon erreicht.', 'Ob Kaltakquise für Sie Sinn macht. Wenn nicht, sage ich Ihnen das offen.']
      .map((x) => `<tr><td valign="top" style="padding:3px 10px 3px 0;font-family:${FONT};font-size:15px;color:${C.blue};font-weight:700;">&#10003;</td><td style="padding:3px 0;font-family:${FONT};font-size:15px;line-height:1.5;color:${C.ink};">${x}</td></tr>`).join('') +
    `</table>` +
    p('Vorbereiten müssen Sie nichts. Bitte halten Sie sich die Zeit frei, der Termin ist nur für Sie reserviert.') +
    signatur(base, 'Herzliche Grüße aus Wien'));
  const text = `Guten Tag ${name},\n\ndanke für Ihre Buchung. Unser Analysegespräch ist fix eingetragen und ich freue mich darauf.\n\n` +
    `${t.wt}, ${t.tag}. ${t.mon} ${t.jahr}\n${t.von} bis ${t.bis} Uhr, Wiener Zeit\nTelefon. Ich rufe Sie an${telefon ? ' unter ' + telefon : ''}.\n\nDie Kalendereinladung kommt in einer eigenen Mail. Bitte nehmen Sie sie kurz an.\n\n` +
    `Damit sich die 20 Minuten für Sie lohnen, sehe ich mir Ihre Website und Ihr Angebot vorher an. Vorbereiten müssen Sie nichts.\n\n` +
    `Herzliche Grüße aus Wien\n\nAlexander Kiraly\nGründer und Geschäftsführer, SalesDrive GmbH\n${FIRMA.tel} | ${FIRMA.web}\n${FIRMA.adr}\n\n${FIRMA.recht}`;
  return { subject: sub, html, text };
}

/* 2 Erinnerung eine Stunde vorher */
function erinnerung({ name, start, telefon }, base = 'https://salesdrive.at') {
  const t = teile(start);
  const sub = `In einer Stunde rufe ich Sie an`;
  const html = rahmen(`Heute um ${t.von} Uhr, rund 20 Minuten am Telefon.`,
    p(`Guten Tag ${esc(name)},`) +
    p(`in einer Stunde, um ${esc(t.von)} Uhr, rufe ich Sie an${telefon ? ' unter <span style="white-space:nowrap;">' + esc(telefon) + '</span>' : ''}. Ich freue mich auf das Gespräch.`) +
    terminKarte(start, telefon, base, true) +
    p('Sie brauchen nichts vorzubereiten. Ein ruhiger Platz für 20 Minuten reicht.') +
    signatur(base, 'Bis gleich'));
  const text = `Guten Tag ${name},\n\nin einer Stunde, um ${t.von} Uhr, rufe ich Sie an${telefon ? ' unter ' + telefon : ''}. Sie brauchen nichts vorzubereiten.\n\nBis gleich\n\nAlexander Kiraly\nGründer und Geschäftsführer, SalesDrive GmbH\n${FIRMA.tel} | ${FIRMA.web}`;
  return { subject: sub, html, text };
}

/* 3 Eingangsbestätigung ohne Termin */
function eingang({ name }, base = 'https://salesdrive.at') {
  const sub = 'Ihre Anfrage bei SalesDrive';
  const html = rahmen('Danke für Ihre Anfrage. Wir melden uns persönlich bei Ihnen.',
    p(`Guten Tag ${esc(name)},`) +
    p('danke für Ihre Anfrage. Sie ist bei uns angekommen und wird persönlich gelesen.') +
    p('Wir sehen uns Ihre Angaben und Ihre Website in Ruhe an und melden uns bei Ihnen, am Telefon oder per E-Mail. Bis dahin müssen Sie nichts weiter tun.') +
    p(`Wenn Sie vorher sehen möchten, wie wir arbeiten, finden Sie hier fünf Kampagnen mit allen Zahlen: <a href="https://salesdrive.at/referenzen" style="color:${C.blue};font-weight:600;text-decoration:none;">Fallstudien ansehen</a>`) +
    signatur(base, 'Herzliche Grüße aus Wien'));
  const text = `Guten Tag ${name},\n\ndanke für Ihre Anfrage. Sie ist bei uns angekommen und wird persönlich gelesen.\n\nWir sehen uns Ihre Angaben und Ihre Website in Ruhe an und melden uns bei Ihnen, am Telefon oder per E-Mail. Bis dahin müssen Sie nichts weiter tun.\n\nFallstudien: https://salesdrive.at/referenzen\n\nHerzliche Grüße aus Wien\n\nAlexander Kiraly\nGründer und Geschäftsführer, SalesDrive GmbH\n${FIRMA.tel} | ${FIRMA.web}\n${FIRMA.adr}\n\n${FIRMA.recht}`;
  return { subject: sub, html, text };
}

/* 4 Interne Meldung */
function intern({ name, firma, email, telefon, website, umsatz, angebot, start, leadId }, base = 'https://salesdrive.at') {
  const t = start ? teile(start) : null;
  const sub = t ? `Neuer Termin: ${firma || name}, ${t.wtk} ${t.tag}. ${t.mon} ${t.von} Uhr` : `Neue Anfrage: ${firma || name}`;
  const zeile = (k, v) => v ? `<tr><td style="padding:7px 14px 7px 0;font-family:${FONT};font-size:13.5px;color:${C.ink2};white-space:nowrap;" valign="top">${k}</td><td style="padding:7px 0;font-family:${FONT};font-size:14.5px;color:${C.ink};font-weight:600;">${v}</td></tr>` : '';
  const html = rahmen(sub,
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:14px;"><tr><td style="padding-right:10px;"><img src="${base}/img/alex-mail.jpg" width="36" height="36" alt="" style="display:block;width:36px;height:36px;border-radius:50%;"></td><td style="font-family:${FONT};font-size:17px;font-weight:700;color:${C.ink};">${t ? 'Neuer Termin über die Website' : 'Neue Anfrage über die Website'}</td></tr></table>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${C.line};border-radius:14px;border-collapse:separate;"><tr><td style="padding:8px 16px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0">` +
    zeile('Termin', t ? `${esc(t.wt)}, ${esc(t.tag)}. ${esc(t.mon)}, ${esc(t.von)} Uhr` : '') + zeile('Firma', esc(firma)) + zeile('Name', esc(name)) +
    zeile('Telefon', telefon ? `<a href="tel:${esc(String(telefon).replace(/\s/g, ''))}" style="color:${C.blue};text-decoration:none;">${esc(telefon)}</a>` : '') +
    zeile('E-Mail', esc(email)) + zeile('Website', esc(website)) + zeile('Umsatz', esc(umsatz)) + zeile('Angebot', esc(angebot)) +
    `</table></td></tr></table>` +
    (leadId ? `<p style="margin:16px 0 0;"><a href="https://app.close.com/lead/${encodeURIComponent(leadId)}/" style="display:inline-block;background:${C.blue};color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:10px 18px;border-radius:99px;">In Close öffnen</a></p>` : ''));
  const text = `${sub}\n\nFirma: ${firma || ''}\nName: ${name || ''}\nTelefon: ${telefon || ''}\nE-Mail: ${email || ''}\nUmsatz: ${umsatz || ''}${leadId ? '\nClose: https://app.close.com/lead/' + leadId + '/' : ''}`;
  return { subject: sub, html, text };
}

/* Versand über Resend */
async function senden({ to, subject, html, text, ics, scheduledAt, replyTo }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, reason: 'no_resend_key' };
  const body = { from: process.env.MAIL_FROM || 'Alexander Kiraly <office@salesdrive.at>', to: [].concat(to), subject, html, text,
    reply_to: replyTo || process.env.MAIL_REPLY_TO || 'office@salesdrive.at' };
  if (ics) body.attachments = [{ filename: 'Analysegespraech-SalesDrive.ics', content: Buffer.from(ics).toString('base64') }];
  if (scheduledAt) body.scheduled_at = scheduledAt;
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) console.error('[mail] Resend', r.status, j);
  return { ok: r.ok, id: j.id };
}

export { bestaetigung, erinnerung, eingang, intern, senden, esc, teile, DAUER_MIN, TZ };
