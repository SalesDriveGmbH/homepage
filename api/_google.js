/**
 * SalesDrive · Anbindung an Alexanders Google Kalender (kein Endpunkt)
 *
 * Freie Zeiten: Google "freeBusy" über Alexanders ganzen Kalender. Alles, was dort steht (auch private Termine und
 * Buchungen über Calendly), blockiert die Zeit. Buchung: echter Termin in Alexanders Kalender mit dem Kunden als Gast,
 * Google verschickt die Einladung zum Annehmen (sendUpdates=all).
 *
 * Zugang: Dienstkonto mit domainweiter Delegierung in Google Workspace (nur Bereich calendar), das als Alexander handelt.
 * Env:
 *   GOOGLE_SA_EMAIL   E-Mail des Dienstkontos (…@….iam.gserviceaccount.com)
 *   GOOGLE_SA_KEY     privater Schlüssel des Dienstkontos (PEM, Zeilenumbrüche als \n erlaubt)
 *   GOOGLE_CAL_USER   Alexanders Google-Adresse, in dessen Namen gebucht wird
 *   GOOGLE_CAL_ID     optional, Standard "primary"
 *
 * Buchungsregeln (hier festgelegt, nicht mehr in Calendly):
 */
import crypto from 'crypto';

export const REGELN = {
  tz: 'Europe/Vienna',
  tage: [1, 2, 3, 4, 5],          // Montag bis Freitag
  von: '09:00', bis: '17:00',      // letzte Startzeit 16:30
  raster: 30,                      // Startzeiten alle 30 Minuten
  dauer: 20,                       // Minuten
  puffer: 10,                      // Minuten frei vor und nach jedem Termin
  abWerktag: 1,                    // frühestens am nächsten Werktag
  maxTage: 14,                     // höchstens 14 Tage im Voraus
};

const SCOPE = 'https://www.googleapis.com/auth/calendar';
let tok = null;

function b64u(x) { return Buffer.from(x).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
async function token() {
  if (tok && tok.exp > Date.now() + 60000) return tok.v;
  const email = process.env.GOOGLE_SA_EMAIL, key = (process.env.GOOGLE_SA_KEY || '').replace(/\\n/g, '\n'), sub = process.env.GOOGLE_CAL_USER;
  if (!email || !key || !sub) throw Object.assign(new Error('no_google_config'), { code: 503 });
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: email, sub, scope: SCOPE, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = crypto.createSign('RSA-SHA256').update(head + '.' + body).sign(key).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: head + '.' + body + '.' + sig }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error('google_token_' + r.status), { body: j });
  tok = { v: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return tok.v;
}
export async function gcal(path, opts = {}) {
  const r = await fetch('https://www.googleapis.com/calendar/v3' + path, Object.assign({}, opts, {
    headers: Object.assign({ Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json' }, opts.headers || {}) }));
  const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error('google_' + r.status); e.status = r.status; e.body = j; throw e; }
  return j;
}
const calId = () => encodeURIComponent(process.env.GOOGLE_CAL_ID || 'primary');

/* Wiener Ortszeit -> UTC-Millisekunden (Sommerzeit berücksichtigt) */
function wienOffsetMin(utcMs) {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: REGELN.tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(utcMs));
  const g = (t) => +p.find((x) => x.type === t).value;
  return (Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) - utcMs) / 60000;
}
function wienZuUtc(ymd, hm) {
  const [y, m, d] = ymd.split('-').map(Number), [h, mi] = hm.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let res = guess - wienOffsetMin(guess) * 60000;
  const off2 = wienOffsetMin(res); res = guess - off2 * 60000;
  return res;
}
function ymdWien(ms) { return new Intl.DateTimeFormat('en-CA', { timeZone: REGELN.tz }).format(new Date(ms)); }
function ostern(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451); return Date.UTC(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1); }
function feiertag(ymd) {
  const y = +ymd.slice(0, 4), md = ymd.slice(5);
  if (['01-01', '01-06', '05-01', '08-15', '10-26', '11-01', '12-08', '12-24', '12-25', '12-26', '12-31'].includes(md)) return true;
  const e = ostern(y); return [1, 39, 50, 60].some((n) => new Date(e + n * 864e5).toISOString().slice(0, 10) === ymd);
}

/* Mögliche Startzeiten nach den Regeln (ohne Kalenderprüfung) */
export function kandidaten(vonMs, bisMs) {
  const out = []; let tag = 0; const heute = ymdWien(Date.now());
  let werktage = 0;
  for (let t = Date.now(); t < Date.now() + (REGELN.maxTage + 1) * 864e5; t += 864e5) {
    const ymd = ymdWien(t); if (ymd === heute) continue;
    const wd = new Date(ymd + 'T12:00:00Z').getUTCDay();
    if (!REGELN.tage.includes(wd) || feiertag(ymd)) continue;
    werktage++; if (werktage < REGELN.abWerktag) continue;
    const [vh, vm] = REGELN.von.split(':').map(Number), [bh, bm] = REGELN.bis.split(':').map(Number);
    for (let m = vh * 60 + vm; m + REGELN.dauer <= bh * 60 + bm; m += REGELN.raster) {
      const s = wienZuUtc(ymd, String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
      if (s >= vonMs && s <= bisMs) out.push(s);
    }
    if (++tag > 40) break;
  }
  return out;
}

async function belegt(vonMs, bisMs) {
  const j = await gcal('/freeBusy', { method: 'POST', body: JSON.stringify({ timeMin: new Date(vonMs).toISOString(), timeMax: new Date(bisMs).toISOString(), timeZone: REGELN.tz, items: [{ id: process.env.GOOGLE_CAL_ID || 'primary' }] }) });
  const c = Object.values(j.calendars || {})[0] || {};
  if (c.errors && c.errors.length) throw Object.assign(new Error('freebusy'), { body: c.errors });
  return (c.busy || []).map((b) => [Date.parse(b.start), Date.parse(b.end)]);
}
const frei = (s, busy) => { const a = s - REGELN.puffer * 60000, b = s + (REGELN.dauer + REGELN.puffer) * 60000; return !busy.some(([x, y]) => x < b && y > a); };

export async function freieZeiten(vonMs, bisMs) {
  const k = kandidaten(vonMs, bisMs); if (!k.length) return [];
  const busy = await belegt(k[0] - 3600000, k[k.length - 1] + 3600000);
  return k.filter((s) => frei(s, busy)).map((s) => new Date(s).toISOString());
}

/* Bucht: prüft die Zeit unmittelbar davor noch einmal, legt dann den Termin mit Einladung an */
export async function buchen({ start, name, email, telefon, firma, website, leadId }) {
  const s = Date.parse(start);
  if (!kandidaten(s, s).length) return { ok: false, taken: true };
  const busy = await belegt(s - 3600000, s + 3600000);
  if (!frei(s, busy)) return { ok: false, taken: true };
  const ev = {
    summary: `Analysegespräch SalesDrive · ${firma || name}`,
    description: `Alexander Kiraly ruft Sie an unter ${telefon}.\n\nRund ${REGELN.dauer} Minuten. Vorbereiten müssen Sie nichts.\n\nSalesDrive GmbH · +43 720 257 253 · salesdrive.at`,
    location: `Telefon: ${telefon}`,
    start: { dateTime: new Date(s).toISOString(), timeZone: REGELN.tz },
    end: { dateTime: new Date(s + REGELN.dauer * 60000).toISOString(), timeZone: REGELN.tz },
    attendees: [{ email, displayName: name }],
    guestsCanModify: false, guestsCanInviteOthers: false, guestsCanSeeOtherGuests: false,
    reminders: { useDefault: true },
    extendedProperties: { private: { sd: 'analyse', sdName: name, sdTel: telefon, sdFirma: firma || '', sdWeb: website || '', sdLead: leadId || '' } },
  };
  const j = await gcal('/calendars/' + calId() + '/events?sendUpdates=all', { method: 'POST', body: JSON.stringify(ev) });
  return { ok: true, id: j.id, uid: j.iCalUID, link: j.htmlLink };
}

/* Für die Erinnerung: gebuchte Analysegespräche in einem Zeitfenster */
export async function termineImFenster(vonMs, bisMs) {
  const q = '?singleEvents=true&privateExtendedProperty=' + encodeURIComponent('sd=analyse') + '&timeMin=' + new Date(vonMs).toISOString() + '&timeMax=' + new Date(bisMs).toISOString();
  const j = await gcal('/calendars/' + calId() + '/events' + q);
  return (j.items || []).filter((e) => e.status !== 'cancelled');
}
export async function markieren(id, props) {
  return gcal('/calendars/' + calId() + '/events/' + encodeURIComponent(id) + '?sendUpdates=none', { method: 'PATCH', body: JSON.stringify({ extendedProperties: { private: props } }) });
}
