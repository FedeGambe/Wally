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
