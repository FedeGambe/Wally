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
