import React, { useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceArea } from 'recharts';
import { toMeseCompatto, getMonthIndex } from '../../utils/date';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico } from '../grafici/struttura';
import { formatEuro } from '../../utils/format';
import type { RisparmioMese } from '../../data/mockData';
import Segmentato from '../Segmentato';

// Estratto da Patrimonio.tsx: la card "Andamento Finanziario" (grafico ad area
// con zoom via drag del mouse, 3 linee attivabili Netto/Risparmio/Investito
// con stime tratteggiate per i mesi mancanti, più il riepilogo mensile a fianco).
// Contiene anche lo stato di interazione del grafico (zoom, toggle linee) dato
// che è specifico e non serve al resto della pagina.

interface CumulativeDatum {
  mese: string;
  anno: number;
  uniqueKey: string;
  risparmioCumulativo: number;
  accantonato?: number;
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
}

/** Serie del grafico: la legenda le accende e spegne. */
const SERIE = [
  { id: 'netto', nome: 'Netto', colore: '#94a3b8' },
  { id: 'risparmio', nome: 'Risparmio', colore: '#10b981' },
  { id: 'investito', nome: 'Investito', colore: '#0284c7' },
  { id: 'accantonato', nome: 'Accantonato', colore: '#f59e0b' },
] as const;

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

  // Dati effettivamente disegnati nel grafico: se non c'è uno zoom attivo
  // (zoomDomain null) si usa tutta la serie storica; altrimenti si ritaglia
  // (slice) la porzione di array compresa tra i due punti selezionati con il
  // drag del mouse, indipendentemente dall'ordine in cui sono stati scelti
  // (da qui il confronto i1 <= i2 per capire quale sia "start" e quale "end").
  const chartData = useMemo(() => {
    if (!zoomDomain) return cumulativeRisparmioData;
    const i1 = cumulativeRisparmioData.findIndex(d => d.uniqueKey === zoomDomain.left);
    const i2 = cumulativeRisparmioData.findIndex(d => d.uniqueKey === zoomDomain.right);
    if (i1 === -1 || i2 === -1) return cumulativeRisparmioData;
    const [start, end] = i1 <= i2 ? [i1, i2] : [i2, i1];
    return cumulativeRisparmioData.slice(start, end + 1);
  }, [cumulativeRisparmioData, zoomDomain]);

  // Etichette dell'asse X ogni 6 mesi (Gen e Lug). Con uno zoom stretto (12 mesi o meno) una per mese,
  // altrimenti ne resterebbero una o due.
  const ticksAsse = useMemo(() => {
    const passo = chartData.length <= 12 ? 1 : 6;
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

  // Le voci "Stima" (linee tratteggiate) compaiono in tooltip solo per il mese effettivamente mancante,
  // non nel punto di raccordo dove duplicano il valore reale già mostrato dalla linea piena.
  const renderAndamentoTooltip = ({ active, payload }: any) => {
    if (!active || !payload || payload.length === 0) return null;
    const rowData = payload[0].payload;
    const meseMancante = rowData.investito === undefined || rowData.investito === null;
    const visible = payload.filter((p: any) => {
      if (p.value === undefined || p.value === null) return false;
      const isStima = typeof p.dataKey === 'string' && p.dataKey.includes('Stima');
      return isStima ? meseMancante : true;
    });
    if (visible.length === 0) return null;
    return (
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(30,41,59,0.92), rgba(15,23,42,0.96))',
          backdropFilter: 'blur(4px)',
          border: 'none',
          borderRadius: '12px',
          color: '#fff',
          fontSize: '12px',
          padding: '8px 12px'
        }}
      >
        <div className="font-bold" style={{ marginBottom: 4 }}>{rowData.mese} {rowData.anno}</div>
        {visible.map((p: any, idx: number) => (
          <div key={idx} className="flex items-center gap-1.5" style={{ marginTop: idx > 0 ? 4 : 0 }}>
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
            <span>{p.name}: {formatEuro(Number(p.value))}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:min-h-[4.5rem] border-b border-hairline pb-4 mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-amber-500" />
          <div>
            <h2 className="font-bold text-ink font-display text-base leading-snug">Andamento del capitale</h2>
            <p className="text-xs text-ink-soft mt-0.5">
              Analisi storica e cumulativa del patrimonio netto
              {isPointerFine && <span className="hidden sm:inline"> · trascina sul grafico per zoomare</span>}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {zoomDomain && !tabella && (
            <button
              onClick={() => setZoomDomain(null)}
              className="px-3 py-1.5 rounded-xl border text-xs font-semibold bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/30 transition-all cursor-pointer"
            >
              Reset zoom
            </button>
          )}
          <Segmentato accento="amber" etichetta="Vista della card" attiva={tabella ? 'tabella' : 'grafico'} onChange={v => setTabella(v === 'tabella')}
            voci={[['grafico', 'Grafico'], ['tabella', 'Riepilogo mensile']]} />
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
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
              {[...sortedRisparmio].reverse().map(r => {
                // Le righe più vecchie del foglio usano i nomi "risparmio" e "investiti".
                const risp = r.risparmioNetto ?? r.risparmio ?? 0;
                return (
                  <tr key={`${r.mese} ${r.anno}`}>
                    <td className="py-2.5 px-3 font-semibold text-ink">{r.mese} {r.anno}</td>
                    <td className={`py-2.5 px-3 text-right font-mono font-bold ${risp >= 0 ? 'text-up' : 'text-down'}`}>{formatEuro(risp)}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-sky-600 dark:text-sky-400">{formatEuro(r.investito ?? r.investiti ?? 0)}</td>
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
            {SERIE.map(v => (
              <button key={v.id} type="button" aria-pressed={visibleLines[v.id]}
                onClick={() => setVisibleLines(prima => ({ ...prima, [v.id]: !prima[v.id] }))}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-2xs font-semibold text-ink-soft hover:bg-canvas dark:hover:bg-[rgb(255_255_255/0.05)] cursor-pointer ${visibleLines[v.id] ? '' : 'opacity-40 line-through'}`}>
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: v.colore }} />
                {v.nome}
              </button>
            ))}
          </div>
          <Grafico className="flex-1 min-h-72 pointer-events-none md:pointer-events-auto" data={chartData}
                margin={{ top: 10, right: 0, left: 0, bottom: 0 }}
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
              name="Andamento Netto"
              dataKey="andamentoNetto"
              stroke="#94a3b8"
              strokeWidth={2.5}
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
              name="Andamento Risparmio"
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

            {/* Stima mese mancante Investito: scenario ottimistico e pessimistico (tratteggiate, stesso colore della linea Quota Investimenti) */}
            <Area
              type="monotone"
              yAxisId="left"
              name="Stima Investito (ottimistica)"
              dataKey="investitoStimaOttimistica"
              stroke="#0284c7"
              strokeWidth={2}
              strokeDasharray="2 2"
              fill="url(#colorInvestitoPatrimonio)"
              fillOpacity={1}
              dot={false}
              activeDot={false}
              hide={!visibleLines.investito}
            />
            <Area
              type="monotone"
              yAxisId="left"
              name="Stima Investito (pessimistica)"
              dataKey="investitoStimaPessimistica"
              stroke="#0284c7"
              strokeWidth={2}
              strokeDasharray="2 2"
              fill="url(#colorInvestitoPatrimonio)"
              fillOpacity={1}
              dot={false}
              activeDot={false}
              hide={!visibleLines.investito}
            />

            {/* Stima mese mancante Andamento Netto: somma risparmio + stima investito, scenario ottimistico e pessimistico (tratteggiate, stesso grigio della linea Netto) */}
            <Area
              type="monotone"
              yAxisId="left"
              name="Stima Netto (ottimistica)"
              dataKey="andamentoNettoStimaOttimistica"
              stroke="#94a3b8"
              strokeWidth={2}
              strokeDasharray="2 2"
              fill="url(#colorNettoPatrimonio)"
              fillOpacity={1}
              dot={false}
              activeDot={false}
              hide={!visibleLines.netto}
            />
            <Area
              type="monotone"
              yAxisId="left"
              name="Stima Netto (pessimistica)"
              dataKey="andamentoNettoStimaPessimistica"
              stroke="#94a3b8"
              strokeWidth={2}
              strokeDasharray="2 2"
              fill="url(#colorNettoPatrimonio)"
              fillOpacity={1}
              dot={false}
              activeDot={false}
              hide={!visibleLines.netto}
            />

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
