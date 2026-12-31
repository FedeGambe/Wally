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

export interface SpesaInArrivo { preset: PresetUscita; data: Date }

/**
 * Spese fisse non ancora registrate da qui a `giorni` giorni, in ordine di data. Quelle
 * del mese in corso con la data già passata restano in elenco: mancano nel foglio. Il
 * giorno si ferma all'ultimo del mese (31 in un mese da 30), come quando si registrano.
 */
export function speseInArrivo(preset: PresetUscita[], uscite: { data: string; descrizione: string; importo: number }[], oggi: Date, giorni: number): SpesaInArrivo[] {
  const fine = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + giorni);
  const elenco: SpesaInArrivo[] = [];
  for (let primo = new Date(oggi.getFullYear(), oggi.getMonth(), 1); primo <= fine; primo = new Date(primo.getFullYear(), primo.getMonth() + 1, 1)) {
    const anno = primo.getFullYear(), mese = primo.getMonth();
    const ultimo = new Date(anno, mese + 1, 0).getDate();
    const delMese = uscite.filter(t => {
      const [, m, a] = String(t.data).split('/').map(Number);
      return m === mese + 1 && a === anno;
    });
    for (const { preset: p } of speseFisseDelMese(preset, delMese).mancanti) {
      const data = new Date(anno, mese, Math.min(p.giornoDelMese, ultimo));
      if (data <= fine) elenco.push({ preset: p, data });
    }
  }
  return elenco.sort((a, b) => a.data.getTime() - b.data.getTime());
}
