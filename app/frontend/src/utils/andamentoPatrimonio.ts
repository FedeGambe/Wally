import { getMonthIndex } from './date';

/** I campi di un mese del grafico Patrimonio che il saldo vero dei conti sostituisce. */
interface MeseAndamento {
  mese: string;
  anno: number;
  risparmioCumulativo: number;
  accantonato: number;
  andamentoNetto?: number;
  andamentoNettoStimaOttimistica?: number;
  andamentoNettoStimaPessimistica?: number;
}

/**
 * Chiude il grafico sul saldo vero: nel mese in corso liquidità, accantonato e patrimonio sono quelli
 * della scheda Patrimonio, non la ricostruzione da entrate e uscite, che perde i movimenti non segnati.
 * Gli altri mesi restano com'erano. L'investito no: senza la verifica di fine mese resta una stima.
 * Dove c'era la stima del patrimonio le due linee finiscono sul valore vero, così il tratteggio ci arriva.
 * Esempio: grafico a 9.000 €, conti a 10.000 € → l'ultimo punto è 10.000 €.
 */
export function chiudiSulSaldoVero<T extends MeseAndamento>(
  serie: T[], conti: { disponibile: number; accantonato: number; totale: number }, meseInCorso: (mese: string, anno: number) => boolean,
): T[] {
  const ultimo = serie.at(-1);
  if (!ultimo || !conti.totale || !meseInCorso(ultimo.mese, ultimo.anno)) return serie;
  return [...serie.slice(0, -1), {
    ...ultimo,
    risparmioCumulativo: conti.disponibile, accantonato: conti.accantonato, andamentoNetto: conti.totale,
    ...(ultimo.andamentoNettoStimaOttimistica !== undefined && {
      andamentoNettoStimaOttimistica: conti.totale, andamentoNettoStimaPessimistica: conti.totale,
    }),
  }];
}

/**
 * Quanto c'era nel fondo pensione mese per mese: { anno * 12 + mese: euro }.
 * Nel foglio il mese può essere solo il nome ("maggio"): l'anno si ricava andando a ritroso da oggi.
 * Due righe di fila con lo stesso nome sono lo stesso mese, e vale l'ultima.
 * Esempio: a gennaio 2027 le righe "ottobre, novembre" sono ottobre e novembre 2026.
 */
export function fondoPensionePerMese(righe: { mese?: string; totAccumulato?: unknown; totCumulativo?: unknown }[], oggi = new Date()): Map<number, number> {
  const perMese = new Map<number, number>();
  let dopo = oggi.getFullYear() * 12 + oggi.getMonth();
  for (const r of [...righe].reverse()) {
    const mese = getMonthIndex(r.mese ?? ''), totale = Number(r.totAccumulato || r.totCumulativo) || 0;
    if (mese === -1 || !totale) continue;
    const anno = /\b(?:20)?(\d{2})\b/.exec(r.mese ?? '');
    const k = anno ? (2000 + Number(anno[1])) * 12 + mese : dopo - ((dopo - mese) % 12);
    if (!perMese.has(k)) perMese.set(k, totale);
    dopo = k;
  }
  return perMese;
}
