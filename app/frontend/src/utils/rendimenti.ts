import { formatEuro } from './format';

/** Riepilogo dei mesi di rendimento (in ordine di tempo) per la card "Guadagno totale" da telefono. */
export function riepilogoRendimenti(righe: any[]) {
  const n = (r: any, campo: string) => Number(r[campo]) || 0;
  const media = (campo: string) => righe.reduce((s, r) => s + n(r, campo), 0) / righe.length;
  const e = 'rendimentoMensileEuro';
  return {
    mediaEuro: media(e),
    mediaPerc: media('rendimentoMensilePerc'),
    migliore: righe.reduce((a, r) => (n(r, e) > n(a, e) ? r : a)),
    peggiore: righe.reduce((a, r) => (n(r, e) < n(a, e) ? r : a)),
    positivi: righe.filter(r => n(r, e) > 0).length,
  };
}

/** Media di `campo` sui 12 mesi che finiscono in ogni riga; null finché non ce ne sono 12. */
export const mediaMobile12 = (righe: any[], campo: string): (number | null)[] => righe.map((_, i) =>
  i < 11 ? null : righe.slice(i - 11, i + 1).reduce((s, r) => s + (Number(r[campo]) || 0), 0) / 12);

/**
 * Totale versato fino alla riga `indice` di Rendimenti. Finché il mese non è verificato
 * (portafoglio a 0) il totale del foglio può essere vuoto o a metà: si parte da quello
 * dell'ultimo mese verificato e si aggiungono i versamenti dei mesi dopo.
 * Esempio: dicembre verificato con 9.000 € versati, a gennaio 657 €: 9.657 €.
 */
export function versatoFinoA(righe: any[], indice: number): number {
  let dopo = 0;
  for (let i = indice; i >= 0; i--) {
    if (Number(righe[i].valoreAttualePortafoglio) > 0) return Number(righe[i].importoInvestitoCumulato || 0) + dopo;
    dopo += Number(righe[i].importoMensileInvestito || 0);
  }
  return Number(righe[indice]?.importoInvestitoCumulato || 0);
}

/**
 * Perché la somma delle fette della torta non è il versato al centro; null se coincidono (a meno di 1 €).
 * Una vendita in guadagno e i saveback abbassano il versato ma non le fette; le commissioni sono solo nel versato.
 */
export function notaFette(fette: number, versato: number): string | null {
  if (Math.abs(fette - versato) < 1) return null;
  return fette > versato
    ? `Gli strumenti sommano ${formatEuro(fette)}, più del versato: dal versato sono tolti i guadagni delle vendite e i saveback.`
    : `Gli strumenti sommano ${formatEuro(fette)}, meno del versato, che comprende anche le commissioni.`;
}
