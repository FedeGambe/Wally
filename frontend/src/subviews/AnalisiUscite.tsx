import React, { useMemo, useState } from 'react';
import { Bar, CartesianGrid, Rectangle, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico } from '../components/grafici/struttura';
import { CreditCard, Grid, Search, Tag } from 'lucide-react';
import UsciteCategorieCard from '../components/uscite/UsciteCategorieCard';
import UsciteApprofondimentiCard from '../components/uscite/UsciteApprofondimentiCard';
import UsciteTransazioniTable from '../components/uscite/UsciteTransazioniTable';
import UsciteKpiCards from '../components/uscite/UsciteKpiCards';
import DropdownMenu from '../components/DropdownMenu';
import SelettorePeriodo from '../components/SelettorePeriodo';
import { useAnalisiUsciteData, type PuntoAndamento } from '../hooks/useAnalisiUsciteData';
import { useIsMobile } from '../hooks/useIsMobile';
import { formatAxisCompact, formatEuro, formatPercent } from '../utils/format';
import { FILTRI_USCITE_VUOTI, FiltriUscite, filtraUscite } from '../utils/filtriUscite';

/**
 * Scheda "Analisi" di Uscite: le uscite su un periodo intero invece che sul
 * singolo mese (es. tutti i rifornimenti del 2025). Periodo e filtri in alto
 * guidano KPI, andamento, torte e tabella; i filtri sono gli stessi dei filtri
 * di colonna della tabella, quindi cambiarli da una parte cambia anche l'altra.
 */
const COLORI = ['#3b82f6', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6', '#06b6d4', '#84cc16', '#f97316', '#94a3b8', '#d946ef'];
const PRIMARIE = '#c2410c';
const SECONDARIE = '#fb923c';
const CARD = 'bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md';

const unici = (valori: string[]) => Array.from(new Set(valori.filter(Boolean))).sort((a, b) => a.localeCompare(b, 'it'));

interface AnalisiUsciteProps {
  soglie?: { primarie: number; secondarie: number };
}

export default function AnalisiUscite({ soglie }: AnalisiUsciteProps) {
  const isMobile = useIsMobile();
  const [vista, setVista] = useState<'tipologia' | 'categoria'>('tipologia');
  const [escluse, setEscluse] = useState<string[]>([]);
  const d = useAnalisiUsciteData();
  const { filtri, setFiltri } = d;
  const set = (patch: Partial<FiltriUscite>) => setFiltri({ ...filtri, ...patch });

  const opzioni = useMemo(() => ({
    macro: unici(filtraUscite(d.transazioniPeriodo, filtri, ['macro', 'categoria']).map(t => t.macroCategoria || 'Altro')),
    categoria: unici(filtraUscite(d.transazioniPeriodo, filtri, ['categoria']).map(t => t.categoria || 'Altro')),
    conto: unici(filtraUscite(d.transazioniPeriodo, filtri, ['conto']).map(t => t.conto))
  }), [d.transazioniPeriodo, filtri]);

  const altriFiltri = [filtri.macro, filtri.categoria, filtri.conto, filtri.testo ? `“${filtri.testo}”` : ''].filter(Boolean).join(' · ');
  const conFiltri = JSON.stringify(filtri) !== JSON.stringify(FILTRI_USCITE_VUOTI);

  const delta = d.precedente && d.precedente.totale > 0 ? ((d.totale - d.precedente.totale) / d.precedente.totale) * 100 : null;
  const maxAsse = d.andamento.reduce((m, p) => Math.max(m, p.totale), 0);

  const perAnno = d.raggruppa === 'anno' && d.piuAnni;

  const menu = (label: string, icon: React.ComponentType<{ className?: string }>, valore: string, valori: string[], onSelect: (v: string) => void, etichette?: (v: string) => string) => (
    <DropdownMenu
      icon={icon}
      accent="orange"
      widthClass="w-56"
      label={label}
      value={valore || 'Tutte'}
      displayValue={valore ? (etichette ? etichette(valore) : valore) : 'Tutte'}
      options={['Tutte', ...valori]}
      onSelect={v => onSelect(v === 'Tutte' ? '' : v)}
      getOptionLabel={v => (v === 'Tutte' ? `${label} (Tutte)` : etichette ? etichette(v) : v)}
    />
  );

  // Serie del grafico: primarie/secondarie, oppure una per macro categoria
  // (stessi colori della torta delle macro).
  const tutteLeSerie = vista === 'tipologia'
    ? [
        { nome: 'Primarie', colore: PRIMARIE, valore: (p: PuntoAndamento) => p.primarie },
        { nome: 'Secondarie', colore: SECONDARIE, valore: (p: PuntoAndamento) => p.secondarie }
      ]
    : d.perMacro
        .map((m, i) => ({ nome: m.name, colore: COLORI[i % COLORI.length], valore: (p: PuntoAndamento) => p.macro[m.name] || 0 }))
        .filter(s => d.andamento.some(p => s.valore(p) > 0));
  // Le voci spente dalla legenda escono da barre, scala e media.
  const serie = tutteLeSerie.filter(s => !escluse.includes(s.nome));
  const media = d.numeroMesi > 0 ? d.andamento.reduce((t, p) => t + serie.reduce((s, x) => s + x.valore(p), 0), 0) / d.numeroMesi : 0;

  const renderTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload;
    return (
      <div style={{ background: '#1e293b', borderRadius: 12, color: '#fff', fontSize: 12, padding: '8px 12px' }}>
        <div className="font-bold" style={{ marginBottom: 4 }}>{label}</div>
        {payload.filter((x: any) => Number(x.value) > 0).map((x: any) => (
          <div key={x.name} className="flex items-center gap-1.5" style={{ marginTop: 2 }}>
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: x.color }} />
            <span>{x.name}: {formatEuro(Number(x.value))}</span>
          </div>
        ))}
        <div style={{ marginTop: 6, opacity: 0.8 }}>Totale {formatEuro(p.totale)} · {p.movimenti} mov.</div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Periodo e filtri in una riga sola; Primarie/Secondarie si scelgono
          dalle card sotto i quattro indicatori */}
      <div className="bg-white p-3 md:p-4 rounded-3xl border border-hairline shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <SelettorePeriodo p={d} accent="orange" />
          {menu('Macro', Grid, filtri.macro, opzioni.macro, v => set({ macro: v, categoria: '' }))}
          {menu('Categoria', Tag, filtri.categoria, opzioni.categoria, v => set({ categoria: v }))}
          {menu('Conto', CreditCard, filtri.conto, opzioni.conto, v => set({ conto: v }))}
          {conFiltri && (
            <button
              type="button"
              onClick={() => setFiltri(FILTRI_USCITE_VUOTI)}
              className="bg-orange-500/10 hover:bg-orange-500/20 text-orange-700 dark:text-orange-300 text-xs px-3 py-1 rounded-xl font-bold transition cursor-pointer"
            >
              Azzera filtri ×
            </button>
          )}
          <div className="relative w-full md:w-64 md:ml-auto">
            <Search className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Cerca nelle uscite"
              placeholder="Cerca: es. rifornimento, Esselunga…"
              value={filtri.testo}
              onChange={e => set({ testo: e.target.value })}
              className="w-full bg-canvas border border-hairline rounded-xl py-2 pl-10 pr-4 text-xs font-medium focus:outline-hidden focus:ring-1 focus:ring-orange-500"
            />
          </div>
        </div>
      </div>

      {/* KPI del periodo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
        <Kpi titolo="Totale nel periodo" valore={formatEuro(d.totale)}>
          {delta !== null ? (
            <span className={delta > 0 ? 'text-down font-bold' : 'text-up font-bold'}>
              {formatPercent(delta, { signed: true })} <span className="text-ink-soft font-medium">vs {d.numeroMesi} mesi prima</span>
            </span>
          ) : (
            <>Primarie {formatEuro(d.primarie)}</>
          )}
        </Kpi>
        <Kpi titolo="Media al mese" valore={formatEuro(d.mediaMensile)}>
          su {d.numeroMesi} {d.numeroMesi === 1 ? 'mese' : 'mesi'}{d.mesiConSpesa < d.numeroMesi ? ` (${d.mesiConSpesa} con spese)` : ''}
        </Kpi>
        <Kpi titolo="Movimenti" valore={String(d.movimenti)}>
          {d.movimenti > 0 ? <>in media {formatEuro(d.totale / d.movimenti)} l'uno</> : 'nessun movimento'}
        </Kpi>
        <Kpi titolo="Mese più alto" valore={d.mesePiuAlto ? formatEuro(d.mesePiuAlto.totale) : '—'}>
          {d.mesePiuAlto ? d.mesePiuAlto.etichetta.replace("'", '20') : 'nessuna spesa'}
        </Kpi>
      </div>

      {/* Totali / Primarie / Secondarie: come in cima al mese, più basse e senza
          soglie; scegliere una card filtra grafico, torte e tabella */}
      <UsciteKpiCards
        compatta
        sottotitolo={d.etichettaPeriodo}
        etichettaConfronto={`vs ${d.numeroMesi} ${d.numeroMesi === 1 ? 'mese' : 'mesi'} prima`}
        selectedRecord={{
          mese: '', anno: 0,
          speseTotali: d.perTipo.attuale.totale,
          spesePrimarie: d.perTipo.attuale.primarie,
          speseSecondarie: d.perTipo.attuale.secondarie
        }}
        prevRecord={d.perTipo.prima && {
          speseTotali: d.perTipo.prima.totale,
          spesePrimarie: d.perTipo.prima.primarie,
          speseSecondarie: d.perTipo.prima.secondarie
        }}
        activeChartFilter={filtri.tipo || 'all'}
        setActiveChartFilter={f => set({ tipo: f === 'all' ? '' : f })}
        totalPctOfIncome={0}
        primaryPctOfIncome={0}
        secondaryPctOfIncome={0}
      />

      {/* Andamento */}
      <div className={CARD}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-bold text-ink font-display text-base">
              Andamento {perAnno ? 'anno per anno' : 'mese per mese'}
            </h2>
            <p className="text-xs text-ink-soft mt-1">
              {vista === 'categoria' ? 'Per macro categoria' : filtri.tipo ? `Solo ${filtri.tipo}` : 'Primarie e secondarie'}{altriFiltri ? ` di ${altriFiltri}` : ''}{!perAnno && d.mediaMensile > 0 ? '; la linea tratteggiata è la media al mese' : ''}.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 self-start">
          <div role="tablist" aria-label="Dividi per" className="flex p-1 rounded-xl bg-canvas border border-hairline gap-1">
            {(['tipologia', 'categoria'] as const).map(x => (
              <button key={x} type="button" role="tab" aria-selected={vista === x} onClick={() => setVista(x)}
                className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition cursor-pointer ${vista === x ? 'bg-orange-700 text-white' : 'text-ink-soft hover:text-ink dark:hover:text-white'}`}>
                {x}
              </button>
            ))}
          </div>
          {d.piuAnni && (
            <div role="tablist" aria-label="Raggruppa per" className="flex p-1 rounded-xl bg-canvas border border-hairline gap-1">
              {(['mese', 'anno'] as const).map(r => (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={d.raggruppa === r}
                  onClick={() => d.setRaggruppa(r)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${d.raggruppa === r ? 'bg-orange-700 text-white' : 'text-ink-soft hover:text-ink dark:hover:text-white'}`}
                >
                  {r === 'mese' ? 'Mesi' : 'Anni'}
                </button>
              ))}
            </div>
          )}
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-2 mt-5">
          {tutteLeSerie.map(s => {
            const spenta = escluse.includes(s.nome);
            return (
              <button key={s.nome} type="button" aria-pressed={!spenta}
                title={spenta ? 'Rimetti nel grafico' : 'Togli dal grafico'}
                onClick={() => setEscluse(e => spenta ? e.filter(n => n !== s.nome) : [...e, s.nome])}
                className={`text-2xs font-bold text-white px-2.5 py-1 rounded-lg cursor-pointer transition ${spenta ? 'opacity-35 line-through' : 'hover:brightness-110'}`}
                style={{ backgroundColor: s.colore }}>
                {s.nome}
              </button>
            );
          })}
        </div>
        <Grafico className="h-72 mt-6" data={d.andamento} margin={{ top: 10, right: 10, left: isMobile ? 0 : 10, bottom: 0 }}>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="etichetta" minTickGap={isMobile ? 8 : 4} />
          <YAxis {...ASSE_Y}
            width={isMobile ? 44 : 64}
            tickFormatter={v => isMobile ? formatAxisCompact(v, maxAsse) : `${Number(v).toLocaleString('it-IT')}\u00A0€`}
          />
          <Tooltip content={renderTooltip} cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
          {serie.map((sr, i) => (
            // Angoli alti arrotondati solo sul segmento in cima alla pila
            <Bar key={sr.nome} dataKey={sr.valore} name={sr.nome} stackId="s" fill={sr.colore} maxBarSize={48}
              shape={(p: any) => <Rectangle {...p} radius={serie.slice(i + 1).some(x => x.valore(p.payload) > 0) ? 0 : [6, 6, 0, 0]} />} />
          ))}
          {!perAnno && media > 0 && (
            <ReferenceLine y={media} stroke="#64748b" strokeDasharray="4 4" ifOverflow="extendDomain" />
          )}
        
        </Grafico>
      </div>

      {/* Torta (un terzo) e confronti con l'anno prima (due terzi), stessa altezza */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 xl:h-[34rem]">
        <div className="min-h-0 [&>*]:h-full">
          <UsciteCategorieCard
            approfondisci
            livelloDaFuori={vista === 'categoria' ? 'micro' : 'macro'}
            transazioni={d.transazioniMacro}
            colors={COLORI}
            selectedMacro={filtri.macro || 'Tutte'}
            onSelectMacro={v => set({ macro: v === 'Tutte' ? '' : v, categoria: '' })}
            selectedMicro={filtri.categoria || 'Tutte'}
            onSelectMicro={v => set({ categoria: v === 'Tutte' ? '' : v })}
          />
        </div>
        <div className="xl:col-span-2 min-w-0 min-h-0 h-[30rem] xl:h-auto">
          <UsciteApprofondimentiCard d={d} onFiltra={set} />
        </div>
      </div>

      {/* Transazioni del periodo */}
      <div className={CARD}>
        <h2 className="font-bold text-ink font-display text-base">Transazioni del periodo</h2>
        <p className="text-xs text-ink-soft mt-1 mb-5">Dalla più recente; clicca un'intestazione per ordinare, filtra dalla riga sotto.</p>
        <UsciteTransazioniTable
          transazioni={d.transazioniPeriodo}
          filtri={filtri}
          onFiltriChange={setFiltri}
          soglie={soglie}
        />
      </div>
    </div>
  );
}

function Kpi({ titolo, valore, children }: { titolo: string; valore: string; children: React.ReactNode }) {
  return (
    <div className="bg-white p-4 md:p-5 rounded-3xl border border-hairline shadow-sm text-left min-w-0">
      <p className="text-2xs font-bold uppercase tracking-wider text-ink-soft">{titolo}</p>
      <p className="text-xl md:text-2xl font-extrabold text-ink tabular-nums mt-1.5 truncate">{valore}</p>
      <p className="text-2xs md:text-xs text-ink-soft mt-1.5">{children}</p>
    </div>
  );
}
