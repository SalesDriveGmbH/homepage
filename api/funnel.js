/**
 * SalesDrive · Vercel Serverless Function
 * POST /api/funnel
 *
 * Anonyme Schrittmessung des Formulars (/formular). Schreibt in die Supabase-Tabelle
 * public.website_funnel_events (Migration 20261214120000_website_funnel_events.sql im Intranet-Repo).
 * Keine personenbezogenen Daten: nur Schritt, Antwortschlüssel, Gerät und Quelle.
 *
 * Env vars:
 *   SUPABASE_URL               z. B. https://xxxx.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY  Service-Role-Schlüssel (nur serverseitig, nie im Browser)
 * Fehlen sie, gehen die Ereignisse an das Intranet (TERMINE_BASE, Standard https://admin.salesdrive.at,
 * Route /api/website-funnel), das mit seinem eigenen Schlüssel in dieselbe Tabelle schreibt.
 */

export const config = { runtime: 'nodejs' };

const EVENTS = new Set(['start', 'step', 'answer', 'outcome']);
const STEPS = new Set(['angebot', 'kanal', 'wer', 'web', 'mail', 'kontakt', 'umsatz', 'wert', 'umsatz2', 'final', 'termin', 'done', 'absage', 'nein', 'rueckruf']);
const VALUES = /^(a[1-4]|k[1-4]|u[12]|w[12]|v[12]|termin|booked|dd|dd_sent|nein)$/;
const clip = (v, n) => (typeof v === 'string' && v ? v.slice(0, n) : null);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).end();

  const sid = clip(body.sid, 40);
  if (!sid || sid.length < 8 || !/^[a-z0-9]+$/i.test(sid)) return res.status(400).end();
  const list = (Array.isArray(body.ev) ? body.ev : []).slice(0, 20);

  const rows = [];
  for (const e of list) {
    if (!e || !EVENTS.has(e.e)) continue;
    const step = e.s && STEPS.has(e.s) ? e.s : null;
    const value = typeof e.v === 'string' && VALUES.test(e.v) ? e.v : null;
    rows.push({
      sid, event: e.e, step, value,
      step_ix: Number.isInteger(e.i) && e.i >= 0 && e.i < 50 ? e.i : null,
      device: body.d === 'mobile' ? 'mobile' : 'desktop',
      src: clip(body.src, 80), campaign: clip(body.cmp, 120), variant: clip(body.var, 40),
    });
  }
  if (!rows.length) return res.status(204).end();
  if (!url || !key) {
    const base = (process.env.TERMINE_BASE || 'https://admin.salesdrive.at').replace(/\/$/, '');
    try {
      const r = await fetch(base + '/api/website-funnel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sid, d: body.d, src: body.src, cmp: body.cmp, var: body.var, ev: list }),
      });
      if (!r.ok) console.error('[funnel] intranet', r.status);
    } catch (e) { console.error('[funnel] intranet', e); }
    return res.status(204).end();
  }

  try {
    const r = await fetch(url.replace(/\/$/, '') + '/rest/v1/website_funnel_events', {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(rows),
    });
    if (!r.ok) console.error('[funnel] supabase', r.status, await r.text().catch(() => ''));
  } catch (e) { console.error('[funnel]', e); }
  return res.status(204).end();
}
