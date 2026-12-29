import React from 'react';
import { ChevronRight } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import { MotivoWally } from '../LogoWally';
import { formatEuro } from '../../utils/format';
import { getMonthIndex } from '../../utils/date';
import type { RisparmioMese } from '../../data/mockData';
import { useFinanceData } from '../../context/FinanceDataContext';

interface PanoramicaRendicontoWidgetProps {
  currentMonthData: RisparmioMese;
  sogliaRisparmio: number;
  /** Spendibile del mese meno le spese secondarie già fatte (usePanoramicaData). */
  spendibileResiduo?: number;
  /** Presente se lo stipendio del mese non è ancora registrato (usePanoramicaData). */
  stimaStipendio?: { mediana: number; spendibile: number } | null;
  onOpenDetail: () => void;
}

/**
 * Card "Questo mese", la prima della Home su telefono e su computer: l'ancora
 * spendibile come cifra principale, sotto le voci del mese dal foglio Risparmio
 * e la soglia di risparmio. Al tocco/clic apre il dettaglio del mese.
 */
export default function PanoramicaRendicontoWidget({ currentMonthData, sogliaRisparmio, spendibileResiduo, stimaStipendio, onOpenDetail }: PanoramicaRendicontoWidgetProps) {
  const oggi = new Date();
  const eMeseInCorso = getMonthIndex(currentMonthData.mese) === oggi.getMonth() && currentMonthData.anno === oggi.getFullYear();
  const titolo = eMeseInCorso ? 'Questo mese' : `${currentMonthData.mese} ${currentMonthData.anno}`;
  // La colonna Spendibile arriva come 0 quando nel foglio è vuota: in quel caso
  // il residuo non ha senso e si mostra "—" invece di una cifra inventata.
  // Senza stipendio lo spendibile è stimato con quello mediano: l'asterisco lo segnala.
  const spendibileMese = stimaStipendio ? stimaStipendio.spendibile : currentMonthData.spendibile;
  const spendibileMancante = !spendibileMese || spendibileResiduo === undefined;
  const asterisco = stimaStipendio ? '*' : '';
  const sforato = !spendibileMancante && spendibileResiduo! < 0;

  // Da quando sono queste cifre: l'ultima lettura riuscita dal foglio in questa
  // sessione; prima della prima lettura sono quelle salvate sul dispositivo.
  // In incognito (e nella demo) i dati sono finti, quindi niente riga.
  const { isIncognito, isRefreshing, ultimoPullRiuscito } = useFinanceData();
  const aggiornamento = isIncognito
    ? null
    : isRefreshing
      ? 'Lettura del foglio in corso…'
      : ultimoPullRiuscito
        ? `Foglio letto alle ${new Date(ultimoPullRiuscito).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`
        : 'Dati salvati su questo dispositivo, foglio non ancora letto';

  return (
    <button
      type="button"
      onClick={onOpenDetail}
      className="fondo-sidebar bordo-sidebar relative overflow-hidden isolate w-full h-full bg-canvas dark:bg-slate-900 border border-hairline dark:border-slate-800 text-ink dark:text-white p-5 lg:p-6 rounded-3xl shadow-sm text-left flex flex-col cursor-pointer transition-transform duration-200 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <MotivoWally />
      <span className="flex items-center justify-between gap-3">
        <span className="text-base font-bold font-display text-ink dark:text-white capitalize">{titolo}</span>
        <span className="flex items-center gap-0.5 text-2xs font-semibold text-ink-soft dark:text-slate-400">
          Dettaglio
          <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </span>

      <span className="block mt-4">
        <span className="block text-2xs font-bold uppercase tracking-wider text-ink-soft dark:text-slate-400">
          {sforato ? 'Oltre lo spendibile di' : 'Ancora spendibile'}
        </span>
        <span className={`block mt-1.5 text-4xl font-black font-display leading-none tabular-nums ${sforato ? 'text-rose-600 dark:text-rose-400' : 'text-ink dark:text-white'}`}>
          {spendibileMancante ? '—' : <><EuroAmount value={Math.abs(spendibileResiduo!)} />{asterisco}</>}
        </span>
        <span className="block mt-2 text-xs text-ink-soft dark:text-slate-400">
          {spendibileMancante
            ? 'Spendibile del mese non impostato nel foglio Risparmio.'
            : `su ${formatEuro(spendibileMese)}${asterisco} del mese, tolte le spese secondarie`}
        </span>
        {stimaStipendio && !spendibileMancante && (
          <span className="block mt-1 text-2xs text-ink-soft dark:text-slate-400">
            * Stipendio non ancora registrato: stimato con quello mediano degli ultimi 6 mesi ({formatEuro(stimaStipendio.mediana)}).
          </span>
        )}
      </span>

      <span className="block my-5 space-y-3 border-t border-b border-hairline dark:border-slate-800 py-4">
        <span className="flex items-center justify-between text-xs">
          <span className="text-ink-soft dark:text-slate-400 font-medium">Entrate registrate:</span>
          <span className="font-bold font-display text-ink dark:text-white">{formatEuro(currentMonthData.entrate)}</span>
        </span>
        <span className="flex items-center justify-between text-xs">
          <span className="text-ink-soft dark:text-slate-400 font-medium">Spese Primarie:</span>
          <span className="font-bold font-display text-ink dark:text-slate-300">{formatEuro(currentMonthData.spesePrimarie)}</span>
        </span>
        <span className="flex items-center justify-between text-xs">
          <span className="text-ink-soft dark:text-slate-400 font-medium">Spese Secondarie:</span>
          <span className="font-bold font-display text-ink dark:text-slate-300">{formatEuro(currentMonthData.speseSecondarie)}</span>
        </span>
        <span className="flex items-center justify-between text-xs">
          <span className="text-ink-soft dark:text-slate-400 font-medium">Spese totali:</span>
          <span className="font-bold font-display text-ink dark:text-slate-300">{formatEuro(currentMonthData.speseTotali)}</span>
        </span>
        <span className="flex items-center justify-between text-xs">
          <span className="text-ink-soft dark:text-slate-400 font-medium">Investito:</span>
          <span className="font-bold font-display text-accent-strong dark:text-[#15b4b7]">{formatEuro(currentMonthData.investito)}</span>
        </span>
        <span className="flex items-center justify-between pt-2 border-t border-hairline dark:border-slate-800/60 text-xs">
          <span className="text-ink dark:text-slate-200 font-bold">Risparmio Netto:</span>
          <span className="text-base font-black font-display text-emerald-700 dark:text-emerald-400"><EuroAmount value={currentMonthData.risparmioNetto} /></span>
        </span>
      </span>

      <span className="mt-auto flex items-center justify-between text-xs text-ink dark:text-slate-300 bg-white/70 dark:bg-slate-950 p-3.5 rounded-2xl border border-hairline dark:border-slate-800">
        <span className="flex items-center gap-1.5 font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Soglia Target ({sogliaRisparmio}%)
        </span>
        <span className="font-extrabold text-emerald-700 dark:text-emerald-400">{formatEuro(currentMonthData.entrate * (sogliaRisparmio / 100))}</span>
      </span>

      {aggiornamento && (
        <span className="block mt-3 text-2xs text-ink-soft dark:text-slate-400" aria-live="polite">{aggiornamento}</span>
      )}
    </button>
  );
}
