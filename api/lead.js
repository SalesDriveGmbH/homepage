/**
 * SalesDrive · Vercel Serverless Function
 * POST /api/lead
 *
 * Receives funnel form payload and creates a Lead in Close CRM.
 *
 * Required env vars (set in Vercel project → Settings → Environment Variables):
 *   CLOSE_API_KEY  — Close CRM API key (format: api_xxxxxxxxxxxx)
 *
 * Optional env vars:
 *   CLOSE_LEAD_STATUS_ID    — id of the lead status to assign (e.g. stat_xxx). If omitted, Close picks default.
 *   CLOSE_LEAD_SOURCE_FIELD — custom-field id for "Source/Quelle" (lcf_xxx). Optional.
 *   NOTIFY_WEBHOOK          — Slack / Discord / Make webhook URL to also notify on each lead. Optional.
 *   RESEND_API_KEY, MAIL_FROM, MELDUNG_TO: Eingangsbestätigung für Anfragen unter 1 Mio € (siehe api/_mails.js).
 */

import { telefonPruefen } from './_telefon.js';
import { eingang, intern, senden } from './_mails.js';

export const config = { runtime: 'nodejs' };

export default async function handler(req, res) {
  // CORS for same-origin (safety: only POST)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  body = body || {};

  // Required fields
  const required = ['vorname', 'nachname', 'email', 'telefon', 'firma'];
  for (const f of required) {
    if (!body[f] || String(body[f]).trim().length === 0) {
      return res.status(400).json({ error: `Missing field: ${f}` });
    }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
    return res.status(400).json({ error: 'Invalid email' });
  }

  const apiKey = process.env.CLOSE_API_KEY;
  if (!apiKey) {
    console.error('[lead] CLOSE_API_KEY not set');
    // Still return 200 so the user flow continues; we just log it for follow-up.
    return res.status(200).json({ ok: false, queued: false, reason: 'no_api_key' });
  }

  // Close rät bei Nummern ohne Vorwahl das Land. Deshalb hier vereinheitlichen und Unklares sichtbar markieren.
  const tel = telefonPruefen(body.telefon);
  body.telefon = tel.nummer;
  const fullName = `${body.vorname} ${body.nachname}`.trim();
  if (body.website && !/^https?:\/\//i.test(String(body.website).trim())) body.website = 'https://' + String(body.website).trim();
  // V106: Anfragen unter 2 Mio € Umsatz bekommen keinen Termin. Alexander und Lukas entscheiden, ob sie zurückrufen.
  const pruefen = /^Unter [12] Mio/.test(String(body.umsatz || '')) || /Lead-Qualitaet: low/.test(String(body.anliegen || ''));
  const description = [
    tel.sicher ? null : `ACHTUNG Telefonnummer ohne eindeutige Vorwahl, bitte vor dem Anruf prüfen: ${body.telefon}`,
    pruefen ? 'Unter 2 Mio: Rückruf entscheiden' : null,
    body.position ? `Position: ${body.position}` : null,
    body.umsatz ? `Jahresumsatz: ${body.umsatz}` : null,
    body.kundenwert ? `Kundenwert: ${body.kundenwert}` : null,
    body.branche ? `Branche: ${body.branche}` : null,
    body.quelle ? `Quelle: ${body.quelle}` : null,
    body.website ? `Website: ${body.website}` : null,
    body.anliegen ? `\nAnliegen:\n${body.anliegen}` : null,
    body.page ? `\nLanding: ${body.page}` : null,
  ].filter(Boolean).join('\n');

  const leadPayload = {
    name: body.firma,
    url: body.website || null,
    description,
    contacts: [
      {
        name: fullName,
        title: body.position || null,
        emails: [{ email: body.email, type: 'office' }],
        phones: tel.sicher ? [{ phone: body.telefon, type: 'office' }] : [], // unklare Nummer steht oben in der Beschreibung,
      },
    ],
  };
  // Dez 2026: keine Custom Fields mehr (Close lehnt das alte custom-Dict mit leeren Werten ab).
  // Alle Angaben stehen in der Beschreibung und zusätzlich vollständig als Notiz am Lead.

  if (process.env.CLOSE_LEAD_STATUS_ID) {
    leadPayload.status_id = process.env.CLOSE_LEAD_STATUS_ID;
  }

  try {
    const authHeader = 'Basic ' + Buffer.from(apiKey + ':').toString('base64');
    const anlegen = (payload) =>
      fetch('https://api.close.com/api/v1/lead/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify(payload),
      }).then(async (r) => ({ r, j: await r.json().catch(() => ({})) }));

    let { r: closeRes, j: closeBody } = await anlegen(leadPayload);
    // Ungültige Website oder Status: ohne diese Angaben noch einmal, damit der Lead sicher ankommt.
    if (!closeRes.ok && closeRes.status === 400) {
      console.error('[lead] Close 400, zweiter Versuch ohne url/status', closeBody);
      const { url, status_id, ...rest } = leadPayload;
      ({ r: closeRes, j: closeBody } = await anlegen(rest));
    }

    // Alle Angaben aus dem Formular als Notiz am Lead (Vorgabe Lukas 14.12.2026).
    if (closeRes.ok && closeBody.id) {
      const LABEL = { vorname: 'Vorname', nachname: 'Nachname', email: 'E-Mail', telefon: 'Telefon', firma: 'Firma', position: 'Position', website: 'Website', umsatz: 'Jahresumsatz', kundenwert: 'Kundenwert', branche: 'Branche / Angebot', quelle: 'Quelle', anliegen: 'Anliegen', page: 'Seite' };
      const zeilen = Object.keys(body)
        .filter((k) => body[k] !== null && body[k] !== undefined && String(body[k]).trim() !== '' && typeof body[k] !== 'object')
        .map((k) => `${LABEL[k] || k}: ${String(body[k]).slice(0, 4000)}`);
      try {
        await fetch('https://api.close.com/api/v1/activity/note/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: authHeader },
          body: JSON.stringify({ lead_id: closeBody.id, note: `Anfrage über salesdrive.at${pruefen ? ' (unter 2 Mio: Rückruf entscheiden)' : ''}\n\n${zeilen.join('\n')}` }),
        });
      } catch (e) { console.error('[lead] Close Notiz', e); }
    }

    if (!closeRes.ok) {
      console.error('[lead] Close API error', closeRes.status, closeBody);
      // Still respond 200 so we don't block the user — log for ops.
      return res.status(200).json({ ok: false, status: closeRes.status, error: closeBody });
    }

    // Optional: ping additional webhook (Slack, Make, n8n, …)
    const hook = process.env.NOTIFY_WEBHOOK;
    if (hook) {
      try {
        await fetch(hook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `🔥 Neuer Lead: *${fullName}* — ${body.firma} (${body.email})`,
            lead: leadPayload,
          }),
        });
      } catch (e) { /* swallow */ }
    }

    // Neu 2027: Anfragen unter 1 Mio € bekommen keinen Termin, aber sofort eine persönliche Eingangsbestätigung von Alexander.
    // Dazu eine interne Meldung an das Team (MELDUNG_TO). Fehler beim Versand blockieren den Ablauf nicht.

    if (pruefen) {
      const base = process.env.MAIL_ASSET_BASE || 'https://salesdrive.at';
      try {
        const m = eingang({ name: fullName }, base);
        await senden({ to: body.email, subject: m.subject, html: m.html, text: m.text });
        const mi = intern({ name: fullName, firma: body.firma, email: body.email, telefon: body.telefon, website: body.website, umsatz: body.umsatz, angebot: body.branche, leadId: closeBody.id }, base);
        // V102: Diese Anfragen gehen direkt an Alexander Kiraly und Lukas Lehner (MELDUNG_TO_DD überschreibt).
        await senden({ to: (process.env.MELDUNG_TO_DD || 'a.kiraly@salesdrive.at,l.lehner@salesdrive.at').split(','), subject: 'Unter 2 Mio, Rückruf entscheiden: ' + mi.subject, html: mi.html, text: mi.text, replyTo: body.email });
      } catch (e) { console.error('[lead] Eingangsmail', e); }
    }

    return res.status(200).json({ ok: true, lead_id: closeBody.id });
  } catch (err) {
    console.error('[lead] Exception:', err);
    return res.status(200).json({ ok: false, error: 'exception' });
  }
}
