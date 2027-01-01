import type { MeseAccantonato } from '../data/mockData';

export interface MovimentoCategoria {
  nome: string;
  saldo: number;
  /** Cambio del saldo nell'ultimo mese; null se c'è un mese solo. */
  ultimoMese: number | null;
  /** Somma degli aumenti e dei cali negli ultimi 12 mesi, entrambi positivi. */
  messi: number;
  usati: number;
  /** Ultimo mese in cui il saldo è sceso, es. "Novembre 2026". */
  ultimoUso: string | null;
}

/**
 * Dai saldi di fine mese a quanto è stato messo da parte e quanto usato. Il foglio ha solo i saldi:
 * se nello stesso mese si mette e si usa, qui c'è la differenza. Il primo mese non ha un prima, quindi non conta.
 * Esempio: 480, 40, 80 → messi 40, usati 440.
 * `storico` in ordine di tempo.
 */
export function movimentiAccantonato(storico: MeseAccantonato[]): MovimentoCategoria[] {
  const ultimo = storico.at(-1);
  if (!ultimo) return [];
  const nomi = [...new Set(storico.flatMap(m => Object.keys(m.categorie)))];
  return nomi.map(nome => {
    const saldi = storico.map(m => m.categorie[nome] ?? 0);
    // Centesimi interi: senza, 0,1 + 0,2 farebbe comparire movimenti che non ci sono.
    const cambi = saldi.slice(1).map((s, i) => ({ mese: storico[i + 1], v: Math.round((s - saldi[i]) * 100) / 100 }));
    const anno = cambi.slice(-12);
    const uso = cambi.filter(c => c.v < 0).at(-1);
    return {
      nome, saldo: saldi.at(-1)!,
      ultimoMese: cambi.at(-1)?.v ?? null,
      messi: anno.reduce((t, c) => t + Math.max(0, c.v), 0),
      usati: anno.reduce((t, c) => t + Math.max(0, -c.v), 0),
      ultimoUso: uso ? `${uso.mese.mese} ${uso.mese.anno}` : null,
    };
  }).filter(c => c.saldo || c.messi || c.usati).sort((a, b) => b.saldo - a.saldo);
}
