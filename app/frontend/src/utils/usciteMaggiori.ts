import type { Transaction } from '../data/mockData';

/** Uscite di un mese per macro categoria: le `quante` più grandi, la somma del resto e il totale.
 *  Una categoria in negativo (rimborsi) conta nel totale ma non ha una barra sua. */
export function usciteMaggiori(uscite: Transaction[], mese: string, anno: number, quante = 5) {
  const perMacro = new Map<string, number>();
  let totale = 0;
  for (const t of uscite) {
    if (t.mese?.toLowerCase() !== mese.toLowerCase() || String(t.data).split('/')[2] !== String(anno)) continue;
    const importo = Number(t.importo) || 0;
    const macro = t.macroCategoria || 'Altro';
    totale += importo;
    perMacro.set(macro, (perMacro.get(macro) ?? 0) + importo);
  }
  const ordinate = [...perMacro].map(([nome, valore]) => ({ nome, valore })).filter(v => v.valore > 0).sort((a, b) => b.valore - a.valore);
  const altre = ordinate.slice(quante).reduce((s, v) => s + v.valore, 0);
  return { totale, maggiori: ordinate.slice(0, quante), altre };
}
