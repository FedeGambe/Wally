import { useState, useMemo, useEffect, useCallback } from 'react';
import type { RisparmioMese, Transaction } from '../data/mockData';
import { useFinanceData } from '../context/FinanceDataContext';
import { INTESTAZIONI_RISPARMIO } from '../config/sheetsConfig';
import { getThresholdsDelMese } from '../utils/thresholds';
import { MESI_ITALIANI, getMonthIndex, isMeseAnnoFuturo } from '../utils/date';
import { variazionePatrimonio } from '../utils/variazionePatrimonio';
import { spendibileDaFormula, stipendioMediano } from '../utils/stipendioStimato';

const DEFAULT_RISPARMIO_HEADERS = INTESTAZIONI_RISPARMIO;

/** Righe del foglio Risparmio in ordine di tempo, senza i mesi futuri, con risparmio e investito in cifre. */
function mesiInOrdine(risparmio: RisparmioMese[]) {
  const chiave = (r: RisparmioMese) => r.anno * 12 + Math.max(0, MESI_ITALIANI.indexOf(r.mese));
  return risparmio
    .filter(r => !isMeseAnnoFuturo(r.mese, r.anno))
    .sort((a, b) => chiave(a) - chiave(b))
    .map(r => ({ ...r, investito: Number(r.investiti ?? r.investito ?? 0), risparmioNetto: Number(r.risparmio ?? r.risparmioNetto ?? 0) }));
}

/**
 * Di quanto cambia il patrimonio nell'ultimo mese del foglio: la stessa cifra in Home e in Patrimonio.
 * Stipendio del mese in corso non ancora arrivato: conta il mediano, come in stimaStipendio.
 */
export function useVariazionePatrimonio() {
  const { data } = useFinanceData();
  return useMemo(() => {
    const oggi = new Date();
    const mesi = mesiInOrdine(data.risparmio);
    const ultimo = mesi[mesi.length - 1];
    const eMeseInCorso = ultimo && getMonthIndex(ultimo.mese) === oggi.getMonth() && ultimo.anno === oggi.getFullYear();
    const atteso = eMeseInCorso ? stipendioMediano(data.entrate, oggi) ?? 0 : 0;
    return variazionePatrimonio(mesi, data.rendimentiInvestimenti, atteso);
  }, [data.risparmio, data.rendimentiInvestimenti, data.entrate]);
}

/**
 * Hook usato dalla pagina Panoramica (src/pages/Panoramica.tsx), la dashboard
 * riassuntiva. Prende in input l'anno/mese selezionati (stato condiviso con
 * l'header, passato come props) e legge da useFinanceData() i fogli Risparmio
 * e Patrimonio. Restituisce i KPI generali, il trend mensile per il grafico,
 * le soglie di spesa dinamiche e lo stato/i gestori del drawer di dettaglio.
 * Aggregati, trend e drawer della pagina Panoramica, separati dal JSX per
 * isolare i bug numerici dal layout.
 */
export function usePanoramicaData(
  selectedYear: string,
  setSelectedYear: (year: string) => void,
  selectedMonth: string,
  setSelectedMonth: (month: string) => void
) {
  const { data } = useFinanceData();

  // Local month state synced with parent selectedMonth
  const [localSelectedMonth, setLocalSelectedMonth] = useState(selectedMonth);

  useEffect(() => {
    setLocalSelectedMonth(selectedMonth);
  }, [selectedMonth]);

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTitle, setDrawerTitle] = useState('');
  const [drawerSubtitle, setDrawerSubtitle] = useState('');
  const [drawerTransactions, setDrawerTransactions] = useState<Transaction[]>([]);
  const [drawerStats, setDrawerStats] = useState<any>(undefined);
  // Mese mostrato nel dettaglio, per le frecce mese precedente/successivo.
  const [meseDettaglio, setMeseDettaglio] = useState<{ mese: string; anno: number } | null>(null);

  // Le soglie cambiano nel tempo: ogni mese si misura con quelle valide allora.
  const soglieDelMese = useCallback((mese: string, anno: number) => {
    const headers = data.risparmioHeaders?.length
      ? data.risparmioHeaders
      : DEFAULT_RISPARMIO_HEADERS;
    return getThresholdsDelMese(headers, data.soglie, anno, getMonthIndex(mese));
  }, [data.risparmioHeaders, data.soglie]);

  // Filter data based on selected year
  const chronologicalData = useMemo(() => {
    return mesiInOrdine(data.risparmio).map(r => {
      const entrate = Number(r.entrate || 0);
      const spesePrimarie = Number(r.spesePrimarie || 0);
      const speseSecondarie = Number(r.speseSecondarie || 0);
      const speseTotali = Number(r.speseTotali || (spesePrimarie + speseSecondarie));

      // Spendibile con la formula del foglio e le soglie di quel mese (sul
      // foglio le percentuali sono scritte a mano in ogni riga e possono restare indietro).
      const soglie = soglieDelMese(r.mese, r.anno);
      const spendibile = spendibileDaFormula(entrate, spesePrimarie, soglie.primarie, soglie.secondarie);

      return {
        ...r,
        uniqueKey: `${r.mese} ${r.anno}`,
        entrate,
        spesePrimarie,
        speseSecondarie,
        speseTotali,
        spendibile
      };
    });
  }, [data, soglieDelMese]);

  // Mesi della tabella storica: con l'ultimo anno disponibile sono gli ultimi 12
  // (a cavallo di due anni, così a gennaio non resta un mese solo); con un anno
  // passato i mesi di quell'anno; con "Tutti" l'intero storico.
  const filteredRisparmio = useMemo(() => {
    if (selectedYear === 'Tutti') return chronologicalData;
    const ultimoAnno = chronologicalData[chronologicalData.length - 1]?.anno;
    if (ultimoAnno?.toString() === selectedYear) return chronologicalData.slice(-12);
    return chronologicalData.filter((item) => item.anno.toString() === selectedYear);
  }, [chronologicalData, selectedYear]);

  // Chart data: defaults to 6 months backward, or 4 months backward and 2 forward if the global selector is changed (non-latest)
  const chartData = useMemo(() => {
    if (chronologicalData.length === 0) return [];

    // Find the index of the selected month and year in chronologicalData
    const index = chronologicalData.findIndex(
      (r) => r.mese.toLowerCase() === localSelectedMonth.toLowerCase() &&
        (selectedYear === 'Tutti' || r.anno.toString() === selectedYear)
    );

    // If not found, fallback to the latest month's index
    const targetIdx = index !== -1 ? index : chronologicalData.length - 1;

    // By default (or if the selected month is the latest month in chronologicalData), we show 6 months backward
    // Se il mese selezionato e' l'ultimo disponibile non ci sono mesi futuri da mostrare,
    // quindi la finestra si allarga all'indietro (6 mesi) invece di lasciare spazio vuoto
    // a destra del grafico; altrimenti si centra la selezione con 2 mesi in avanti.
    const isLatest = targetIdx === chronologicalData.length - 1;

    const goBackward = isLatest ? 5 : 4;
    const goForward = isLatest ? 0 : 2;

    const startIdx = Math.max(0, targetIdx - goBackward);
    const endIdx = Math.min(chronologicalData.length - 1, targetIdx + goForward);

    return chronologicalData.slice(startIdx, endIdx + 1);
  }, [chronologicalData, localSelectedMonth, selectedYear]);

  // Vista "Cumulato" del grafico Trend: stessa finestra di mesi di chartData, ma
  // il valore di ogni punto è la somma progressiva di risparmio/investito dall'inizio
  // di TUTTO lo storico disponibile (chronologicalData), non solo della finestra
  // visibile — altrimenti il cumulato ripartirebbe da zero al bordo sinistro del grafico.
  const cumulativeChartData = useMemo(() => {
    let runningRisparmio = 0;
    let runningInvestito = 0;
    const cumByKey = new Map<string, { risparmioCumulato: number; investitoCumulato: number }>();
    chronologicalData.forEach(r => {
      runningRisparmio += r.risparmioNetto || 0;
      runningInvestito += r.investito || 0;
      cumByKey.set(r.uniqueKey, { risparmioCumulato: runningRisparmio, investitoCumulato: runningInvestito });
    });
    return chartData.map(r => ({
      ...r,
      risparmioCumulato: cumByKey.get(r.uniqueKey)?.risparmioCumulato ?? 0,
      investitoCumulato: cumByKey.get(r.uniqueKey)?.investitoCumulato ?? 0
    }));
  }, [chronologicalData, chartData]);


  // Retrieve current month record and previous month record for delta calculations (year-aware)
  // Ricerca "a cascata": prova prima mese+anno esatti, poi solo il mese (in
  // qualunque anno), poi l'ultimo record disponibile, e come ultima risorsa
  // costruisce un record vuoto (tutti i valori undefined) cosi' la UI puo'
  // comunque renderizzare senza dover gestire `undefined` in ogni punto.
  const currentMonthData = useMemo(() => {
    const yearToFind = selectedYear !== 'Tutti' ? parseInt(selectedYear, 10) : undefined;

    // First try: match both month and selected year
    let found = chronologicalData.find(
      (r) => r.mese.toLowerCase() === localSelectedMonth.toLowerCase() && (yearToFind === undefined || r.anno === yearToFind)
    );

    // Fallback: match by month name only in any year
    if (!found) {
      found = chronologicalData.find(
        (r) => r.mese.toLowerCase() === localSelectedMonth.toLowerCase()
      );
    }

    return found || chronologicalData[chronologicalData.length - 1] || {
      mese: localSelectedMonth,
      anno: yearToFind || new Date().getFullYear(),
      entrate: undefined,
      speseTotali: undefined,
      spesePrimarie: undefined,
      speseSecondarie: undefined,
      investito: undefined,
      risparmioNetto: undefined,
      spendibile: undefined,
      andamentoRisparmio: undefined
    };
  }, [chronologicalData, localSelectedMonth, selectedYear]);

  // Soglie del mese mostrato in Home.
  const dynamicThresholds = useMemo(
    () => soglieDelMese(currentMonthData.mese, currentMonthData.anno),
    [soglieDelMese, currentMonthData.mese, currentMonthData.anno]
  );

  // Stipendio non ancora arrivato (di solito verso metà mese): nel mese in
  // corso spendibile e soglie si calcolano con lo stipendio mediano degli
  // ultimi 6 mesi, segnati con un asterisco nella Home. Appena lo stipendio
  // vero è registrato tornano le cifre del foglio. Il risparmio del foglio è
  // la variazione del patrimonio: anche lui sale di circa uno stipendio.
  const stimaStipendio = useMemo(() => {
    const oggi = new Date();
    const eMeseInCorso = getMonthIndex(currentMonthData.mese) === oggi.getMonth() && currentMonthData.anno === oggi.getFullYear();
    if (!eMeseInCorso) return null;
    const mediana = stipendioMediano(data.entrate, oggi);
    if (mediana === null) return null;
    const entrate = (currentMonthData.entrate || 0) + mediana;
    return {
      mediana,
      entrate,
      spendibile: spendibileDaFormula(entrate, currentMonthData.spesePrimarie || 0, dynamicThresholds.primarie, dynamicThresholds.secondarie),
      risparmioNetto: (currentMonthData.risparmioNetto || 0) + mediana
    };
  }, [currentMonthData, data.entrate, dynamicThresholds]);
  // Entrate e risparmio su cui si misurano le soglie: stimati se manca lo stipendio.
  const entrateRif = stimaStipendio ? stimaStipendio.entrate : currentMonthData.entrate;
  const risparmioRif = stimaStipendio ? stimaStipendio.risparmioNetto : currentMonthData.risparmioNetto;

  const prevMonthData = useMemo(() => {
    if (!currentMonthData || currentMonthData.mese === undefined) return undefined;
    const idx = chronologicalData.findIndex(
      (r) => r.mese === currentMonthData.mese && r.anno === currentMonthData.anno
    );
    return idx > 0 ? chronologicalData[idx - 1] : undefined;
  }, [chronologicalData, currentMonthData]);

  // Patrimonio sum calculations
  const localConti = data.patrimonio;
  const patrimonioTotale = localConti.reduce((sum, item) => sum + (item.capitaleTotale || 0), 0);
  const capitaleDisponibile = localConti.reduce((sum, item) => sum + (item.capitaleDisponibile || 0), 0);
  const capitaleInvestito = localConti.reduce((sum, item) => sum + (item.capitaleInvestito || 0), 0);
  const capitaleImpegnato = localConti.reduce((sum, item) => sum + (item.capitaleImpegnato || 0), 0);

  // Sempre sull'ultimo mese del foglio, come i saldi qui sopra: non segue il mese scelto.
  const variazione = useVariazionePatrimonio();

  // Selezione mese cliccabile dal grafico, sincronizzata col selettore globale in header.
  // Recharts v3 non passa più `activePayload` all'onClick del chart: usiamo `activeLabel`
  // (qui: uniqueKey, già univoco mese+anno) per risalire al record cliccato.
  const handleChartClick = (chartEvent: any) => {
    if (!chartEvent || !chartEvent.activeLabel) return;
    const matched = chartData.find(r => r.uniqueKey === chartEvent.activeLabel);
    if (matched) {
      setLocalSelectedMonth(matched.mese);
      setSelectedMonth(matched.mese);
      setSelectedYear(matched.anno.toString());
    }
  };

  // Click handler to show details in the drawer
  const handleOpenMonthDetail = (monthName: string, yearValue: number) => {
    const formattedMonth = monthName.toLowerCase();
    setLocalSelectedMonth(monthName);

    const matchedTx = data.uscite.filter((t: Transaction) => t.mese.toLowerCase() === formattedMonth && (selectedYear === 'Tutti' || t.data.includes(yearValue.toString())));

    const savingIdx = chronologicalData.findIndex(r => r.mese.toLowerCase() === formattedMonth && r.anno === yearValue);
    const savingRecord = savingIdx !== -1 ? chronologicalData[savingIdx] : undefined;
    const prevRecord = savingIdx > 0 ? chronologicalData[savingIdx - 1] : undefined;
    const delta = (curr?: number, prev?: number) =>
      (curr !== undefined && prev !== undefined && prev !== 0) ? ((curr - prev) / prev) * 100 : undefined;

    setMeseDettaglio({ mese: monthName, anno: yearValue });
    setDrawerTitle(`Dettaglio Finanziario · ${monthName} ${yearValue}`);
    setDrawerSubtitle(`Analisi dei flussi e delle transazioni registrate`);
    setDrawerTransactions(matchedTx);
    setDrawerStats({
      total: savingRecord ? savingRecord.speseTotali : matchedTx.reduce((sum, t) => sum + t.importo, 0),
      count: matchedTx.length,
      primaryTotal: savingRecord ? savingRecord.spesePrimarie : undefined,
      monthDetail: savingRecord ? {
        entrate: savingRecord.entrate,
        speseTotali: savingRecord.speseTotali,
        spesePrimarie: savingRecord.spesePrimarie,
        speseSecondarie: savingRecord.speseSecondarie,
        investito: savingRecord.investito,
        risparmioNetto: savingRecord.risparmioNetto,
        entrateDelta: delta(savingRecord.entrate, prevRecord?.entrate),
        speseTotaliDelta: delta(savingRecord.speseTotali, prevRecord?.speseTotali),
        spesePrimarieDelta: delta(savingRecord.spesePrimarie, prevRecord?.spesePrimarie),
        speseSecondarieDelta: delta(savingRecord.speseSecondarie, prevRecord?.speseSecondarie),
        investitoDelta: delta(savingRecord.investito, prevRecord?.investito),
        risparmioNettoDelta: delta(savingRecord.risparmioNetto, prevRecord?.risparmioNetto)
      } : undefined
    });
    setDrawerOpen(true);
  };

  // Deltas against previous month (using currentMonthData vs prevMonthData)
  const entrateDelta = (prevMonthData && prevMonthData.entrate > 0 && entrateRif !== undefined)
    ? ((entrateRif - prevMonthData.entrate) / prevMonthData.entrate) * 100
    : undefined;
  const speseDelta = (prevMonthData && prevMonthData.speseTotali > 0 && currentMonthData && currentMonthData.speseTotali !== undefined)
    ? ((currentMonthData.speseTotali - prevMonthData.speseTotali) / prevMonthData.speseTotali) * 100
    : undefined;
  const spesePrimDelta = (prevMonthData && prevMonthData.spesePrimarie > 0 && currentMonthData && currentMonthData.spesePrimarie !== undefined)
    ? ((currentMonthData.spesePrimarie - prevMonthData.spesePrimarie) / prevMonthData.spesePrimarie) * 100
    : undefined;
  const speseSecDelta = (prevMonthData && prevMonthData.speseSecondarie > 0 && currentMonthData && currentMonthData.speseSecondarie !== undefined)
    ? ((currentMonthData.speseSecondarie - prevMonthData.speseSecondarie) / prevMonthData.speseSecondarie) * 100
    : undefined;

  // Percentage on income for selectedMonth
  const primPerc = (entrateRif > 0 && currentMonthData.spesePrimarie !== undefined)
    ? (currentMonthData.spesePrimarie / entrateRif) * 100
    : undefined;
  const secPerc = (entrateRif > 0 && currentMonthData.speseSecondarie !== undefined)
    ? (currentMonthData.speseSecondarie / entrateRif) * 100
    : undefined;
  const invPerc = (entrateRif > 0 && currentMonthData.investito !== undefined)
    ? (currentMonthData.investito / entrateRif) * 100
    : undefined;
  const rispPerc = (entrateRif > 0 && risparmioRif !== undefined)
    ? (risparmioRif / entrateRif) * 100
    : undefined;

  // Quanto resta ancora da spendere questo mese: lo Spendibile (budget mensile
  // per le spese secondarie, con le soglie del mese) meno quanto già speso in
  // secondarie.
  // Mesi accanto a quello aperto nel dettaglio (fra tutti i mesi del foglio,
  // non solo l'anno scelto: da Gennaio si torna a Dicembre dell'anno prima).
  const idxDettaglio = meseDettaglio
    ? chronologicalData.findIndex(r => r.mese.toLowerCase() === meseDettaglio.mese.toLowerCase() && r.anno === meseDettaglio.anno)
    : -1;
  // Soglie del mese aperto nel pannello di dettaglio.
  const sogliePannello = meseDettaglio ? soglieDelMese(meseDettaglio.mese, meseDettaglio.anno) : dynamicThresholds;
  const dettaglioPrecedente = idxDettaglio > 0 ? chronologicalData[idxDettaglio - 1] : undefined;
  const dettaglioSuccessivo = idxDettaglio !== -1 && idxDettaglio < chronologicalData.length - 1 ? chronologicalData[idxDettaglio + 1] : undefined;

  const spendibileMese = stimaStipendio ? stimaStipendio.spendibile : currentMonthData.spendibile;
  const spendibileResiduo = (spendibileMese !== undefined && currentMonthData.speseSecondarie !== undefined)
    ? spendibileMese - currentMonthData.speseSecondarie
    : undefined;

  return {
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
    primPerc, secPerc, invPerc, rispPerc, spendibileResiduo,
    stimaStipendio
  };
}
