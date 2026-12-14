/**
 * SalesDrive · Vercel Serverless Function
 * GET /api/termin/slots?von=YYYY-MM-DD&bis=YYYY-MM-DD
 * Antwort: { slots: ["2026-12-15T08:00:00.000Z", ...] }  freie Startzeiten aus Alexanders Google Kalender nach REGELN.
 */
import { freieZeiten } from '../_google.js';
import { ueberIntranet, intranetZeiten } from '../_intranet.js';
export const config = { runtime: 'nodejs' };
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const { von, bis } = req.query || {};
  if (!DAY.test(von || '') || !DAY.test(bis || '')) return res.status(400).json({ error: 'von/bis' });
  const a = Date.parse(von + 'T00:00:00Z') - 2 * 3600000, b = Date.parse(bis + 'T23:59:59Z');
  if (b - a > 31 * 864e5 || b < a) return res.status(400).json({ error: 'range' });
  try {
    const slots = ueberIntranet() ? await intranetZeiten(a, b) : await freieZeiten(a, b);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ slots });
  } catch (e) {
    console.error('[slots]', e.message, JSON.stringify(e.body || ''));
    return res.status(e.code || 502).json({ error: 'kalender' });
  }
}
