// ============================================================================
// Pagina "Entrate": mostra i flussi di ENTRATA (stipendio, altri introiti...)
// per il mese/anno selezionati dall'utente (filtri gestiti in App.tsx e
// passati come props selectedYear/selectedMonth).
//
// Dati: tutta la logica di calcolo (aggregazioni per categoria/conto, delta
// rispetto al mese precedente, elenco movimenti del mese) vive nell'hook
// useEntrateData (src/hooks/useEntrateData.ts). Questo file compone solo le
// sezioni, ciascuna un componente in src/components/entrate/:
//  1. EntrateBentoCards — Entrate del mese ed Entrate annuali + media mensile
//  2. EntrateTrendChart — storico mensile delle entrate (cliccabile)
//  3. EntratePieCard — ripartizione per categoria, affiancata all'andamento
//  4. EntrateMovimentiTable — dettaglio dei singoli movimenti del mese selezionato
//  5. Drawer laterale con l'elenco delle transazioni quando si clicca un punto
// Su telefono la scheda del mese è EntrateMeseTelefono (src/components/telefono/).
// In alto la barra delle schede: il mese scelto oppure "Analisi periodo"
// (subviews/AnalisiEntrate.tsx), le entrate su un periodo intero.
// ============================================================================
import React, { useState } from 'react';
import { useIsMobile } from '../hooks/useIsMobile';
import { Grid, CalendarDays, ChartColumn } from 'lucide-react';
import BarraSchede from '../components/BarraSchede';
import AnalisiEntrate from '../subviews/AnalisiEntrate';
import Drawer from '../components/Drawer';
import Modal from '../components/Modal';
import FloatingAddButton from '../components/FloatingAddButton';
import AggiungiEntrataForm from '../components/entrate/AggiungiEntrataForm';
import EntrateBentoCards from '../components/entrate/EntrateBentoCards';
import EntrateTrendChart from '../components/entrate/EntrateTrendChart';
import EntratePieCard from '../components/entrate/EntratePieCard';
import EntrateMovimentiTable from '../components/entrate/EntrateMovimentiTable';
import EntrateMeseTelefono from '../components/telefono/EntrateMeseTelefono';
import { useEntrateData } from '../hooks/useEntrateData';

interface EntrateProps {
  selectedYear: string;
  setSelectedYear: (year: string) => void;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  /** Porta agli interessi in Patrimonio (bottone dell'Analisi periodo) */
  onApriInteressi?: () => void;
}

export default function Entrate({
  selectedYear,
  setSelectedYear,
  selectedMonth,
  setSelectedMonth,
  onApriInteressi
}: EntrateProps) {
  const isMobile = useIsMobile();
  const isPhone = useIsMobile(768);
  // Card scelta in alto: la torta e i movimenti riguardano il mese (default) o tutto l'anno.
  const [periodo, setPeriodo] = useState<'mese' | 'anno'>('mese');
  const dati = useEntrateData(selectedYear, setSelectedYear, selectedMonth, setSelectedMonth, isPhone ? 'mese' : periodo);
  const {
    localSelectedMonth,
    drawerOpen, setDrawerOpen,
    drawerTitle, drawerTransactions, drawerStats,
    COLORS,
    chartData,
    selectedRecord, prevRecord,
    totalIncomeForSelectedYear, avgMonthlyIncome,
    categoryData,
    activeMonthEntries,
    handlePointClick
  } = dati;

  const [showAddModal, setShowAddModal] = useState(false);
  const [scheda, setScheda] = useState<'mese' | 'analisi'>('mese');

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Entrate</h1>
      <FloatingAddButton label="Aggiungi Entrata" colorClass="bg-emerald-400 hover:bg-emerald-300 text-slate-950!" onClick={() => setShowAddModal(true)} />

      <BarraSchede
        ariaLabel="Sezioni di Entrate"
        compatta={false}
        accento="#34d399"
        classeAttiva="bg-emerald-400 text-slate-950"
        fissa
        attiva={scheda}
        onChange={setScheda}
        schede={[
          { id: 'mese', etichetta: `${selectedRecord?.meseDisplay ?? ''} ${selectedRecord?.anno ?? ''}`.trim(), icona: <CalendarDays className="w-[18px] h-[18px]" /> },
          { id: 'analisi', etichetta: 'Analisi periodo', icona: <ChartColumn className="w-[18px] h-[18px]" /> }
        ]}
      />

      {scheda === 'analisi' ? (
        <AnalisiEntrate onApriInteressi={onApriInteressi} />
      ) : isPhone ? (
        <EntrateMeseTelefono e={dati} onAggiungi={() => setShowAddModal(true)}
          onMese={(mese, anno) => { setSelectedMonth(mese); setSelectedYear(String(anno)); }} />
      ) : (
      <>
      <EntrateBentoCards
        selectedRecord={selectedRecord}
        prevRecord={prevRecord}
        totalIncomeForSelectedYear={totalIncomeForSelectedYear}
        avgMonthlyIncome={avgMonthlyIncome}
        periodo={periodo}
        onPeriodo={setPeriodo}
      />

      {/* Andamento e ripartizione per categoria, affiancati */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 min-w-0 [&>*]:h-full">
          <EntrateTrendChart
            chartData={chartData}
            isMobile={isMobile}
            localSelectedMonth={localSelectedMonth}
            selectedRecord={selectedRecord}
            handlePointClick={handlePointClick}
          />
        </div>
        {/* In due colonne la card si appoggia alla colonna (absolute) invece di spingerla: con molte voci la legenda scorre e le due sezioni restano alte uguali */}
        <div className="relative xl:min-h-0">
          <EntratePieCard
            className="xl:absolute xl:inset-0"
            icon={Grid}
            title="Ripartizione Categoria Ricavi"
            subtitle={`Suddivisione delle entrate ${periodo === 'anno' ? `del ${selectedRecord?.anno}` : 'del mese'} per causale o tipologia`}
            data={categoryData}
            colors={COLORS}
            emptyMessage={periodo === 'anno' ? "In quest'anno non c'è ancora nessuna entrata." : "In questo mese non c'è ancora nessuna entrata."}
          />
        </div>
      </div>

      <EntrateMovimentiTable selectedRecord={selectedRecord} activeMonthEntries={activeMonthEntries} perAnno={periodo === 'anno'} onAggiungi={() => setShowAddModal(true)} />
      </>
      )}

      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={drawerTitle}
        transactions={drawerTransactions}
        stats={drawerStats}
      />

      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Aggiungi Entrata" fullScreenOnMobile>
        <AggiungiEntrataForm onSaved={() => setShowAddModal(false)} />
      </Modal>
    </div>
  );
}
