import React, { useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceArea } from 'recharts';
import { toMeseCompatto, getMonthIndex } from '../../utils/date';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Suggerimento } from '../grafici/struttura';
import { formatEuro } from '../../utils/format';
import type { RisparmioMese } from '../../data/mockData';
import Segmentato from '../Segmentato';

// Card "Andamento del capitale": grafico ad area con periodo, zoom trascinando col mouse e serie
// da accendere e spegnere, oppure la tabella mese per mese. I mesi senza la verifica degli
// investimenti sono una stima: una fascia tra il caso peggiore e il migliore, come su telefono.

interface CumulativeDatum {
  mese: string;
  anno: number;
  uniqueKey: string;
  risparmioCumulativo: number;
  accantonato?: number;
  fondoUnicredit: number;
  fondoPensione: number;
  investito?: number | null;
  andamentoNetto?: number;
  investitoStimaOttimistica?: number | null;
  investitoStimaPessimistica?: number | null;
  andamentoNettoStimaOttimistica?: number;
  andamentoNettoStimaPessimistica?: number;
}

interface VisibleLines {
  netto: boolean;
  risparmio: boolean;
  investito: boolean;
  accantonato: boolean;
  fondoUnicredit: boolean;
  fondoPensione: boolean;
}

/** Serie del grafico: la legenda le accende e spegne. */
const SERIE = [
  { id: 'netto', nome: 'Patrimonio', colore: '#94a3b8' },
  { id: 'risparmio', nome: 'Disponibile', colore: '#10b981' },
  { id: 'investito', nome: 'Investito', colore: '#0284c7' },
  { id: 'accantonato', nome: 'Accantonato', colore: '#f59e0b' },
  { id: 'fondoUnicredit', nome: 'Fondo Unicredit', colore: '#6366f1' },
  { id: 'fondoPensione', nome: 'Fondo pensione', colore: '#a855f7' },
] as const;

/** Mesi mostrati (uno in più, per vedere da dove si parte); 0 = tutti. */
const PERIODI = [['13', '1 anno'], ['37', '3 anni'], ['0', 'Tutto']] as const;

type Coppia = [number, number];
/** Il dato con le stime come fascia [peggiore, migliore] e il loro centro. Il fondo pensione entra nel patrimonio solo se acceso. */
const conFasce = (d: CumulativeDatum, conPensione: boolean) => {
  const piu = (v?: number) => (v == null ? undefined : v + (conPensione ? d.fondoPensione : 0));
  const fascia = (a?: number | null, b?: number | null): Coppia | undefined => (a == null || b == null ? undefined : [a, b]);
  const centro = (c?: Coppia) => c && (c[0] + c[1]) / 2;
  const stimaNetto = fascia(piu(d.andamentoNettoStimaPessimistica), piu(d.andamentoNettoStimaOttimistica));
  const stimaInvestito = fascia(d.investitoStimaPessimistica, d.investitoStimaOttimistica);
  return { ...d, andamentoNetto: piu(d.andamentoNetto), stimaNetto, stimaInvestito, centroNetto: centro(stimaNetto), centroInvestito: centro(stimaInvestito) };
};
/** Patrimonio del mese: quello vero, o il centro della stima. */
const patrimonioDi = (d: ReturnType<typeof conFasce>) => d.andamentoNetto ?? d.centroNetto;
const conSegno = (v: number) => `${v > 0 ? '+' : ''}${formatEuro(v)}`;

interface PatrimonioTrendChartProps {
  cumulativeRisparmioData: CumulativeDatum[];
  sortedRisparmio: RisparmioMese[];
  visibleLines: VisibleLines;
  setVisibleLines: React.Dispatch<React.SetStateAction<VisibleLines>>;
}

export default function PatrimonioTrendChart({
  cumulativeRisparmioData,
  sortedRisparmio,
  visibleLines,
  setVisibleLines
}: PatrimonioTrendChartProps) {
  // Zoom a selezione (drag) sul grafico: solo desktop con mouse (pointer: fine).
  const isPointerFine = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches,
    []
  );
  const [zoomDomain, setZoomDomain] = useState<{ left: string; right: string } | null>(null);
  const [zoomSelection, setZoomSelection] = useState<{ left?: string; right?: string }>({});
  const [tabella, setTabella] = useState(false);
  const [periodo, setPeriodo] = useState<'13' | '37' | '0'>('0');
  const serie = useMemo(() => cumulativeRisparmioData.map(d => conFasce(d, visibleLines.fondoPensione)), [cumulativeRisparmioData, visibleLines.fondoPensione]);
  // I due fondi ci sono solo se hanno un valore.
  const serieMostrate = SERIE.filter(v => (v.id !== 'fondoUnicredit' && v.id !== 'fondoPensione') || serie.some(d => d[v.id]));

  // Mesi mostrati: il tratto scelto col mouse, altrimenti il periodo.
  const chartData = useMemo(() => {
    const i1 = zoomDomain ? serie.findIndex(d => d.uniqueKey === zoomDomain.left) : -1;
    const i2 = zoomDomain ? serie.findIndex(d => d.uniqueKey === zoomDomain.right) : -1;
    if (i1 === -1 || i2 === -1) return serie.slice(-Number(periodo));
    return serie.slice(Math.min(i1, i2), Math.max(i1, i2) + 1);
  }, [serie, zoomDomain, periodo]);

  // Il cambio nel periodo si misura fino all'ultimo mese vero, senza le stime.
  const veri = chartData.filter(d => d.andamentoNetto != null);
  const primo = veri[0], ultimo = veri.at(-1);
  const cambio = veri.length > 1 ? ultimo!.andamentoNetto! - primo.andamentoNetto! : null;

  // Etichette dell'asse X ogni 6 mesi (Gen e Lug). Con uno tratto stretto (un anno o meno) una per mese,
  // altrimenti ne resterebbero una o due.
  const ticksAsse = useMemo(() => {
    const passo = chartData.length <= 13 ? 1 : 6;
    return chartData
      .filter(d => getMonthIndex(`${d.mese} ${d.anno}`) % passo === 0)
      .map(d => d.uniqueKey);
  }, [chartData]);

  // Sequenza drag-to-zoom: mouseDown segna il punto di partenza, mouseMove
  // aggiorna il punto di arrivo mentre si trascina (mostrando l'area
  // evidenziata via <ReferenceArea>), mouseUp conferma la selezione impostando
  // zoomDomain (che rifà girare la useMemo sopra) e pulisce lo stato temporaneo.
  // Attivo solo con mouse preciso (isPointerFine) per non rompere lo scroll su touch.
  const handleChartMouseDown = (e: any) => {
    if (!isPointerFine || !e?.activeLabel) return;
    setZoomSelection({ left: e.activeLabel });
  };
  const handleChartMouseMove = (e: any) => {
    if (!isPointerFine || !zoomSelection.left || !e?.activeLabel) return;
    setZoomSelection(prev => ({ ...prev, right: e.activeLabel }));
  };
  const handleChartMouseUp = () => {
    if (!isPointerFine) return;
    const { left, right } = zoomSelection;
    if (left && right && left !== right) {
      setZoomDomain({ left, right });
    }
    setZoomSelection({});
  };

  const renderAndamentoTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload as typeof serie[number];
    const prima = serie[serie.findIndex(x => x.uniqueKey === d.uniqueKey) - 1];
    const fascia = (c: Coppia) => `~ ${formatEuro(c[0])} – ${formatEuro(c[1])}`;
    const valori: Record<typeof SERIE[number]['id'], string | undefined> = {
      netto: d.andamentoNetto != null ? formatEuro(d.andamentoNetto) : d.stimaNetto && fascia(d.stimaNetto),
      risparmio: formatEuro(d.risparmioCumulativo),
      investito: d.investito != null ? formatEuro(d.investito) : d.stimaInvestito && fascia(d.stimaInvestito),
      accantonato: d.accantonato != null ? formatEuro(d.accantonato) : undefined,
      fondoUnicredit: formatEuro(d.fondoUnicredit),
      fondoPensione: formatEuro(d.fondoPensione),
    };
    const righe: { nome: string; valore: string; colore: string }[] = serieMostrate.filter(v => visibleLines[v.id] && valori[v.id]).map(v => ({ nome: v.nome, valore: valori[v.id]!, colore: v.colore }));
    if (visibleLines.netto && d.andamentoNetto != null && prima?.andamentoNetto != null)
      righe.push({ nome: 'Sul mese prima', valore: conSegno(d.andamentoNetto - prima.andamentoNetto), colore: '#fff' });
    return righe.length ? <Suggerimento titolo={`${d.mese} ${d.anno}${d.andamentoNetto == null ? ' (stima)' : ''}`} righe={righe} /> : null;
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:min-h-[4.5rem] border-b border-hairline pb-4 mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-amber-500" />
          <div>
            <h2 className="font-bold text-ink font-display text-base leading-snug">Andamento del capitale</h2>
            <p className="text-xs text-ink-soft mt-0.5">
              {cambio !== null
                ? <>Da {toMeseCompatto(primo.uniqueKey)} a {toMeseCompatto(ultimo!.uniqueKey)}: <strong className={`font-bold ${cambio < 0 ? 'text-down' : 'text-up'}`}>{conSegno(cambio)}</strong></>
                : 'Il patrimonio a fine mese'}
              {isPointerFine && !tabella && <span className="hidden sm:inline"> · trascina sul grafico per zoomare</span>}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {zoomDomain && !tabella && (
            <button
              onClick={() => setZoomDomain(null)}
              className="px-3 py-1.5 rounded-xl border text-xs font-semibold bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/30 transition-all cursor-pointer"
            >
              Togli zoom
            </button>
          )}
          <Segmentato menu accento="amber" etichetta="Periodo" attiva={periodo} onChange={v => { setPeriodo(v); setZoomDomain(null); }} voci={PERIODI} />
          <Segmentato menu accento="amber" etichetta="Vista della card" attiva={tabella ? 'tabella' : 'grafico'} onChange={v => setTabella(v === 'tabella')}
            voci={[['grafico', 'Grafico'], ['tabella', 'Tabella']]} />
        </div>
      </div>

      {tabella ? (
        <div className="flex-1 min-h-80 relative">
        <div className="absolute inset-0 overflow-y-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 bg-white dark:bg-slate-900">
              <tr className="border-b border-hairline text-2xs font-bold text-ink-soft uppercase tracking-wider">
                <th scope="col" className="py-2.5 px-3">Mese</th>
                <th scope="col" className="py-2.5 px-3 text-right">Risparmio</th>
                <th scope="col" className="py-2.5 px-3 text-right">Investito</th>
                <th scope="col" className="py-2.5 px-3 text-right">Patrimonio</th>
                <th scope="col" className="py-2.5 px-3 text-right">Sul mese prima</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
              {[...chartData].reverse().map(d => {
                const k = serie.indexOf(d), r = sortedRisparmio[k], prima = serie[k - 1];
                const valore = patrimonioDi(d), stima = d.andamentoNetto == null;
                const delta = !stima && prima?.andamentoNetto != null ? d.andamentoNetto! - prima.andamentoNetto : null;
                // Le righe più vecchie del foglio usano i nomi "risparmio" e "investiti".
                const risp = r.risparmioNetto ?? r.risparmio ?? 0;
                return (
                  <tr key={`${r.mese} ${r.anno}`}>
                    <td className="py-2.5 px-3 font-semibold text-ink">{r.mese} {r.anno}</td>
                    <td className={`py-2.5 px-3 text-right font-mono font-bold ${risp >= 0 ? 'text-up' : 'text-down'}`}>{formatEuro(risp)}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-sky-600 dark:text-sky-400">{formatEuro(r.investito ?? r.investiti ?? 0)}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-ink">{valore == null ? '—' : `${stima ? '~ ' : ''}${formatEuro(valore)}`}</td>
                    <td className={`py-2.5 px-3 text-right font-mono ${delta === null ? '' : delta < 0 ? 'text-down' : 'text-up'}`}>{delta === null ? '—' : conSegno(delta)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </div>
      ) : (
        <div className="min-w-0 flex-1 flex flex-col">
          <div role="group" aria-label="Serie da mostrare" className="flex flex-wrap items-center justify-center gap-1 mb-3">
            {serieMostrate.map(v => (
              <button key={v.id} type="button" aria-pressed={visibleLines[v.id]}
                onClick={() => setVisibleLines(prima => ({ ...prima, [v.id]: !prima[v.id] }))}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-2xs font-semibold text-ink-soft hover:bg-canvas dark:hover:bg-[rgb(255_255_255/0.05)] cursor-pointer ${visibleLines[v.id] ? '' : 'opacity-40 line-through'}`}>
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: v.colore }} />
                {v.nome}
              </button>
            ))}
          </div>
          <Grafico className="flex-1 min-h-72 pointer-events-none md:pointer-events-auto" data={chartData}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                onMouseDown={handleChartMouseDown}
                onMouseMove={handleChartMouseMove}
                onMouseUp={handleChartMouseUp}
                style={isPointerFine ? { cursor: 'crosshair' } : undefined}>
            <defs>
              <linearGradient id="colorNettoPatrimonio" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#94a3b8" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorRisparmioPatrimonio" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorInvestitoPatrimonio" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0284c7" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorAccantonatoPatrimonio" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
            </defs>

            <Tooltip wrapperStyle={{ zIndex: 50 }} content={renderAndamentoTooltip} />

            <CartesianGrid {...GRIGLIA} />
            <XAxis {...ASSE_X}
              dataKey="uniqueKey"
              ticks={ticksAsse}
              interval={0}
              tick={{ fontSize: 10, fill: "var(--grafico-testo)" }}
              tickFormatter={(value) => {
                const item = chartData.find(d => d.uniqueKey === value);
                return item ? toMeseCompatto(`${item.mese} ${item.anno}`) : "";
              }}
            />
            <YAxis {...ASSE_Y}
              yAxisId="left"
              width={52}
              tickFormatter={(value) =>
                value >= 1000 ? `${(value / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 })}k\u00A0€` : `${value}\u00A0€`
              }
            />

            {/* Line 1: Andamento Netto (scala sinistra, grigia) */}
            <Area
              type="monotone"
              yAxisId="left"
              name="Patrimonio"
              dataKey="andamentoNetto"
              stroke="#94a3b8"
              strokeWidth={1.25}
              fillOpacity={1}
              fill="url(#colorNettoPatrimonio)"
              dot={false}
              activeDot={false}
              hide={!visibleLines.netto}
            />

            {/* Line 2: Andamento Risparmio (scala sinistra, verde) */}
            <Area
              type="monotone"
              yAxisId="left"
              name="Disponibile"
              dataKey="risparmioCumulativo"
              stroke="#10b981"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorRisparmioPatrimonio)"
              dot={false}
              activeDot={false}
              hide={!visibleLines.risparmio}
            />

            {/* Line 3: Quota Investimenti (stessa scala in euro delle altre: con due assi la linea
                dell'investito passava sopra il netto pur valendo meno) */}
            <Area
              type="monotone"
              yAxisId="left"
              name="Quota Investimenti"
              dataKey="investito"
              stroke="#0284c7"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorInvestitoPatrimonio)"
              dot={false}
              activeDot={false}
              hide={!visibleLines.investito}
            />

            {/* Line 4: Accantonato (soldi sui conti impegnati, stessa scala in euro) */}
            <Area
              type="monotone"
              yAxisId="left"
              name="Accantonato"
              dataKey="accantonato"
              stroke="#f59e0b"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorAccantonatoPatrimonio)"
              dot={false}
              activeDot={false}
              hide={!visibleLines.accantonato}
            />

            {/* I due fondi: solo la linea */}
            {serieMostrate.filter(v => v.id === 'fondoUnicredit' || v.id === 'fondoPensione').map(v => (
              <Line key={v.id} type="monotone" yAxisId="left" name={v.nome} dataKey={v.id} stroke={v.colore} strokeWidth={2.5} dot={false} activeDot={false} hide={!visibleLines[v.id]} />
            ))}

            {/* Mesi senza verifica: fascia tra i due casi e il centro tratteggiato, del colore della serie */}
            {([['stimaNetto', 'centroNetto', '#94a3b8', 'netto'], ['stimaInvestito', 'centroInvestito', '#0284c7', 'investito']] as const).flatMap(([fascia, centro, colore, id]) => [
              <Area key={fascia} type="monotone" yAxisId="left" dataKey={fascia} stroke="none" fill={colore} fillOpacity={0.2} dot={false} activeDot={false} hide={!visibleLines[id]} />,
              <Line key={centro} type="monotone" yAxisId="left" dataKey={centro} stroke={colore} strokeWidth={id === 'netto' ? 1.25 : 2.5} strokeDasharray="6 4" dot={false} activeDot={false} hide={!visibleLines[id]} />,
            ])}

            {zoomSelection.left && zoomSelection.right && (
              <ReferenceArea
                yAxisId="left"
                x1={zoomSelection.left}
                x2={zoomSelection.right}
                strokeOpacity={0.3}
                fill="#f59e0b"
                fillOpacity={0.15}
              />
            )}
          
          </Grafico>
        </div>
      )}
    </div>
  );
}
