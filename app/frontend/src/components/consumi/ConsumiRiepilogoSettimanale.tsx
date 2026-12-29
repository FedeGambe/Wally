import React from 'react';
import { Calendar } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import DropdownMenu from '../DropdownMenu';
import { formatEuro } from '../../utils/format';
import { fmtNum } from './ConsumiChartHelpers';
import { kpiColorAlpha, kpiTextColor, KpiRange } from '../../utils/kpiColorScale';
import type { RecordConsumo } from '../../hooks/useAnalisiConsumiData';

// Estratto da AnalisiConsumi.tsx: header "Riepilogo Settimanale" (esito +
// punteggio + selettore settimana) e i 3 sotto-widget KPI (km effettuati,
// consumo/costo, incorrenza/costo extra).
interface ConsumiRiepilogoSettimanaleProps {
  selectedWeek: RecordConsumo;
  previousWeek: RecordConsumo | null;
  kmDelta: number | null;
  litriDelta: number | null;
  prezzoDelta: number | null;
  deltaClass: (delta: number, dangerWhenPositive: boolean) => string;
  stats: { costo100: KpiRange; kmAlLitro: KpiRange; costoExtra: KpiRange; kmPersi: KpiRange; efficienza: KpiRange };
  kpiCardStyle: (value: number, range: KpiRange, higherIsBetter: boolean) => React.CSSProperties;
  kpiTextStyle: (value: number, range: KpiRange, higherIsBetter: boolean) => React.CSSProperties;
  kmLtLabel: string;
  cost100Label: string;
  kmPersiLabel: string;
  costoExtraLabel: string;
  consumiRecords: RecordConsumo[];
  setSelectedWeekState: (record: RecordConsumo) => void;
}

export default function ConsumiRiepilogoSettimanale({
  selectedWeek,
  previousWeek,
  kmDelta,
  litriDelta,
  prezzoDelta,
  deltaClass,
  stats,
  kpiCardStyle,
  kpiTextStyle,
  kmLtLabel,
  cost100Label,
  kmPersiLabel,
  costoExtraLabel,
  consumiRecords,
  setSelectedWeekState
}: ConsumiRiepilogoSettimanaleProps) {
  const settimaneOrdinate = [...consumiRecords].reverse();
  // L'esito è la classifica delle settimane per punteggio (utils/esitoSettimanale.ts):
  // il badge si colora sullo stesso punteggio, così testo e colore concordano.
  const esitoRange: KpiRange = { ...stats.efficienza, higherIsBetter: true };
  const kmGuadagnati = selectedWeek.kmPersi < 0;
  // Da dove vengono i numeri della settimana: un rifornimento, più di uno, o metà di uno che copre due settimane
  const origine = selectedWeek.bisettimanale
    ? `Metà del rifornimento del ${selectedWeek.data} (copre 2 settimane)`
    : selectedWeek.rifornimenti > 1
      ? `${selectedWeek.rifornimenti} rifornimenti, ultimo il ${selectedWeek.data}`
      : `Rifornimento: ${selectedWeek.data}`;
  const risparmio = selectedWeek.costoExtra < 0;
  return (
    <div className="bg-white dark:bg-[#0c1425]/45 p-6 rounded-3xl border border-hairline dark:border-slate-800/80 shadow-sm text-left">
      <div className="flex items-center justify-between flex-wrap gap-3 border-b border-hairline dark:border-slate-800/60 pb-4 mb-4">
        <div>
          <h2 className="font-bold text-ink dark:text-slate-100 font-display text-base">Riepilogo Settimanale</h2>
          <p className="text-2xs text-ink-soft dark:text-slate-500 mt-0.5">{selectedWeek.settimana} · Andamento consumi e inefficienze</p>
        </div>
        <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-8 sm:pr-4 w-full sm:w-auto min-w-0">
          <span
            className="px-4 py-1.5 rounded-full text-sm uppercase tracking-wider font-bold text-white transition-all light:brightness-90 dark:shadow-[0_0_20px_-3px_var(--glow)]"
            style={{
              backgroundColor: kpiTextColor(selectedWeek.efficienzaPercentuale, esitoRange),
              ['--glow' as string]: kpiColorAlpha(selectedWeek.efficienzaPercentuale, esitoRange, 0.65)
            }}
          >
            {selectedWeek.esitoSettimana}
          </span>

          <div className="text-right">
            <span className="text-3xs text-ink-soft dark:text-slate-500 font-bold uppercase tracking-wider block">Punteggio</span>
            <span className="text-xl font-black font-display text-ink dark:text-slate-100">
              {typeof selectedWeek.efficienzaPercentuale === 'number' && !isNaN(selectedWeek.efficienzaPercentuale) ? fmtNum(selectedWeek.efficienzaPercentuale, 2) : '***'}
              <span className="text-xs font-medium text-ink-soft dark:text-slate-500"> /1</span>
            </span>
          </div>

          {/* Selettore settimana: componente condiviso DropdownMenu (portal su
              document.body) invece di un pannello inline — un pannello dentro
              questa card altrimenti eredita l'hover ".glass-theme .bg-white:hover"
              di tutti gli antenati, che sbianca/rende illeggibili le voci al passaggio
              del mouse. Stesso bug già risolto altrove proprio con questo componente. */}
          <DropdownMenu
            icon={Calendar}
            label="Sett."
            hideLabelOnMobile
            accent="rose"
            widthClass="w-36"
            align="right"
            value={selectedWeek.settimana}
            displayValue={selectedWeek.settimana}
            options={settimaneOrdinate.map(r => r.settimana)}
            onSelect={(settimana) => {
              const trovata = settimaneOrdinate.find(r => r.settimana === settimana);
              if (trovata) setSelectedWeekState(trovata);
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Sotto-widget 1: Km Effettuati */}
        <div className="bg-canvas dark:bg-slate-900/40 p-4 rounded-2xl border border-hairline dark:border-slate-800/60">
          <span className="text-3xs text-ink-soft dark:text-slate-500 font-bold uppercase tracking-wider block">Chilometri Effettuati</span>
          <span className="text-4xl font-black font-display text-rose-600 dark:text-rose-400 mt-1 block">
            {fmtNum(selectedWeek.kmEffettuati, 1)} <span className="text-lg font-medium text-ink-soft dark:text-slate-500">Km</span>
          </span>
          <span className="text-3xs text-ink-soft dark:text-slate-400 mt-1.5 block font-mono">
            {origine} • {fmtNum(Number(selectedWeek.quantitaLitri), 2)} Lt • {fmtNum(Number(selectedWeek.prezzoAlLitro), 3)} €/Lt
          </span>
          {previousWeek && (
            <div className="mt-1.5 space-y-0.5">
              {kmDelta !== null && (
                <span className="text-3xs block text-ink-soft dark:text-slate-400">
                  <span className="font-bold">{kmDelta >= 0 ? '▲' : '▼'} {fmtNum(Math.abs(kmDelta), 1)} km</span> vs sett. precedente
                </span>
              )}
              {litriDelta !== null && (
                <span className="text-3xs block text-ink-soft dark:text-slate-400">
                  <span className="font-bold">{litriDelta >= 0 ? '▲' : '▼'} {fmtNum(Math.abs(litriDelta), 1)} Lt</span> vs sett. precedente
                </span>
              )}
              {prezzoDelta !== null && (
                <span className={`text-3xs block ${deltaClass(prezzoDelta, true)}`}>
                  <span className="font-bold">{prezzoDelta >= 0 ? '▲' : '▼'} {fmtNum(Math.abs(prezzoDelta), 3)} €/Lt</span> vs sett. precedente
                </span>
              )}
            </div>
          )}
        </div>

        {/* Sotto-widget 2: Consumo medio e costo */}
        <div className="h-full flex flex-col gap-3">
          <div
            className="p-3.5 rounded-xl border transition-all grid grid-cols-3 gap-2 flex-1 hover:shadow-md dark:hover:shadow-[0_0_20px_-4px_var(--glow)]"
            style={kpiCardStyle(selectedWeek.kmAlLitro, stats.kmAlLitro, true)}
          >
            <div className="col-span-2 h-full flex flex-col justify-between">
              <span className="text-3xs font-bold uppercase tracking-wider block">Consumo medio (Km/Lt)</span>
              <span className="text-xl font-bold font-display block">
                {typeof selectedWeek.kmAlLitro === 'number' && !isNaN(selectedWeek.kmAlLitro) ? fmtNum(selectedWeek.kmAlLitro, 1) + ' km/lt' : '***'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold font-mono block light:brightness-75 dark:brightness-150" style={kpiTextStyle(selectedWeek.kmAlLitro, stats.kmAlLitro, true)}>{kmLtLabel}</span>
              <span className="text-xs font-mono opacity-70 block">{fmtNum(stats.kmAlLitro.median, 1)} km/lt</span>
            </div>
          </div>
          <div
            className="p-3.5 rounded-xl border transition-all grid grid-cols-3 gap-2 flex-1 hover:shadow-md dark:hover:shadow-[0_0_20px_-4px_var(--glow)]"
            style={kpiCardStyle(selectedWeek.euroPer100Km, stats.costo100, false)}
          >
            <div className="col-span-2 h-full flex flex-col justify-between">
              <span className="text-3xs font-bold uppercase tracking-wider block">Costo / 100 Km</span>
              <span className="text-xl font-bold font-display block"><EuroAmount value={selectedWeek.euroPer100Km} /></span>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold font-mono block light:brightness-75 dark:brightness-150" style={kpiTextStyle(selectedWeek.euroPer100Km, stats.costo100, false)}>{cost100Label}</span>
              <span className="text-xs font-mono opacity-70 block">{formatEuro(stats.costo100.median)}</span>
            </div>
          </div>
        </div>

        {/* Sotto-widget 3: km persi/guadagnati e costo extra/risparmio rispetto alla mediana; sotto, lo scarto dal record personale */}
        <div className="h-full flex flex-col gap-3">
          <div
            className="p-3.5 rounded-xl border transition-all grid grid-cols-3 gap-2 flex-1 hover:shadow-md dark:hover:shadow-[0_0_20px_-4px_var(--glow)]"
            style={kpiCardStyle(selectedWeek.kmPersi, stats.kmPersi, false)}
          >
            <div className="col-span-2 h-full flex flex-col justify-between">
              <span className="text-3xs font-bold uppercase tracking-wider block">{kmGuadagnati ? 'Km Guadagnati' : 'Km Persi'}</span>
              <span className="text-xl font-bold font-display block">
                {typeof selectedWeek.kmPersi === 'number' && !isNaN(selectedWeek.kmPersi) ? fmtNum(Math.abs(selectedWeek.kmPersi), 1) + ' km' : '***'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold font-mono block light:brightness-75 dark:brightness-150" style={kpiTextStyle(selectedWeek.kmPersi, stats.kmPersi, false)}>{kmPersiLabel}</span>
              <span className="text-xs font-mono opacity-70 block">Al record: {fmtNum(selectedWeek.kmPersiRecord, 1)} km</span>
            </div>
          </div>
          <div
            className="p-3.5 rounded-xl border transition-all grid grid-cols-3 gap-2 flex-1 hover:shadow-md dark:hover:shadow-[0_0_20px_-4px_var(--glow)]"
            style={kpiCardStyle(selectedWeek.costoExtra, stats.costoExtra, false)}
          >
            <div className="col-span-2 h-full flex flex-col justify-between">
              <span className="text-3xs font-bold uppercase tracking-wider block">{risparmio ? 'Risparmio' : 'Costo Extra'}</span>
              <span className="text-xl font-bold font-display block"><EuroAmount value={Math.abs(selectedWeek.costoExtra)} /></span>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold font-mono block light:brightness-75 dark:brightness-150" style={kpiTextStyle(selectedWeek.costoExtra, stats.costoExtra, false)}>{costoExtraLabel}</span>
              <span className="text-xs font-mono opacity-70 block">Al record: {formatEuro(selectedWeek.costoExtraRecord)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 px-1 text-2xs text-ink-soft dark:text-slate-400 leading-relaxed">
        <span className="font-bold block mb-0.5 text-ink dark:text-slate-200">Come leggere i colori</span>
        L'esito è la posizione del punteggio tra tutte le tue settimane. Colori, km persi e costo extra confrontano la settimana con la tua mediana storica di consumo ({typeof stats.kmAlLitro.median === 'number' && !isNaN(stats.kmAlLitro.median) ? fmtNum(stats.kmAlLitro.median, 1) + ' km/lt' : '***'}): una settimana normale vale zero, una migliore mostra km guadagnati e risparmio. "Al record" è quanto avresti potuto risparmiare consumando come nella tua settimana migliore.
      </div>
    </div>
  );
}
