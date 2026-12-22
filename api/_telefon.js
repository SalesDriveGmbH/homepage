/**
 * Telefonnummer vereinheitlichen, bevor sie an Close, Kalender oder Mails geht.
 * Close rät bei Nummern ohne Vorwahl das Land (Österreich). Deshalb geht hier keine Nummer mehr ungeprüft durch.
 *
 * Ergebnis: { nummer, sicher }. sicher ist false, wenn keine Vorwahl dabei war und das Land nicht eindeutig ist.
 */
export function telefonPruefen(roh) {
  const original = String(roh || '').trim();
  let s = original.replace(/\(0\)/g, '').replace(/^00/, '+');
  let z = s.replace(/\D/g, '');
  if (s.startsWith('+')) {
    z = z.replace(/^(43|49|41)0+/, '$1');
    return { nummer: '+' + z, sicher: /^[1-9]\d{7,14}$/.test(z) };
  }
  z = z.replace(/^0+/, '');
  if (/^1[567]\d{8,9}$/.test(z)) return { nummer: '+49' + z, sicher: true }; // deutsche Handynummer
  if (/^491[567]\d{8,9}$/.test(z) || /^436[5-9]\d{7,10}$/.test(z)) return { nummer: '+' + z, sicher: true };
  return { nummer: original, sicher: false };
}
