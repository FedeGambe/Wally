// ============================================================================
// Pagina "Panoramica": è la dashboard riassuntiva mostrata come prima
// schermata, con la fotografia del patrimonio e l'andamento mensile di
// entrate/uscite/risparmio/investimenti per il mese/anno selezionati.
//
// Dati: tutti i calcoli (totali di patrimonio, percentuali sul mese, delta
// vs mese precedente, serie storica per il grafico) vengono dall'hook
// usePanoramicaData (src/hooks/usePanoramicaData.ts). Qui c'è solo la
// composizione delle sezioni, ciascuna un componente in
// src/components/panoramica/:
//  1. PanoramicaRendicontoWidget — "Questo mese", con l'ancora spendibile in testa
//  2. PanoramicaWealthCards — 4 card di patrimonio (Disponibile/Investito/Accantonato/Totale libero)
//  3. PanoramicaMeseCorrenteStrip — KPI del mese con soglie e delta % vs mese precedente (da md)
//  4. PanoramicaTrendChart — grafico ad area Risparmio/Investito, mensile o cumulato
//  5. PanoramicaBilancioStorico — tabella storica mensile (su telefono in un popup)
//  6. Drawer laterale con il dettaglio movimenti quando si apre un mese
//
// Su telefono l'ordine non è quello del codice: lo decidono le classi order-*
// (patrimonio, movimenti da confermare, mese, uscite, spese in arrivo, risparmio,
// consumi; la conferma dei movimenti sta nelle Notifiche dell'Header); da md in su order-none rimette l'ordine del codice. Da lg la pagina è una griglia a 3
// colonne: "Questo mese" a sinistra, a destra una colonna con le card patrimonio
// in 2×2 e sotto "Dalla banca"; tutto il resto a tutta larghezza (lg:col-span-3).
// ============================================================================
import React, { useState } from 'react';
import { ChevronRight, Landmark } from 'lucide-react';
import { useIsMobile } from '../hooks/useIsMobile';
import AggiungiDatoModal, { type TipoDato } from '../components/AggiungiDatoModal';
import AggiungiDatoBubbles from '../components/AggiungiDatoBubbles';
import Drawer from '../components/Drawer';
import Modal from '../components/Modal';
import PanoramicaWealthCards from '../components/panoramica/PanoramicaWealthCards';
import PanoramicaRendicontoWidget from '../components/panoramica/PanoramicaRendicontoWidget';
import PanoramicaMeseCorrenteStrip from '../components/panoramica/PanoramicaMeseCorrenteStrip';
import PanoramicaTrendChart from '../components/panoramica/PanoramicaTrendChart';
import PanoramicaFunnelChart from '../components/panoramica/PanoramicaFunnelChart';
import PanoramicaBilancioStorico from '../components/panoramica/PanoramicaBilancioStorico';
import { usePanoramicaData } from '../hooks/usePanoramicaData';
import { useFinanceData } from '../context/FinanceDataContext';
import MovimentiBancaCard from '../components/banca/MovimentiBancaCard';
import PanoramicaUsciteCard from '../components/panoramica/PanoramicaUsciteCard';
import PanoramicaPatrimonioCard from '../components/panoramica/PanoramicaPatrimonioCard';
import PanoramicaInArrivoCard from '../components/panoramica/PanoramicaInArrivoCard';
import PanoramicaRisparmioCard from '../components/panoramica/PanoramicaRisparmioCard';
import { apriNotifiche } from '../components/Notifiche';
import { useQuantiDaConfermare } from '../hooks/useMovimentiBanca';
import { MESI_ITALIANI } from '../utils/date';
import PanoramicaConsumiCard from '../components/panoramica/PanoramicaConsumiCard';

interface PanoramicaProps {
  selectedYear: string;
  setSelectedYear: (year: string) => void;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  setActiveView?: (view: string) => void;
  theme: 'dark' | 'light';
}

export default function Panoramica({
  selectedYear,
  setSelectedYear,
  selectedMonth,
  setSelectedMonth,
  setActiveView,
  theme
}: PanoramicaProps) {
  const isMobile = useIsMobile();
  const { data: financeData } = useFinanceData();
  const {
    localSelectedMonth,
    drawerOpen, setDrawerOpen,
    drawerTitle, drawerSubtitle, drawerTransactions, drawerStats,
    filteredRisparmio,
    chartData,
    cumulativeChartData,
    dynamicThresholds, soglieDelMese, sogliePannello,
    currentMonthData, prevMonthData,
    variazione, patrimonioTotale, capitaleDisponibile, capitaleInvestito, capitaleImpegnato,
    handleChartClick, handleOpenMonthDetail,
    dettaglioPrecedente, dettaglioSuccessivo,
    entrateDelta, speseDelta, spesePrimDelta, speseSecDelta,
    primPerc, secPerc, invPerc, rispPerc, spendibileResiduo, stimaStipendio
  } = usePanoramicaData(selectedYear, setSelectedYear, selectedMonth, setSelectedMonth);

  const [showAddDataModal, setShowAddDataModal] = useState(false);
  // Tipo scelto dai pallini: il popup si apre direttamente sul form giusto.
  const [tipoDaPallini, setTipoDaPallini] = useState<TipoDato>(null);
  const isPhone = useIsMobile(768);
  const daConfermare = useQuantiDaConfermare();
  const oggi = new Date();
  const eMeseInCorso = currentMonthData.anno === oggi.getFullYear() && currentMonthData.mese?.toLowerCase() === MESI_ITALIANI[oggi.getMonth()].toLowerCase();
  // Popup "Storico mesi": su telefono la tabella storica non sta nella Home.
  const [storicoAperto, setStoricoAperto] = useState(false);

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-3">
      <h1 className="sr-only">Panoramica</h1>
      {/* Il "+" apre i pallini dei tipi; su desktop più grandi */}
      <AggiungiDatoBubbles theme={theme} grande={!isPhone} onScegli={(tipo) => { setTipoDaPallini(tipo); setShowAddDataModal(true); }} />

      {/* "Questo mese": su telefono dopo il patrimonio; da lg a sinistra, alta
          quanto la colonna di destra */}
      <div className="order-3 md:order-none">
        <PanoramicaRendicontoWidget
          currentMonthData={currentMonthData}
          sogliaRisparmio={dynamicThresholds.risparmio}
          sogliaInvestito={dynamicThresholds.investiti}
          spendibileResiduo={spendibileResiduo}
          stimaStipendio={stimaStipendio}
          onOpenDetail={() => handleOpenMonthDetail(currentMonthData.mese, currentMonthData.anno)}
        />
      </div>

      {/* Patrimonio + "Dalla banca" in una colonna: su telefono è la prima cosa
          e la banca sta nelle Notifiche. Da lg è la colonna di destra: le card
          patrimonio crescono (flex-1) fino all'altezza di "Questo mese" quando
          la banca è corta o assente. */}
      <div className="order-1 md:order-none lg:col-span-2 flex flex-col gap-6">
        {isPhone ? (
          <PanoramicaPatrimonioCard
            capitaleDisponibile={capitaleDisponibile}
            capitaleInvestito={capitaleInvestito}
            capitaleImpegnato={capitaleImpegnato}
            variazione={variazione}
            onOpen={() => setActiveView?.('patrimonio')}
          />
        ) : (
          <div className="lg:flex-1">
            <PanoramicaWealthCards
              capitaleDisponibile={capitaleDisponibile}
              capitaleInvestito={capitaleInvestito}
              capitaleImpegnato={capitaleImpegnato}
              patrimonioTotale={patrimonioTotale}
            />
          </div>
        )}

        {/* Movimenti scaricati dalle banche: compare solo con una banca collegata.
            Il wrapper vuoto non lascia spazi: in un flex con gap un div vuoto conta,
            per questo :empty lo nasconde. */}
        {!isPhone && (
          <div className="empty:hidden">
            <MovimentiBancaCard />
          </div>
        )}
      </div>

      {/* Movimenti della banca in attesa: solo se ce ne sono; apre le Notifiche dell'Header */}
      {isPhone && daConfermare > 0 && (
        <button
          type="button"
          onClick={apriNotifiche}
          className="order-2 flex items-center gap-3 w-full min-h-13 px-4 py-2.5 rounded-2xl border border-accent/40 bg-accent/10 dark:bg-accent/20 text-left text-sm font-semibold text-ink cursor-pointer active:scale-[0.99] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Landmark className="w-5 h-5 shrink-0 text-accent-strong dark:text-accent" />
          <span className="flex-1">{daConfermare === 1 ? '1 movimento da confermare' : `${daConfermare} movimenti da confermare`}</span>
          <ChevronRight className="w-4.5 h-4.5 shrink-0 text-ink-soft" />
        </button>
      )}

      {/* Uscite del mese per categoria: su computer ci sono già striscia e Flusso del Mese */}
      {setActiveView && isPhone && (
        <div className="order-4">
          <PanoramicaUsciteCard mese={currentMonthData.mese} anno={currentMonthData.anno} onOpen={() => setActiveView('uscite')} />
        </div>
      )}

      {/* Spese fisse dei prossimi 30 giorni: partono da oggi, quindi solo sul mese in corso */}
      {isPhone && eMeseInCorso && (
        <div className="order-5 empty:hidden">
          <PanoramicaInArrivoCard />
        </div>
      )}

      {/* Analisi consumi: su telefono si apre da qui o da Altro nella barra in basso */}
      {setActiveView && (
        <div className="order-7 md:hidden">
          <PanoramicaConsumiCard onOpen={() => setActiveView('consumi')} />
        </div>
      )}

      {/* Striscia del mese con le soglie: solo da md (su telefono la copre
          "Questo mese" con il suo dettaglio). Il wrapper è nascosto come la
          striscia, altrimenti su telefono conterebbe nel gap del flex. */}
      <div className="hidden md:block lg:col-span-3">
      <PanoramicaMeseCorrenteStrip
        currentMonthData={currentMonthData}
        prevMonthData={prevMonthData}
        dynamicThresholds={dynamicThresholds}
        primPerc={primPerc}
        secPerc={secPerc}
        invPerc={invPerc}
        rispPerc={rispPerc}
        entrateDelta={entrateDelta}
        speseDelta={speseDelta}
        spesePrimDelta={spesePrimDelta}
        speseSecDelta={speseSecDelta}
        stimaStipendio={stimaStipendio}
        setActiveView={setActiveView}
      />
      </div>

      {/* Trend Risparmio a tutta larghezza (la card "Disponibilità Netta" che
          gli stava accanto ripeteva le cifre della striscia) */}
      <div className="order-6 md:order-none lg:col-span-3">
        {isPhone ? (
          <PanoramicaRisparmioCard mesi={chartData} meseScelto={localSelectedMonth}
            onApriMese={handleOpenMonthDetail} onApriStorico={() => setStoricoAperto(true)} />
        ) : (
          <PanoramicaTrendChart
            chartData={chartData}
            cumulativeChartData={cumulativeChartData}
            localSelectedMonth={localSelectedMonth}
            selectedYear={selectedYear}
            isMobile={isMobile}
            handleChartClick={handleChartClick}
            handleOpenMonthDetail={handleOpenMonthDetail}
          />
        )}
      </div>

      {/* Flusso del Mese (Sankey): solo desktop, su schermo stretto è illeggibile */}
      <div className="hidden md:block lg:col-span-3">
        <PanoramicaFunnelChart
          data={financeData}
          mese={currentMonthData.mese}
          anno={currentMonthData.anno}
          theme={theme}
        />
      </div>

      {/* Su telefono lo storico si apre da "Storico mesi" nella card Risparmio */}
      <div className="hidden md:block lg:col-span-3">
        <PanoramicaBilancioStorico
          filteredRisparmio={filteredRisparmio}
          soglieDelMese={soglieDelMese}
          handleOpenMonthDetail={handleOpenMonthDetail}
        />
      </div>

      <Modal isOpen={storicoAperto} onClose={() => setStoricoAperto(false)} title="Storico mesi" fullScreenOnMobile maxWidthClass="max-w-3xl">
        {/* Il popup va in un portal fuori dal contenitore dell'app: senza
            glass-theme la tabella perde i colori del tema scuro (testo scuro su scuro) */}
        <div className={theme === 'dark' ? 'glass-theme' : undefined}>
          <PanoramicaBilancioStorico
            filteredRisparmio={filteredRisparmio}
            soglieDelMese={soglieDelMese}
            handleOpenMonthDetail={(mese, anno) => { setStoricoAperto(false); handleOpenMonthDetail(mese, anno); }}
            inPopup
          />
        </div>
      </Modal>

      {/* Drawer detailed details */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={drawerTitle}
        subtitle={drawerSubtitle}
        transactions={drawerTransactions}
        stats={drawerStats}
        dynamicThresholds={sogliePannello}
        navigazioneMese={{
          precedente: dettaglioPrecedente && {
            etichetta: `${dettaglioPrecedente.mese} ${dettaglioPrecedente.anno}`,
            onClick: () => handleOpenMonthDetail(dettaglioPrecedente.mese, dettaglioPrecedente.anno)
          },
          successivo: dettaglioSuccessivo && {
            etichetta: `${dettaglioSuccessivo.mese} ${dettaglioSuccessivo.anno}`,
            onClick: () => handleOpenMonthDetail(dettaglioSuccessivo.mese, dettaglioSuccessivo.anno)
          }
        }}
      />

      <AggiungiDatoModal isOpen={showAddDataModal} onClose={() => setShowAddDataModal(false)} tipoIniziale={tipoDaPallini} />
    </div>
  );
}
