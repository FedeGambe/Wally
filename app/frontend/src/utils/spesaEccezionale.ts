import type { Transaction } from '../data/mockData';

/** Quota del totale oltre la quale una spesa sola decide il confronto. */
const QUOTA = 0.25;

/**
 * La spesa del periodo prima che da sola falsa il confronto (es. l'acquisto dell'auto): la più
 * grande, se supera un quarto del totale. `variazione` è la differenza % di `ora` senza contarla.
 * Esempio: prima 1.000 € di cui 600 € per una bici, ora 420 €: non −58%, ma +5%.
 */
export function spesaEccezionale(prima: Transaction[], ora: number): { spesa: Transaction; variazione: number } | null {
  let totale = 0;
  let spesa: Transaction | null = null;
  for (const t of prima) {
    const v = Number(t.importo) || 0;
    totale += v;
    if (v > (Number(spesa?.importo) || 0)) spesa = t;
  }
  const resto = totale - (Number(spesa?.importo) || 0);
  if (!spesa || resto <= 0 || Number(spesa.importo) <= totale * QUOTA) return null;
  return { spesa, variazione: (ora - resto) / resto * 100 };
}
