import React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import { MotivoWally } from '../LogoWally';
import { formatEuro } from '../../utils/format';
import { getMonthIndex } from '../../utils/date';
import type { RisparmioMese } from '../../data/mockData';
import { useFinanceData } from '../../context/FinanceDataContext';

interface PanoramicaRendicontoWidgetProps {
  currentMonthData: RisparmioMese;
  /** Quote delle entrate da risparmiare e da investire, in % (soglie del mese). */
  sogliaRisparmio: number;
  sogliaInvestito: number;
  /** Spendibile del mese meno le spese secondarie già fatte (usePanoramicaData). */
  spendibileResiduo?: number;
  /** Presente se lo stipendio del mese non è ancora registrato (usePanoramicaData). */
  stimaStipendio?: { mediana: number; entrate: number; spendibile: number } | null;
  onOpenDetail: () => void;
}

/**
 * Card "Questo mese" della Home, su telefono e su computer: l'ancora spendibile
 * come cifra principale con la barra del ritmo, sotto entrate e spese dal foglio Risparmio e
 * in fondo i due risultati, investito e risparmio, ognuno col suo obiettivo. Al tocco/clic apre il dettaglio del mese.
 */
export default function PanoramicaRendicontoWidget({ currentMonthData, sogliaRisparmio, sogliaInvestito, spendibileResiduo, stimaStipendio, onOpenDetail }: PanoramicaRendicontoWidgetProps) {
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

  // Ritmo: quanto dello spendibile è andato e, nel mese in corso, a che punto è il mese e
  // quanto resta al giorno (oggi compreso). Senza rosso prima dello sforamento: spendere
  // di più a inizio mese è normale, la stima di chiusura sta nella card Uscite.
  const quotaSpesa = spendibileMancante ? 0 : Math.min(100, Math.max(0, (1 - spendibileResiduo! / spendibileMese) * 100));
  const giorniMese = new Date(oggi.getFullYear(), oggi.getMonth() + 1, 0).getDate();
  const giorniRimasti = giorniMese - oggi.getDate() + 1;
  const quotaMese = (oggi.getDate() / giorniMese) * 100;
  const alGiorno = eMeseInCorso && !spendibileMancante && !sforato ? spendibileResiduo! / giorniRimasti : null;

  const obiettivo = (soglia: number) => (stimaStipendio ? stimaStipendio.entrate : currentMonthData.entrate) * soglia / 100;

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
      className="fondo-sidebar bordo-sidebar relative overflow-hidden isolate w-full h-full light:bg-white dark:bg-slate-900 border border-hairline dark:border-slate-800 text-ink dark:text-white p-5 lg:p-6 rounded-3xl shadow-sm text-left flex flex-col cursor-pointer transition-transform duration-200 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <MotivoWally sfumato />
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
        {alGiorno !== null && (
          <span className="block mt-2 text-sm text-ink dark:text-white">
            {giorniRimasti === 1 ? 'fino a stasera' : <>
              {alGiorno < 1 ? 'meno di ' : 'circa '}<strong className="font-bold">{Math.max(1, Math.round(alGiorno)).toLocaleString('it-IT')} €{asterisco} al giorno</strong> fino al {giorniMese}
            </>}
          </span>
        )}
        {!spendibileMancante && (
          <span aria-hidden="true" className={`relative block h-3 rounded-full bg-ink/10 dark:bg-white/10 ${eMeseInCorso ? 'mt-7' : 'mt-4'}`}>
            <span className={`absolute inset-y-0 left-0 rounded-full ${sforato ? 'bg-down' : 'bg-accent'}`} style={{ width: `${quotaSpesa}%` }} />
            {eMeseInCorso && (
              <span className="absolute -inset-y-1 w-0.5 -ml-px rounded-full bg-ink dark:bg-white" style={{ left: `${quotaMese}%` }}>
                <span className={`absolute bottom-full mb-0.5 text-2xs font-semibold leading-none ${quotaMese > 90 ? 'right-0' : quotaMese < 10 ? 'left-0' : 'left-1/2 -translate-x-1/2'}`}>oggi</span>
              </span>
            )}
          </span>
        )}
        <span className="block mt-2.5 text-xs text-ink-soft dark:text-slate-400">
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

      <span className="block mt-5 space-y-3 border-t border-hairline dark:border-slate-800 pt-4">
        {([
          ['Entrate', currentMonthData.entrate],
          ['Spese primarie', -currentMonthData.spesePrimarie],
          ['Spese secondarie', -currentMonthData.speseSecondarie],
        ] as const).map(([nome, valore]) => (
          <span key={nome} className="flex items-center justify-between text-xs">
            <span className="text-ink-soft dark:text-slate-400 font-medium">{nome}</span>
            <span className="font-bold font-display text-ink dark:text-slate-200">{formatEuro(valore || 0)}</span>
          </span>
        ))}
      </span>

      <span className="mt-auto block">
        <span className="mt-4 pt-4 border-t border-hairline dark:border-slate-800 grid grid-cols-2 gap-3">
          <Risultato nome="Investito" valore={currentMonthData.investito} obiettivo={obiettivo(sogliaInvestito)} stimato={!!stimaStipendio}
            colore="text-sky-700 dark:text-sky-400" />
          <Risultato nome="Risparmio" valore={currentMonthData.risparmioNetto} obiettivo={obiettivo(sogliaRisparmio)} stimato={!!stimaStipendio}
            colore="text-emerald-700 dark:text-emerald-400" />
        </span>
      </span>

      {aggiornamento && (
        <span className="block mt-3 text-2xs text-ink-soft dark:text-slate-400" aria-live="polite">{aggiornamento}</span>
      )}
    </button>
  );
}

/** Investito o Risparmio: la cifra e, sotto, a che punto è l'obiettivo del mese.
 *  Senza stipendio registrato l'obiettivo è stimato: si mostra e basta, senza esito. */
function Risultato({ nome, valore, obiettivo, stimato, colore }: { nome: string; valore: number; obiettivo: number; stimato: boolean; colore: string }) {
  const manca = obiettivo - valore;
  return (
    <span className="block min-w-0">
      <span className="block text-2xs font-bold uppercase tracking-wider text-ink-soft dark:text-slate-400">{nome}</span>
      <span className={`block mt-1 text-xl font-black font-display leading-none tabular-nums ${colore}`}><EuroAmount value={valore} /></span>
      {obiettivo > 0 && (
        <span className="mt-1.5 flex items-start gap-1 text-2xs text-ink-soft dark:text-slate-400">
          {stimato ? `obiettivo ${formatEuro(obiettivo)}*` : manca <= 0 ? (
            <><Check className="w-3.5 h-3.5 shrink-0 mt-px text-up" />obiettivo {formatEuro(obiettivo)}</>
          ) : `−${Math.ceil(manca).toLocaleString('it-IT')} € all'obiettivo`}
        </span>
      )}
    </span>
  );
}
