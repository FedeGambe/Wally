/** IBAN (senza spazi né doppioni) dei collegamenti con la banca che hanno quel "Conto Wally". */
export const ibanDelConto = (collegamenti: { iban: string; contoWally: string }[], conto: string): string[] => {
  const pulito = (s: string) => (s || '').trim().toLowerCase();
  if (!pulito(conto)) return [];
  return [...new Set(collegamenti
    .filter(c => pulito(c.contoWally) === pulito(conto))
    .map(c => (c.iban || '').replace(/\s/g, '').toUpperCase())
    .filter(Boolean))];
};

/** A gruppi di quattro, come sugli estratti conto. */
export const formattaIban = (iban: string): string => iban.replace(/(.{4})(?=.)/g, '$1 ');
