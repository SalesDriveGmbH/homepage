/**
 * SalesDrive · Vercel Cron (alle 10 Minuten, siehe vercel.json)
 * GET /api/termin/erinnerung
 * Schickt eine Stunde vor jedem Analysegespräch die Erinnerung, aber nur wenn der Termin noch in Alexanders Kalender
 * steht und der Kunde nicht abgesagt hat. Jeder Termin wird nach dem Versand markiert (sdErinnert=1).
 * Schutz: Vercel schickt "Authorization: Bearer <CRON_SECRET>".
 */
import { termineImFenster, markieren } from '../_google.js';
import { erinnerung, senden } from '../_mails.js';
export const config = { runtime: 'nodejs' };

export default async function handler(req, res) {
  if (!process.env.CRON_SECRET || req.headers.authorization !== 'Bearer ' + process.env.CRON_SECRET) return res.status(401).end();
  const base = process.env.MAIL_ASSET_BASE || 'https://salesdrive.at';
  const now = Date.now();
  let n = 0;
  try {
    const list = await termineImFenster(now + 50 * 60000, now + 70 * 60000);
    for (const e of list) {
      const p = (e.extendedProperties && e.extendedProperties.private) || {};
      if (p.sdErinnert === '1') continue;
      const gast = (e.attendees || []).find((a) => !a.organizer && !a.self);
      if (!gast || gast.responseStatus === 'declined') continue;
      const start = e.start && e.start.dateTime;
      if (!start) continue;
      const m = erinnerung({ name: p.sdName || gast.displayName || '', start, telefon: p.sdTel || '' }, base);
      const r = await senden({ to: gast.email, subject: m.subject, html: m.html, text: m.text });
      if (r.ok) { await markieren(e.id, { sdErinnert: '1' }); n++; }
    }
  } catch (err) { console.error('[erinnerung]', err.message, JSON.stringify(err.body || '')); return res.status(502).json({ error: 'kalender' }); }
  return res.status(200).json({ ok: true, gesendet: n });
}
