import React, { useMemo, useState } from 'react';
import { Activity, BarChart3, TrendingUp } from 'lucide-react';
import { Area, Bar, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';
import { ASSE_X, ASSE_Y, GRIGLIA , Grafico } from '../grafici/struttura';
import { toMeseCompatto } from '../../utils/date';
import { useIsMobile } from '../../hooks/useIsMobile';
import { formatAxisCompact } from '../../utils/format';
import Segmentato from '../Segmentato';
import { useFinanceData } from '../../context/FinanceDataContext';
import { COLORI_ASSET, computeRealAssetAllocation } from '../../utils/cruscottoInvestimenti';
import { parseMeseStringToMonthYear } from '../../hooks/useInvestimentiData';

// Serie impilate (aree nel Cumulato, barre nel Mensile), dal basso. Colori come la torta asset.
const AREE = [
  ['Azioni', 'Azionario', COLORI_ASSET.Azioni],
  ['Obbligazioni', 'Obbligazionario', COLORI_ASSET.Obbligazioni],
  ['Monetari', 'Monetario', COLORI_ASSET.Monetari],
  ['capitale', 'Capitale Investito', '#94a3b8'],
  ['rendimento', 'Rendimento', '#a855f7'],
] as const;

// Estratto da CruscottoGenerale.tsx: la card "Andamento Investimenti", con
// switch Cumulato/Mensile e Storico/Ultimi 12 mesi. Layout ricalcato 1:1 da
// Rendimenti.tsx (widget "Andamento Rendimenti").
//
// `timeRange`/`setTimeRange` restano prop (non stato locale): `chartData` è
// già calcolato dal genitore (useInvestimentiData) IN BASE a `timeRange`
// (vista "storico" vs "12 mesi" per il grafico Cumulato) — se diventasse
// stato locale qui, i bottoni Storico/12 Mesi smetterebbero di rifiltrare
// chartData, perché il genitore non saprebbe mai che è cambiato.
interface CruscottoInvestmentTrendChartProps {
  chartData: any[];
  localRendimenti: any[];
  timeRange: 'storico' | '12mesi';
  setTimeRange: (range: 'storico' | '12mesi') => void;
  formatEuro: (val: any) => string;
}

export default function CruscottoInvestmentTrendChart({
  chartData,
  localRendimenti,
  timeRange,
  setTimeRange,
  formatEuro
}: CruscottoInvestmentTrendChartProps) {
  const isMobile = useIsMobile();
  const [chartView, setChartView] = useState<'cumulato' | 'mensile'>('cumulato');

  // Per l'investimento mensile il versamento è noto subito (a differenza della
  // valutazione di portafoglio, disponibile solo a fine mese): includiamo quindi
  // anche il mese corrente se il bonifico risulta già registrato, invece di
  // fermarci al penultimo mese come fa la vista "cumulato".
  const activeRendimentiMensili = localRendimenti.filter(
    (r: any) => r && typeof r.importoMensileInvestito === 'number' && r.importoMensileInvestito !== 0
  );
  const chartDataMensile = timeRange === '12mesi' ? activeRendimentiMensili.slice(-12) : activeRendimentiMensili;
  const { data } = useFinanceData();
  // Importo (cumulato o del mese) ripartito per asset + rendimento sopra. Le commissioni (nel
  // capitale, in nessun asset) sono spalmate in proporzione.
  // ponytail: nel Cumulato un rendimento negativo si sovrappone all'area sotto (la cima resta giusta).
  const activeChartData: any[] = useMemo(() => {
    const mensile = chartView === 'mensile';
    return (mensile ? chartDataMensile : chartData).map((r: any) => {
      const p = parseMeseStringToMonthYear(r.mese);
      const strumenti = p ? computeRealAssetAllocation(data, p.month, p.year, mensile ? 'exact' : 'upTo').detailData : [];
      const perTipo = (tipo: string) => strumenti.reduce((t, s) => t + (s.tipo === tipo ? s.importoInvestito : 0), 0);
      const capitale = Number(mensile ? r.importoMensileInvestito : r.importoInvestitoCumulato) || 0;
      const totale = perTipo('Azioni') + perTipo('Obbligazioni') + perTipo('Monetari');
      const quota = (tipo: string) => (totale ? (perTipo(tipo) / totale) * capitale : 0);
      return {
        ...r,
        Azioni: quota('Azioni'),
        Obbligazioni: quota('Obbligazioni'),
        Monetari: quota('Monetari'),
        capitale: totale ? 0 : capitale, // senza dettaglio per strumento resta un'area unica
        rendimento: mensile ? Number(r.rendimentoMensileEuro) || 0 : (Number(r.valoreAttualePortafoglio) || 0) - capitale,
      };
    });
  }, [chartView, chartDataMensile, chartData, data]);
  const aree = AREE.filter(([k]) => activeChartData.some((r: any) => r[k] !== 0));
  // Massimo assoluto delle serie effettivamente disegnate: decide se l'asse Y può
  // usare la notazione compatta "k" (vedi formatAxisCompact in utils/format.ts).
  const yAxisMaxAbs = activeChartData.reduce((max: number, row: any) => {
    const keys = chartView === 'mensile' ? ['importoMensileInvestito', 'rendimentoMensileEuro'] : ['importoInvestitoCumulato', 'valoreAttualePortafoglio'];
    return keys.reduce((m, k) => Math.max(m, Math.abs(Number(row[k]) || 0)), max);
  }, 0);

  // Telefono: niente riquadro dentro la card, le due scelte stanno su una riga sola.
  const isPhone = useIsMobile(768);
  const sceltaVista = (
    <Segmentato accento="sky" etichetta="Vista del grafico" attiva={chartView} onChange={v => { setChartView(v); setTimeRange(v === 'cumulato' ? 'storico' : '12mesi'); }}
      voci={[['cumulato', 'Cumulato'], ['mensile', 'Mensile']]} />
  );

  return (
    <div className="bg-white dark:bg-[#0c1425]/45 p-6 rounded-3xl border border-hairline dark:border-slate-800/80 shadow-sm">
      <div className="flex flex-col max-md:flex-row max-md:items-start sm:flex-row sm:items-center justify-between gap-3 mb-1">
        <h2 className="font-bold text-ink dark:text-slate-100 font-display text-base flex items-center gap-1.5">
          <Activity className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          Andamento Investimenti
        </h2>
        {!isPhone && sceltaVista}
      </div>
      <p className="text-xs text-ink-soft dark:text-slate-500 mb-4 font-medium">
        Andamento del portafoglio nel tempo, {chartView === 'mensile' ? 'versamenti per asset e rendimento di ogni mese' : 'capitale investito per asset e rendimento'}.
      </p>

      <div className={isPhone ? 'flex flex-col h-[380px]' : 'flex flex-col h-[440px] p-4 rounded-2xl bg-canvas/60 dark:bg-slate-900/20 border border-hairline/70 dark:border-slate-800/60'}>
        <div className="flex items-center justify-between max-md:justify-start gap-3 max-md:gap-2 mb-2 max-md:mb-4">
          {isPhone && sceltaVista}
          <h3 className="max-md:hidden font-bold text-ink dark:text-slate-200 text-sm flex items-center gap-1.5">
            {chartView === 'mensile' ? <BarChart3 className="w-4 h-4 text-sky-600 dark:text-sky-400" /> : <TrendingUp className="w-4 h-4 text-sky-600 dark:text-sky-400" />}
            {chartView === 'mensile' ? 'Investimento Mensile' : 'Investimento Cumulato'}
          </h3>
          <Segmentato accento="sky" etichetta="Periodo" attiva={timeRange} onChange={setTimeRange}
            voci={[['storico', 'Storico'], ['12mesi', <><span className="sm:hidden">Ultimi 12 M.</span><span className="hidden sm:inline">Ultimi 12 Mesi</span></>]]} />
        </div>
        <p className="max-md:hidden text-2xs text-ink-soft dark:text-slate-500 mb-2 font-medium">
          {chartView === 'mensile'
            ? 'Versato nel mese in azionario, obbligazionario e monetario, più il rendimento del mese.'
            : 'Capitale azionario, obbligazionario e monetario, con sopra il rendimento: in cima il valore di mercato.'}
        </p>
        <div className="max-md:hidden flex justify-between items-center mb-3">
          <span className="text-3xs uppercase font-extrabold text-ink-soft tracking-wider">
            {timeRange === '12mesi' ? 'Focus Periodo (Ultimi 12 Mesi)' : 'Storico Completo'}
          </span>
          <span className="text-3xs text-ink-soft">
            {activeChartData.length > 0 ? `${activeChartData[0]?.mese} - ${activeChartData[activeChartData.length - 1]?.mese}` : ''}
          </span>
        </div>
        <Grafico className="flex-1 min-h-0" data={activeChartData} stackOffset={chartView === 'mensile' ? 'sign' : 'none'}>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="mese" tickFormatter={toMeseCompatto} />
          <YAxis {...ASSE_Y}
            width={isMobile ? 50 : 60}
            tickFormatter={(val) => isMobile
              ? formatAxisCompact(val, yAxisMaxAbs)
              : `${Number(val).toLocaleString('it-IT')}\u00A0€`}
          />
          <Tooltip
            formatter={(value: any) => formatEuro(value)}
            contentStyle={{
              background: '#1e293b',
              border: 'none',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '11px',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
            }}
            itemStyle={{ color: '#fff' }}
            labelStyle={{ color: '#94a3b8', fontWeight: 'bold' }}
          />
          {aree.map(([chiave, nome, colore]) => chartView === 'mensile' ? (
            <Bar key={chiave} stackId="asset" name={nome} dataKey={chiave} fill={colore} maxBarSize={48} />
          ) : (
            <Area key={chiave} type="monotone" stackId="asset" name={nome} dataKey={chiave} stroke={colore} strokeWidth={2} fill={colore} fillOpacity={0.3} dot={false} activeDot={{ r: 4 }} />
          ))}
        
        </Grafico>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-2 text-2xs font-semibold text-ink-soft">
          {aree.map(([chiave, nome, colore]) => (
            <span key={chiave} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: colore }} />
              {nome}
            </span>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-hairline dark:border-slate-800 text-xs font-semibold text-ink-soft flex justify-between items-center shrink-0">
          <div>
            <span className="block text-3xs uppercase text-ink-soft font-bold">Inizio Range</span>
            <span className="text-ink dark:text-slate-100 font-bold font-mono">
              <span className="sm:hidden">{activeChartData[0]?.mese ? toMeseCompatto(activeChartData[0].mese) : 'N/D'}</span>
              <span className="hidden sm:inline">{activeChartData[0]?.mese || 'N/D'}</span>
            </span>
          </div>
          <div className="text-right">
            <span className="block text-3xs uppercase text-ink-soft font-bold">Fine Range</span>
            <span className="font-bold font-mono text-ink dark:text-slate-100">
              <span className="sm:hidden">{activeChartData[activeChartData.length - 1]?.mese ? toMeseCompatto(activeChartData[activeChartData.length - 1].mese) : 'N/D'}</span>
              <span className="hidden sm:inline">{activeChartData[activeChartData.length - 1]?.mese || 'N/D'}</span> (
              <span className="text-sky-600 dark:text-sky-400">
                {formatEuro(chartView === 'mensile'
                  ? activeChartData[activeChartData.length - 1]?.importoMensileInvestito || 0
                  : activeChartData[activeChartData.length - 1]?.valoreAttualePortafoglio || 0)}
              </span>
              )
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
