/**
 * Terminbuchung über das Intranet-Modul Termine (admin.salesdrive.at).
 * Wird genutzt, solange im Website-Projekt keine eigenen Google-Schlüssel (GOOGLE_SA_EMAIL) hinterlegt sind.
 * Google-Kalender, Einladung mit Meet-Link, Bestätigung, Erinnerungen und Absage-Link kommen dann aus dem Intranet.
 *
 * Optional: TERMINE_BASE (Standard https://admin.salesdrive.at), TERMINE_KALENDER (Standard alexander-kiraly),
 *           TERMINE_ART (Standard analysegespraech)
 */
const BASE = () => (process.env.TERMINE_BASE || 'https://admin.salesdrive.at').replace(/\/$/, '');
const KAL = () => process.env.TERMINE_KALENDER || 'alexander-kiraly';
const ART = () => process.env.TERMINE_ART || 'analysegespraech';

export const ueberIntranet = () => !process.env.GOOGLE_SA_EMAIL || !process.env.GOOGLE_SA_KEY;

export async function intranetZeiten(von, bis) {
  const u = `${BASE()}/api/buchen/zeiten?k=${encodeURIComponent(KAL())}&a=${encodeURIComponent(ART())}`
    + `&von=${encodeURIComponent(new Date(von).toISOString())}&bis=${encodeURIComponent(new Date(bis).toISOString())}`;
  const r = await fetch(u, { headers: { Accept: 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error('intranet ' + r.status + ' ' + (j.error || '')); e.code = 502; throw e; }
  return (j.zeiten || []).filter((z) => { const t = Date.parse(z); return t >= von && t <= bis; });
}

export async function intranetBuchen({ start, name, email, telefon, firma }) {
  const r = await fetch(`${BASE()}/api/buchen`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ k: KAL(), a: ART(), start, name, email, telefon, firma, quelle: 'Website salesdrive.at' }),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 409) return { ok: false };
  if (!r.ok || !j.ok) { const e = new Error('intranet ' + r.status + ' ' + (j.grund || j.text || '')); e.code = 502; throw e; }
  return { ok: true, uid: j.verwalten || '' };
}
