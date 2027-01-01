// ============================================================================
// Pagina "Patrimonio": mostra la fotografia complessiva del patrimonio
// (somma di tutti i conti) e il suo andamento storico nel tempo. Non ha
// filtri anno/mese come le altre pagine: mostra sempre tutto lo storico.
//
// Dati: i totali per conto, le somme aggregate (disponibile/investito/
// impegnato) e la serie storica cumulativa vengono dall'hook
// usePatrimonioData (src/hooks/usePatrimonioData.ts). Qui resta solo la
// composizione della pagina a partire dai sottocomponenti di presentazione.
//
// Sotto-sezioni della pagina:
//  1. Quattro card di patrimonio (Totale / Disponibile / Investito / Accantonato)
//  2. Elenco conti con soglie di allerta, espandibile per il dettaglio di ognuno
//     (PatrimonioContoCard); pulsanti Totale/Disponibile/Investito/Accantonato
//     mostrano solo i conti con quota in quel capitale e il loro importo; le 4
//     card in alto sono cliccabili e fanno lo stesso
//  3. Tre schede: Capitale (torta della suddivisione e andamento del capitale),
//     Capitale accantonato (per conto e nel tempo), Interessi liquidità
// ============================================================================
import {
  Coins,
  TrendingUp,
  PiggyBank,
  BarChart3
} from 'lucide-react';
import FinanceKpiCard from '../components/FinanceKpiCard';
import { useEffect, useRef, useState } from 'react';
import { useIbanConti } from '../hooks/useMovimentiBanca';
import PatrimonioContoCard, { NOMI_FILTRO, importoConto, type FiltroCapitale } from '../components/patrimonio/PatrimonioContoCard';
import PatrimonioCapitalSplitCard from '../components/patrimonio/PatrimonioCapitalSplitCard';
import PatrimonioEngagedCapitalCard from '../components/patrimonio/PatrimonioEngagedCapitalCard';
import PatrimonioTrendChart from '../components/patrimonio/PatrimonioTrendChart';
import PatrimonioInteressi from '../components/patrimonio/PatrimonioInteressi';
import PatrimonioAccantonatoChart from '../components/patrimonio/PatrimonioAccantonatoChart';
import AccantonatoCategorie from '../components/patrimonio/AccantonatoCategorie';
import { formatEuro, formatPercent } from '../utils/format';
import { aMese } from '../utils/date';
import Segmentato from '../components/Segmentato';
import { usePatrimonioData } from '../hooks/usePatrimonioData';
import StatoVuoto from '../components/StatoVuoto';
import PatrimonioTelefono from '../components/telefono/PatrimonioTelefono';
import { useIsMobile } from '../hooks/useIsMobile';
import { useVariazionePatrimonio } from '../hooks/usePanoramicaData';

// Colori dei pulsanti della Sintesi conti, gli stessi delle 4 card in alto
const COLORI_FILTRO = { totale: 'slate', disponibile: 'emerald', investito: 'sky', accantonato: 'amber' } as const;

export type SchedaPatrimonio = 'capitale' | 'accantonato' | 'interessi';

const SCHEDE: [SchedaPatrimonio, string][] = [
  ['capitale', 'Capitale'],
  ['accantonato', 'Capitale accantonato'],
  ['interessi', 'Interessi liquidità'],
];

/** `schedaIniziale`: apre quella scheda e ci scorre (link da Entrate); poi `onAperta` la azzera. */
export default function Patrimonio({ schedaIniziale, onAperta }: { schedaIniziale?: SchedaPatrimonio; onAperta?: () => void } = {}) {
  const [scheda, setScheda] = useState<SchedaPatrimonio>(schedaIniziale ?? 'capitale');
  const schede = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!schedaIniziale) return;
    schede.current?.scrollIntoView();
    onAperta?.();
  }, []);

  const isPhone = useIsMobile(768);
  const variazione = useVariazionePatrimonio();
  const dati = usePatrimonioData();
  const {
    selectedConto, setSelectedConto,
    visibleLines, setVisibleLines,
    localConti,
    totalWealth, totalDisponibile, totalInvestito, totalImpegnato,
    schedaAccantonato,
    sortedRisparmio,
    cumulativeRisparmioData
  } = dati;

  const isContoSelected = (conto: typeof localConti[number]) =>
    selectedConto ? (conto.id && selectedConto.id === conto.id) || selectedConto.categoria === conto.categoria : false;

  const toggleConto = (conto: typeof localConti[number]) =>
    setSelectedConto(isContoSelected(conto) ? null : conto);

  // Pulsanti della Sintesi conti: Totale mostra tutti i conti col saldo, gli
  // altri solo i conti che hanno una quota in quel capitale, con quella quota.
  const [filtro, setFiltro] = useState<FiltroCapitale>('totale');
  const ibanDi = useIbanConti();
  // Le 4 card in alto fanno lo stesso; ricliccare la card scelta torna a Totale
  const scegliFiltro = (f: FiltroCapitale) => setFiltro(prev => (prev === f ? 'totale' : f));
  const contiFiltrati = filtro === 'totale'
    ? localConti
    : localConti.filter(c => Math.abs(importoConto(c, filtro)) > 0.005);
  const totaleFiltro = contiFiltrati.reduce((sum, c) => sum + importoConto(c, filtro), 0);
  // Con Totale restano i primi 4 a sinistra come prima; filtrati, metà e metà
  const meta = filtro === 'totale' ? 4 : Math.ceil(contiFiltrati.length / 2);
  const colonne = [contiFiltrati.slice(0, meta), contiFiltrati.slice(meta)];

  if (isPhone) {
    return (
      <>
        <h1 className="sr-only">Patrimonio</h1>
        <PatrimonioTelefono p={dati} variazione={variazione} interessiAperti={schedaIniziale === 'interessi'} />
      </>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Patrimonio</h1>
      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {/* Totale libero: disponibile + investito, come nella Home; con l'accantonato sotto */}
        <FinanceKpiCard
          id="card-patrimonio"
          onClick={() => scegliFiltro('totale')}
          selected={filtro === 'totale'}
          type="totale"
          title="Totale libero"
          value={totalDisponibile + totalInvestito}
          icon={BarChart3}
          detail={
            <>
              <span className="w-2 h-2 rounded-full bg-slate-400 animate-pulse"></span>
              <span>Con l'accantonato: <strong className="text-xs sm:text-xs font-black font-mono text-ink dark:text-slate-100 tracking-tight ml-1">{formatEuro(totalDisponibile + totalInvestito + totalImpegnato)}</strong></span>
            </>
          }
        />

        {/* Wealth card 2 - Capitale Disponibile (Indigo) */}
        <FinanceKpiCard
          id="card-liquido"
          onClick={() => scegliFiltro('disponibile')}
          selected={filtro === 'disponibile'}
          type="disponibile"
          title="Capitale Disponibile"
          value={totalDisponibile}
          icon={PiggyBank}
          detail={
            <>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Liquidità immediata sui conti ({formatPercent(totalWealth > 0 ? (totalDisponibile / totalWealth) * 100 : 0)})</span>
            </>
          }
        />

        {/* Wealth card 3 - Capitale Investito (Emerald) */}
        <FinanceKpiCard
          id="card-investito"
          onClick={() => scegliFiltro('investito')}
          selected={filtro === 'investito'}
          type="investito"
          title="Capitale Investito"
          value={totalInvestito}
          icon={TrendingUp}
          detail={
            <>
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>
              <span>Strumenti finanziari attivi ({formatPercent(totalWealth > 0 ? (totalInvestito / totalWealth) * 100 : 0)})</span>
            </>
          }
        />

        {/* Wealth card 4 - Capitale Accantonato (Amber) */}
        <FinanceKpiCard
          id="card-impegnato"
          onClick={() => scegliFiltro('accantonato')}
          selected={filtro === 'accantonato'}
          type="impegnato"
          title="Capitale Accantonato"
          value={totalImpegnato}
          icon={Coins}
          detail={
            <>
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
              <span>Fondi vincolati o prenotati ({formatPercent(totalWealth > 0 ? (totalImpegnato / totalWealth) * 100 : 0)})</span>
            </>
          }
        />
      </div>

      {/* Accounts Summary Cards List - full width, 2 columns (primi 4 a sx, restanti a dx) */}
      <div className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md">
        <div className="flex flex-col max-md:flex-row max-md:items-start sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-bold text-ink font-display text-base">I tuoi conti</h2>
            <p className="text-xs text-ink-soft mt-1">
              {contiFiltrati.length} {contiFiltrati.length === 1 ? 'conto' : 'conti'} ·{' '}
              <strong className="text-sm font-bold font-display text-ink">{formatEuro(totaleFiltro)}</strong>
              {filtro === 'totale' && variazione && (
                <> · <strong className={`font-bold ${variazione.importo < 0 ? 'text-down' : 'text-up'}`}>
                  {variazione.stima && '~ '}{variazione.importo > 0 && '+'}{formatEuro(variazione.importo)}
                </strong> {aMese(variazione.mese)}{variazione.stima && ' (stima)'}</>
              )}
            </p>
          </div>
          {/* Ogni voce attiva prende il colore della sua card in alto */}
          <Segmentato accento="amber" etichetta="Capitale da mostrare" attiva={filtro} onChange={setFiltro}
            voci={(Object.keys(NOMI_FILTRO) as FiltroCapitale[]).map(f => [f, NOMI_FILTRO[f], COLORI_FILTRO[f]] as const)} />
        </div>

        {contiFiltrati.length === 0 ? (
          <StatoVuoto>Nessun conto con capitale {NOMI_FILTRO[filtro].toLowerCase()}.</StatoVuoto>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {colonne.map((lista, col) => (
              <div key={col} className="space-y-3">
                {lista.map((conto, idx) => (
                  <PatrimonioContoCard
                    key={conto.id || conto.categoria || idx}
                    conto={conto}
                    isSelected={isContoSelected(conto)}
                    onToggle={() => toggleConto(conto)}
                    filtro={filtro}
                    iban={ibanDi(conto.categoria)}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tre schede, come in Investimenti → Conti */}
      <div ref={schede} className="flex border-b border-hairline dark:border-slate-800/60 gap-6 max-md:gap-4 select-none overflow-x-auto scroll-mt-20">
        {SCHEDE.map(([id, etichetta]) => (
          <button key={id} type="button" onClick={() => setScheda(id)} aria-pressed={scheda === id}
            className={`pb-3 text-sm max-md:text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              scheda === id
                ? 'border-amber-500 text-amber-600 dark:text-amber-400 dark:border-amber-400'
                : 'border-transparent text-ink-soft hover:text-ink dark:hover:text-slate-200'
            }`}>
            {etichetta}
          </button>
        ))}
      </div>

      {scheda === 'capitale' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <PatrimonioCapitalSplitCard
            totalDisponibile={totalDisponibile}
            totalInvestito={totalInvestito}
            totalImpegnato={totalImpegnato}
            localConti={localConti}
          />
          <div className="lg:col-span-2 min-w-0">
            <PatrimonioTrendChart
              cumulativeRisparmioData={cumulativeRisparmioData}
              sortedRisparmio={sortedRisparmio}
              visibleLines={visibleLines}
              setVisibleLines={setVisibleLines}
            />
          </div>
        </div>
      )}
      {scheda === 'accantonato' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <PatrimonioEngagedCapitalCard
            engagedCapitalData={schedaAccantonato.torta}
            totalImpegnato={schedaAccantonato.totale}
          />
          <div className="lg:col-span-2 min-w-0">
            <PatrimonioAccantonatoChart dati={schedaAccantonato.dati} serie={schedaAccantonato.serie} />
          </div>
          <div className="lg:col-span-3 min-w-0">
            <AccantonatoCategorie righe={schedaAccantonato.movimenti} colori={schedaAccantonato.colori} mese={schedaAccantonato.mese} />
          </div>
        </div>
      )}
      {scheda === 'interessi' && <PatrimonioInteressi />}
    </div>
  );
}
