import type { PresetUscita } from '../config/datiBaseSeed';

export interface SpesaFissa { preset: PresetUscita; pagata: number | null }

/**
 * Spese fisse (preset di "Uscite Ricorrenti") del mese: una è pagata se tra le
 * uscite del mese ce n'è una con la descrizione uguale al nome del preset
 * (stessa regola di AggiungiUsciteRicorrentiForm). Ordinate per giorno del mese.
 */
export function speseFisseDelMese(preset: PresetUscita[], uscite: { descrizione: string; importo: number }[]) {
  const righe: SpesaFissa[] = [...preset]
    .sort((a, b) => a.giornoDelMese - b.giornoDelMese)
    .map(p => {
      const trovate = uscite.filter(t => t.descrizione === p.nome);
      return { preset: p, pagata: trovate.length ? trovate.reduce((s, t) => s + (Number(t.importo) || 0), 0) : null };
    });
  const mancanti = righe.filter(r => r.pagata === null);
  return { righe, mancanti, totaleMancante: mancanti.reduce((s, r) => s + r.preset.importo, 0) };
}
