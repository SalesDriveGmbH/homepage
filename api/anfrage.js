/**
 * SalesDrive · Vercel Serverless Function
 * POST /api/anfrage
 *
 * Lead-Eingang für Sales Due Diligence, Sales Sparring und Externer Vertriebsleiter.
 * Macht genau eines: schickt eine E-Mail "Lead-Eingang: <Angebot> · <Firma>" an das Office.
 * Kein CRM-Import, kein Kalender, keine Automatik.
 *
 * Request (JSON): { angebot, felder: { "Name": "...", "Firma": "...", "E-Mail": "...", ... }, seite, zeit, website }
 *   website ist der Honigtopf und muss leer sein.
 *
 * Env vars (Vercel → Settings → Environment Variables):
 *   RESEND_API_KEY  Pflicht. API-Schlüssel von Resend (re_...).
 *   ANFRAGE_FROM    Optional. Absender, Standard 'Website <website@salesdrive.at>' (Domain muss bei Resend verifiziert sein).
 *   ANFRAGE_TO      Optional. Empfänger, Standard 'office@salesdrive.at'. Mehrere mit Komma trennen.
 */

export const config = { runtime: 'nodejs' };

const ANGEBOTE = ['Sales Due Diligence', 'Sales Sparring', 'Externer Vertriebsleiter', 'Bruchstellen-Check'];
const MAIL_RX = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/;
const MAX_FELDER = 25;
const MAX_KEY = 80;
const MAX_VAL = 3000;
const MAX_BODY = 20000;

// Leichte Bremse je IP, im Speicher der laufenden Instanz (reicht gegen einfache Wiederholungen)
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  }
  return list.length > MAX_PER_WINDOW;
}

const clean = (s, max) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
const oneLine = (s, max) => clean(s, max).replace(/\s+/g, ' ');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function allowedOrigin(origin) {
  if (!origin) return null;
  try {
    const u = new URL(origin);
    if (u.protocol === 'https:' && (u.hostname === 'salesdrive.at' || u.hostname.endsWith('.salesdrive.at'))) return origin;
  } catch (e) { /* ignore */ }
  return null;
}

function refererOrigin(ref) {
  try { return ref ? new URL(ref).origin : null; } catch (e) { return null; }
}

export default async function handler(req, res) {
  const origin = allowedOrigin(req.headers.origin);
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  // Nur Anfragen von salesdrive.at. Browser senden bei POST immer Origin; fehlt er, muss der Referer passen.
  // Das hält fremde Seiten und einfache Skripte ab, ersetzt aber keinen echten Spamschutz (Header lassen sich fälschen).
  if (req.headers.origin ? !origin : !allowedOrigin(refererOrigin(req.headers.referer))) return res.status(403).json({ ok: false, error: 'origin' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unbekannt';
  if (limited(ip)) {
    res.setHeader('Retry-After', '600');
    return res.status(429).json({ ok: false, error: 'rate_limited' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    if (body.length > MAX_BODY) return res.status(413).json({ ok: false, error: 'too_large' });
    try { body = JSON.parse(body); } catch (e) { body = null; }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ ok: false, error: 'invalid_json' });
  if (JSON.stringify(body).length > MAX_BODY) return res.status(413).json({ ok: false, error: 'too_large' });

  // Honigtopf: Menschen sehen das Feld nicht. Bots bekommen ein freundliches ok, es wird nichts gesendet.
  if (body.website && String(body.website).trim()) return res.status(200).json({ ok: true });

  const angebot = oneLine(body.angebot, 80);
  if (!ANGEBOTE.includes(angebot)) return res.status(400).json({ ok: false, error: 'invalid_angebot' });

  const raw = body.felder;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return res.status(400).json({ ok: false, error: 'invalid_felder' });
  const felder = [];
  for (const [k, v] of Object.entries(raw).slice(0, MAX_FELDER)) {
    const key = oneLine(k, MAX_KEY);
    const val = clean(v, MAX_VAL);
    if (key && val) felder.push([key, val]);
  }
  const get = (name) => (felder.find(([k]) => k.toLowerCase() === name.toLowerCase()) || [])[1] || '';

  const name = oneLine(get('Name'), 120);
  const firma = oneLine(get('Firma'), 160);
  const email = oneLine(get('E-Mail'), 200);
  if (!name) return res.status(400).json({ ok: false, error: 'missing_name' });
  if (!firma) return res.status(400).json({ ok: false, error: 'missing_firma' });
  if (!MAIL_RX.test(email)) return res.status(400).json({ ok: false, error: 'invalid_email' });

  let seite = oneLine(body.seite, 500);
  try { const u = new URL(seite); if (!/^https?:$/.test(u.protocol)) seite = ''; } catch (e) { seite = ''; }
  let zeit = oneLine(body.zeit, 40);
  const d = new Date(zeit);
  const eingang = new Date();
  zeit = isNaN(d) ? '' : d.toISOString();
  const wien = (dt) => dt.toLocaleString('de-AT', { timeZone: 'Europe/Vienna', dateStyle: 'full', timeStyle: 'short' });

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('[anfrage] RESEND_API_KEY fehlt, Anfrage nicht gesendet', { angebot, firma });
    return res.status(503).json({ ok: false, error: 'not_configured' });
  }
  const from = process.env.ANFRAGE_FROM || 'Website <website@salesdrive.at>';
  const to = (process.env.ANFRAGE_TO || 'office@salesdrive.at').split(',').map((s) => s.trim()).filter(Boolean);

  const subject = `Lead-Eingang: ${angebot} · ${firma}`.slice(0, 200);
  const meta = [
    ['Angebot', angebot],
    ['Seite', seite || 'unbekannt'],
    ['Eingang', wien(eingang)],
    ...(zeit ? [['Zeit laut Browser', zeit]] : []),
  ];

  const text = [
    `Neue Anfrage über die Website: ${angebot}`,
    '',
    ...felder.map(([k, v]) => `${k}: ${v.includes('\n') ? '\n' + v : v}`),
    '',
    ...meta.map(([k, v]) => `${k}: ${v}`),
    '',
    'Antworten Sie direkt auf diese E-Mail, die Antwort geht an die anfragende Person.',
  ].join('\n');

  const row = (k, v) => `<tr><td style="padding:8px 16px 8px 0;vertical-align:top;color:#5f6670;white-space:nowrap">${esc(k)}</td><td style="padding:8px 0;vertical-align:top;color:#111;white-space:pre-wrap">${esc(v)}</td></tr>`;
  const html = `<!doctype html><html lang="de"><body style="margin:0;padding:24px;background:#f5f6f8;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5">
<div style="max-width:620px;margin:0 auto;background:#fff;border-radius:12px;padding:28px">
<p style="margin:0 0 4px;font-size:13px;color:#1b93c8;font-weight:bold">Lead-Eingang</p>
<h1 style="margin:0 0 20px;font-size:22px;color:#111">${esc(angebot)} · ${esc(firma)}</h1>
<table style="border-collapse:collapse;width:100%">${felder.map(([k, v]) => row(k, v)).join('')}</table>
<hr style="border:0;border-top:1px solid #e6e9ed;margin:20px 0">
<table style="border-collapse:collapse;width:100%;font-size:13px">${meta.map(([k, v]) => row(k, v)).join('')}</table>
<p style="margin:20px 0 0;font-size:13px;color:#5f6670">Antworten Sie direkt auf diese E-Mail, die Antwort geht an ${esc(email)}.</p>
</div></body></html>`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text, html, reply_to: email }),
    });
    const out = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error('[anfrage] Resend Fehler', r.status, out);
      return res.status(502).json({ ok: false, error: 'mail_failed' });
    }
    return res.status(200).json({ ok: true, id: out.id || null });
  } catch (err) {
    console.error('[anfrage] Ausnahme', err);
    return res.status(502).json({ ok: false, error: 'mail_failed' });
  }
}
