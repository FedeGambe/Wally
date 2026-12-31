// ============================================================================
// Pagina "Uscite": mostra le spese (uscite) del mese/anno selezionati,
// distinte in "primarie" (essenziali) e "secondarie" (discrezionali), con
// filtri per categoria, conto e ricerca testuale sull'elenco transazioni.
//
// Dati: i calcoli (percentuali su entrate, soglie di allerta dinamiche,
// storico ultimi 12 mesi, distribuzione per macro/micro categoria, elenco
// filtrato) sono tutti nell'hook useUsciteData (src/hooks/useUsciteData.ts).
// Questo file compone la pagina a partire dai sottocomponenti di presentazione
// (KPI, grafico storico, torte categoria, tabella) e gestisce solo un piccolo
// stato locale di UI (scroll/evidenziazione del pannello Micro Categoria).
//
// Sotto-sezioni della pagina:
//  1. UsciteKpiCards: tre card KPI (Spese Totali, Primarie, Secondarie), scelgono
//     anche cosa mostra il grafico del mese
//  1b. SpeseFuoriNormaCard: categorie del mese molto sopra il solito
//  1c. Grafico del mese (UsciteChiusuraMese se in corso, UsciteAndamentoMese se
//     passato) e UsciteCategorieCard (torta doppia, macro o micro all'interno): come sta andando il mese
//  2. UsciteTrendChart: grafico ad area con lo storico spese ultimi 12 mesi,
//     e accanto UsciteResocontoAnno (totali, primarie, secondarie dell'anno)
//  3. UsciteTransazioniTable: archivio del mese, dal più recente, con
//     ordinamento per colonna e un filtro per ogni colonna
//  Su telefono la scheda del mese è UsciteMeseTelefono (src/components/telefono/):
//  da lì 1b e 3 si aprono in un popup.
//  4. Drawer laterale con il dettaglio movimenti quando si apre un mese
// La scheda "Analisi periodo" (subviews/AnalisiUscite.tsx) mostra invece le
// uscite su un periodo intero (anno, ultimi 12 mesi, tutto, da/a).
// ============================================================================
import React, { useState } from 'react';
import { Search, ZoomIn, ZoomOut, CalendarDays, ChartColumn, ChevronRight, TriangleAlert } from 'lucide-react';
import Drawer from '../components/Drawer';
import BarraSchede from '../components/BarraSchede';
import Modal from '../components/Modal';
import FloatingAddButton from '../components/FloatingAddButton';
import UsciteKpiCards from '../components/uscite/UsciteKpiCards';
import UsciteCategorieCard from '../components/uscite/UsciteCategorieCard';
import UsciteChiusuraMese from '../components/uscite/UsciteChiusuraMese';
import UsciteAndamentoMese from '../components/uscite/UsciteAndamentoMese';
import { useIsMobile } from '../hooks/useIsMobile';
import { getMonthIndex } from '../utils/date';
import UsciteTrendChart, { scalaAsseUscite } from '../components/uscite/UsciteTrendChart';
import AggiungiUscitaForm from '../components/uscite/AggiungiUscitaForm';
import UsciteResocontoAnno from '../components/uscite/UsciteResocontoAnno';
import SpeseFuoriNormaCard from '../components/uscite/SpeseFuoriNormaCard';
import UsciteTransazioniTable from '../components/uscite/UsciteTransazioniTable';
import UsciteMeseTelefono from '../components/telefono/UsciteMeseTelefono';
import AnalisiUscite from '../subviews/AnalisiUscite';
import type { SpesaFuoriNorma } from '../utils/speseFuoriNorma';
import { useUsciteData } from '../hooks/useUsciteData';
import { FILTRI_USCITE_VUOTI, FiltriUscite } from '../utils/filtriUscite';

/** Scheda di Uscite: il mese scelto nell'header, o l'analisi su un periodo intero. */
export type UsciteScheda = 'mese' | 'analisi';

interface UsciteProps {
  selectedYear: string;
  setSelectedYear: (year: string) => void;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
}

const temaPopup = () => (document.documentElement.classList.contains('dark') ? 'glass-theme' : undefined);

/** Bottone compatto che apre un popup: su telefono sta al posto di un'intera sezione. */
function PulsantePopup({ icona: Icona, onClick, children }: { icona: typeof TriangleAlert; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-haspopup="dialog"
      className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-hairline dark:border-white/10 bg-canvas dark:bg-white/5 text-xs font-bold text-ink dark:text-slate-100 cursor-pointer">
      <Icona className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
      {children}
      <ChevronRight className="w-3.5 h-3.5 text-ink-soft shrink-0" />
    </button>
  );
}

export default function Uscite({
  selectedYear,
  setSelectedYear,
  selectedMonth,
  setSelectedMonth
}: UsciteProps) {
  const dati = useUsciteData(selectedYear, setSelectedYear, selectedMonth, setSelectedMonth);
  const {
    localSelectedMonth,
    searchTerm, setSearchTerm,
    selectedMacroCat, setSelectedMacroCat,
    selectedMicroCat, setSelectedMicroCat,
    activeChartFilter, setActiveChartFilter,
    drawerOpen, setDrawerOpen,
    drawerTitle, drawerSubtitle, drawerTransactions, drawerStats,
    SECTOR_COLORS,
    selectedRecord, prevRecord,
    totalPctOfIncome, primaryPctOfIncome, secondaryPctOfIncome,
    dynamicThresholds,
    rolling12MonthsData,
    activeMonthAllTransactions, prevMonthTransactions,
    fuoriNorma,
    handleChartClick, handleOpenMonthDetail
  } = dati;

  const isPhone = useIsMobile(768);
  const [showAddModal, setShowAddModal] = useState(false);
  const [zoomedOut, setZoomedOut] = useState(false);
  const { hasOutliers } = scalaAsseUscite(rolling12MonthsData, activeChartFilter);
  const [scheda, setScheda] = useState<UsciteScheda>('mese');
  const oggi = new Date();
  const meseInCorso = selectedRecord.anno === oggi.getFullYear() && getMonthIndex(selectedRecord.mese) === oggi.getMonth();
  const tipoGrafico = activeChartFilter === 'all' ? 'totale' : activeChartFilter === 'primarie' ? 'primarie' : 'secondarie';

  // Filtri di colonna dell'archivio: macro, categoria e testo vivono nell'hook
  // (li usano anche grafico e torte), gli altri solo qui.
  const [filtriColonne, setFiltriColonne] = useState<FiltriUscite>(FILTRI_USCITE_VUOTI);
  const filtriTabella: FiltriUscite = {
    ...filtriColonne,
    macro: selectedMacroCat === 'Tutte' ? '' : selectedMacroCat,
    categoria: selectedMicroCat === 'Tutte' ? '' : selectedMicroCat,
    testo: searchTerm,
    // La card scelta in alto (Primarie/Secondarie) filtra anche l'archivio.
    tipo: activeChartFilter === 'all' ? '' : activeChartFilter
  };

  const periodo = `${localSelectedMonth.toLowerCase()} ${selectedRecord.anno}`;
  const scegliFuoriNorma = (s: SpesaFuoriNorma) => {
    // Ritoccare la categoria già scelta toglie il filtro, come nelle torte.
    const gia = selectedMicroCat === s.categoria && selectedMacroCat === s.macroCategoria;
    setActiveChartFilter('all');
    setSelectedMacroCat(gia ? 'Tutte' : s.macroCategoria);
    setSelectedMicroCat(gia ? 'Tutte' : s.categoria);
  };

  // Telefono: "Fuori dal normale" e archivio sono due bottoni che aprono un popup.
  const [popup, setPopup] = useState<'fuoriNorma' | 'archivio' | null>(null);
  // Chiudendo l'archivio i suoi filtri si azzerano: resterebbero attivi sui grafici senza vedersi.
  const chiudiArchivio = () => {
    setPopup(null);
    setFiltriColonne(FILTRI_USCITE_VUOTI);
    setSelectedMacroCat('Tutte');
    setSelectedMicroCat('Tutte');
    setSearchTerm('');
  };
  const ricerca = (
    <div className="flex items-center gap-2.5 relative w-full md:w-80">
      <Search className="w-4 h-4 text-ink-soft absolute left-3.5" />
      <input
        type="search"
        aria-label="Cerca nelle transazioni del mese"
        placeholder="Cerca transazione, desc, cat..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full bg-canvas border border-hairline rounded-xl py-2 pl-10 pr-4 text-xs font-medium focus:outline-hidden focus:ring-1 focus:ring-orange-500"
      />
    </div>
  );
  const tabella = (
    <UsciteTransazioniTable
      transazioni={activeMonthAllTransactions}
      filtri={filtriTabella}
      onFiltriChange={(f) => {
        setFiltriColonne(f);
        setSelectedMacroCat(f.macro || 'Tutte');
        setSelectedMicroCat(f.categoria || 'Tutte');
        setSearchTerm(f.testo);
        setActiveChartFilter(f.tipo || 'all');
      }}
      soglie={dynamicThresholds}
    />
  );

  const graficoPassato = (
    <UsciteAndamentoMese
        tipo={tipoGrafico}
        transazioni={activeMonthAllTransactions}
        precedenti={prevMonthTransactions}
        mese={selectedRecord.mese}
        anno={selectedRecord.anno}
        meseprec={prevRecord ? `${prevRecord.mese} ${prevRecord.anno}` : null}
        entrate={selectedRecord.entrate}
        soglie={{ totale: dynamicThresholds.totali, primarie: dynamicThresholds.primarie, secondarie: dynamicThresholds.secondarie }}
      />
  );

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Uscite</h1>
      <FloatingAddButton label="Aggiungi Uscita" colorClass="bg-orange-700 hover:bg-orange-800" onClick={() => setShowAddModal(true)} />

      <BarraSchede
        ariaLabel="Sezioni di Uscite"
        compatta={false}
        accento="#ea580c"
        classeAttiva="bg-orange-600 text-white"
        fissa
        attiva={scheda}
        onChange={setScheda}
        schede={[
          { id: 'mese', etichetta: `${localSelectedMonth.charAt(0).toUpperCase()}${localSelectedMonth.slice(1)} ${selectedRecord.anno}`, icona: <CalendarDays className="w-[18px] h-[18px]" /> },
          { id: 'analisi', etichetta: 'Analisi periodo', icona: <ChartColumn className="w-[18px] h-[18px]" /> }
        ]}
      />

      {scheda === 'analisi' ? (
        <AnalisiUscite />
      ) : isPhone ? (
        <UsciteMeseTelefono
          u={dati}
          meseInCorso={meseInCorso}
          graficoPassato={graficoPassato}
          onTutti={() => setPopup('archivio')}
          fuoriNorma={fuoriNorma.length > 0 ? (
            <PulsantePopup icona={TriangleAlert} onClick={() => setPopup('fuoriNorma')}>Fuori dal normale ({fuoriNorma.length})</PulsantePopup>
          ) : (
            <SpeseFuoriNormaCard spese={[]} periodo={periodo} categoriaScelta="" onScegli={scegliFuoriNorma} vuoto="Niente fuori dal normale questo mese." />
          )}
        />
      ) : (
      <>
      <UsciteKpiCards
        selectedRecord={selectedRecord}
        prevRecord={prevRecord}
        activeChartFilter={activeChartFilter}
        setActiveChartFilter={setActiveChartFilter}
        totalPctOfIncome={totalPctOfIncome}
        primaryPctOfIncome={primaryPctOfIncome}
        secondaryPctOfIncome={secondaryPctOfIncome}
        dynamicThresholds={dynamicThresholds}
      />

      <SpeseFuoriNormaCard spese={fuoriNorma} periodo={periodo} categoriaScelta={selectedMicroCat} onScegli={scegliFuoriNorma} />

      {/* Come sta andando il mese: grafico guidato dalle card sopra + torta per categoria */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 min-w-0">
          {meseInCorso ? <UsciteChiusuraMese tipo={tipoGrafico} /> : graficoPassato}
        </div>
        <UsciteCategorieCard
          transazioni={activeChartFilter === 'all' ? activeMonthAllTransactions : activeMonthAllTransactions.filter(t => !!t.primaria === (activeChartFilter === 'primarie'))}
          colors={SECTOR_COLORS}
          selectedMacro={selectedMacroCat}
          onSelectMacro={setSelectedMacroCat}
          selectedMicro={selectedMicroCat}
          onSelectMicro={setSelectedMicroCat}
        />
      </div>

      {/* Andamento largo come il grafico del mese, con accanto il resoconto dell'anno */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div className="xl:col-span-2 min-w-0 bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between flex-wrap gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold text-ink font-display text-base">
                {['Andamento spese', selectedMacroCat !== 'Tutte' ? selectedMacroCat : null, selectedMicroCat !== 'Tutte' ? selectedMicroCat : null].filter(Boolean).join(' · ')}
              </h2>
              {(selectedMacroCat !== 'Tutte' || selectedMicroCat !== 'Tutte') && (
                <button
                  onClick={() => {
                    setSelectedMacroCat('Tutte');
                    setSelectedMicroCat('Tutte');
                  }}
                  className="bg-orange-500/10 hover:bg-orange-500/20 text-orange-700 dark:text-orange-300 text-3xs px-2 py-0.5 rounded-full font-bold transition flex items-center gap-1 cursor-pointer"
                  title="Azzera filtri categoria"
                >
                  <span>Ripristina Totale</span>
                  <span className="font-extrabold">×</span>
                </button>
              )}
            </div>
            <p className="text-xs text-ink-soft mt-1">
              {selectedMacroCat !== 'Tutte' || selectedMicroCat !== 'Tutte'
                ? `Dettaglio storico di ${[selectedMacroCat !== 'Tutte' ? `Macro: ${selectedMacroCat}` : null, selectedMicroCat !== 'Tutte' ? `Micro: ${selectedMicroCat}` : null].filter(Boolean).join(' · ')}.`
                : "Confronto temporale tra primarie e secondarie."
              }<span className="hidden md:inline"> Clicca sul grafico per selezionare il mese di <strong className="text-orange-600 uppercase font-bold">{localSelectedMonth}</strong>.</span>
            </p>
          </div>
          {/* Action button to open details */}
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline bg-orange-50 px-3 py-1.5 rounded-full text-xs font-bold text-orange-700 capitalize whitespace-nowrap">
              {localSelectedMonth} {selectedRecord.anno}
            </span>
            <button
              onClick={() => handleOpenMonthDetail(localSelectedMonth, selectedRecord.anno)}
              className="bg-orange-700 text-white font-bold text-xs max-md:text-2xs px-4 py-2 max-md:px-3 max-md:py-1.5 rounded-xl transition hover:bg-orange-800 cursor-pointer text-center"
            >
              Vedi Transazioni
            </button>
            {hasOutliers && (
              <button
                onClick={() => setZoomedOut(z => !z)}
                className="ml-auto inline-flex items-center gap-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-xs max-md:text-2xs px-3 py-2 max-md:py-1.5 rounded-xl transition cursor-pointer"
                title={zoomedOut ? 'Torna alla scala sulla media' : 'Mostra anche i valori molto alti'}
              >
                {zoomedOut ? <ZoomIn className="w-3.5 h-3.5" /> : <ZoomOut className="w-3.5 h-3.5" />}
                {zoomedOut ? 'Zoom in' : 'Zoom out'}
              </button>
            )}
          </div>
        </div>
        <UsciteTrendChart
          rolling12MonthsData={rolling12MonthsData}
          activeChartFilter={activeChartFilter}
          localSelectedMonth={localSelectedMonth}
          handleChartClick={handleChartClick}
          zoomedOut={zoomedOut}
        />
      </div>
      <UsciteResocontoAnno anno={selectedRecord.anno} />
      </div>

      {/* Archivio del mese: ordinamento e filtri per colonna (macro e categoria
          sono gli stessi delle torte sopra, il testo è la ricerca qui accanto) */}
      <div className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5 intense-search-bar">
          <div>
            <h2 className="font-bold text-ink font-display text-base">Archivio Transazioni Uscite</h2>
            <p className="text-xs text-ink-soft mt-1">
              Movimenti di {localSelectedMonth} {selectedRecord.anno}, dal più recente. Per un periodo più lungo usa{' '}
              <button type="button" onClick={() => setScheda('analisi')} className="tocco-libero font-bold text-orange-700 dark:text-orange-300 hover:underline cursor-pointer">Analisi</button>.
            </p>
          </div>

          {ricerca}
        </div>

        {tabella}
      </div>

      </>
      )}

      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={drawerTitle}
        subtitle={drawerSubtitle}
        transactions={drawerTransactions}
        stats={drawerStats}
      />

      {/* I popup stanno in un portal fuori dal contenitore dell'app: glass-theme va rimesso (vedi Panoramica). */}
      <Modal isOpen={isPhone && popup === 'fuoriNorma'} onClose={() => setPopup(null)} title="Fuori dal normale" fullScreenOnMobile consultazione>
        <div className={temaPopup()}>
          <p className="text-xs text-ink-soft mb-4">
            Categorie di {periodo} con una spesa molto sopra i 12 mesi prima. Toccane una per vedere i suoi movimenti.
          </p>
          <SpeseFuoriNormaCard incorporata spese={fuoriNorma} periodo={periodo} categoriaScelta=""
            onScegli={s => { setActiveChartFilter('all'); setSelectedMacroCat(s.macroCategoria); setSelectedMicroCat(s.categoria); setPopup('archivio'); }} />
        </div>
      </Modal>

      <Modal isOpen={isPhone && popup === 'archivio'} onClose={chiudiArchivio} title={`Transazioni di ${periodo}`} fullScreenOnMobile consultazione>
        <div className={temaPopup()}>
          <div className="intense-search-bar mb-4">{ricerca}</div>
          {tabella}
        </div>
      </Modal>

      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Aggiungi Uscita" fullScreenOnMobile>
        <AggiungiUscitaForm onSaved={() => setShowAddModal(false)} />
      </Modal>
    </div>
  );
}
