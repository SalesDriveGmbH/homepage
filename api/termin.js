/**
 * SalesDrive · Vercel Serverless Function
 * POST /api/termin   { name, firma, email, telefon, start, lead_id }
 *
 * 1. Prüft in Close, ob der Lead existiert und nicht "Unter 1 Mio €" Umsatz hat (der Browser zählt nicht).
 * 2. Legt den Termin in Alexanders Google Kalender an, mit dem Kunden als Gast. Google schickt ihm die Einladung
 *    zum Annehmen, Alexander sieht die Zusage im Kalender. 409 = Zeit inzwischen vergeben.
 * 3. Schickt unsere Bestätigung mit Alexanders Foto. Die Erinnerung eine Stunde vorher kommt aus api/termin/erinnerung.js.
 * 4. Meldet die Buchung intern an MELDUNG_TO und optional an NOTIFY_WEBHOOK.
 *
 * Env: GOOGLE_SA_EMAIL, GOOGLE_SA_KEY, GOOGLE_CAL_USER, CLOSE_API_KEY, RESEND_API_KEY,
 *      optional MAIL_FROM, MAIL_REPLY_TO, MAIL_ASSET_BASE, MELDUNG_TO (Standard office@salesdrive.at), NOTIFY_WEBHOOK
 */
import { telefonPruefen } from './_telefon.js';
import { buchen } from './_google.js';
import { bestaetigung, intern, senden } from './_mails.js';
import { ueberIntranet, intranetBuchen } from './_intranet.js';
export const config = { runtime: 'nodejs' };

const MAIL_RX = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/;
const hits = new Map();
function limited(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 600000);
  list.push(now); hits.set(ip, list); return list.length > 6;
}
function originOk(req) {
  const o = req.headers.origin || req.headers.referer || '';
  return /^https:\/\/([a-z0-9-]+\.)*salesdrive\.at(\/|$)/i.test(o);
}
async function closeLead(id, email) {
  const key = process.env.CLOSE_API_KEY;
  if (!key) return { skip: true };
  const h = { Authorization: 'Basic ' + Buffer.from(key + ':').toString('base64') };
  let lead = null;
  if (id && /^lead_[A-Za-z0-9]+$/.test(id)) {
    const r = await fetch('https://api.close.com/api/v1/lead/' + id + '/', { headers: h });
    if (r.ok) lead = await r.json();
  }
  if (!lead && email) {
    const r = await fetch('https://api.close.com/api/v1/lead/?_limit=1&query=' + encodeURIComponent('email:"' + email + '"'), { headers: h });
    if (r.ok) { const j = await r.json(); lead = (j.data || [])[0] || null; }
  }
  return { lead };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!originOk(req)) return res.status(403).json({ error: 'origin' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  if (limited(ip)) return res.status(429).json({ error: 'rate' });

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b || {};
  const name = String(b.name || '').trim().slice(0, 120), email = String(b.email || '').trim().slice(0, 160);
  const tel = telefonPruefen(String(b.telefon || '').slice(0, 40)), telefon = tel.sicher || !tel.nummer ? tel.nummer : tel.nummer + ' (Vorwahl prüfen)', firma = String(b.firma || '').trim().slice(0, 160);
  const start = Date.parse(b.start);
  if (!name || !MAIL_RX.test(email) || tel.nummer.replace(/\D/g, '').length < 6 || isNaN(start)) return res.status(400).json({ error: 'fields' });
  if (start < Date.now() + 30 * 60000 || start > Date.now() + 60 * 864e5) return res.status(400).json({ error: 'start' });

  /* 1. Close: nur High-Leads buchen */
  let lead = null;
  try {
    const c = await closeLead(String(b.lead_id || ''), email);
    if (!c.skip) {
      lead = c.lead;
      if (!lead) return res.status(403).json({ error: 'lead' });
      { const lj = JSON.stringify(lead); if (lj.includes('Unter 1 Mio') || lj.includes('Unter 2 Mio')) return res.status(403).json({ error: 'quality' }); }
    }
  } catch (e) { console.error('[termin] Close', e); return res.status(502).json({ error: 'close' }); }

  /* 2. Google Kalender */
  const iso = new Date(start).toISOString();
  if (ueberIntranet()) {
    /* Ohne eigene Google-Schlüssel bucht das Intranet-Modul Termine: Kalender, Einladung, Bestätigung, Erinnerung und Meldung an Alexander kommen von dort. */
    try {
      const r = await intranetBuchen({ start: iso, name, email, telefon, firma });
      if (!r.ok) return res.status(409).json({ error: 'taken' });
      return res.status(200).json({ ok: true, uid: r.uid });
    } catch (e) { console.error('[termin] Intranet', e.message); return res.status(502).json({ error: 'kalender' }); }
  }
  let gebucht;
  try { gebucht = await buchen({ start: iso, name, email, telefon, firma, website: lead && lead.url, leadId: lead && lead.id }); }
  catch (e) { console.error('[termin] Google', e.message, JSON.stringify(e.body || '')); return res.status(e.code || 502).json({ error: 'kalender' }); }
  if (!gebucht.ok) return res.status(409).json({ error: 'taken' });
  const uid = gebucht.uid;

  /* 3. Unsere Bestätigung (die Einladung zum Annehmen kommt direkt von Google) */
  const base = process.env.MAIL_ASSET_BASE || 'https://salesdrive.at';
  try {
    const m1 = bestaetigung({ name, start: iso, telefon }, base);
    await senden({ to: email, subject: m1.subject, html: m1.html, text: m1.text });
  } catch (e) { console.error('[termin] Mail', e); }

  /* 4. Interne Meldung */
  try {
    const mi = intern({ name, firma, email, telefon, website: lead && lead.url, umsatz: lead && (((lead.description || "").match(/Jahresumsatz: (.*)/) || [])[1]), start: iso, leadId: lead && lead.id }, base);
    await senden({ to: (process.env.MELDUNG_TO || 'office@salesdrive.at').split(','), subject: mi.subject, html: mi.html, text: mi.text, replyTo: email });
    if (process.env.NOTIFY_WEBHOOK) await fetch(process.env.NOTIFY_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: mi.subject + ' · ' + name + ' · ' + telefon }) });
  } catch (e) { console.error('[termin] Meldung', e); }

  return res.status(200).json({ ok: true, uid });
}
