/**
 * Nome del conto ridotto all'essenziale: in Patrimonio è "Conto Unicredit" o "Carta prepagata", nei
 * movimenti e nei collegamenti con la banca "Unicredit" o "Unicredit prepagata".
 * "Fondo Unicredit" resta diverso da "Unicredit". La prepagata è una sola: basta quella parola.
 */
const essenziale = (nome: string): string => {
  const parole = (nome || '').toLowerCase().split(/\s+/).filter(p => p && p !== 'conto' && p !== 'carta');
  return parole.includes('prepagata') ? 'prepagata' : parole.join(' ');
};

/** IBAN (senza spazi né doppioni) dei collegamenti con la banca che corrispondono a quel conto. */
export const ibanDelConto = (collegamenti: { iban: string; contoWally: string }[], conto: string): string[] => {
  const cercato = essenziale(conto);
  if (!cercato) return [];
  return [...new Set(collegamenti
    .filter(c => essenziale(c.contoWally) === cercato)
    .map(c => (c.iban || '').replace(/\s/g, '').toUpperCase())
    .filter(Boolean))];
};

/** A gruppi di quattro, come sugli estratti conto. */
export const formattaIban = (iban: string): string => iban.replace(/(.{4})(?=.)/g, '$1 ');
