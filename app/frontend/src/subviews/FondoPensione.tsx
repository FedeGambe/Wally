import { useMemo } from 'react';
import { useIsMobile } from '../hooks/useIsMobile';
import FondoPensioneTelefono from '../components/telefono/FondoPensioneTelefono';
import DettaglioFondoPensione from '../components/investimenti/DettaglioFondoPensione';

// Sotto-vista "Fondo Pensione" della pagina Investimenti: mostra l'andamento del
// fondo pensione complementare (TFR + contributo dipendente + contributo azienda).
// Dati usati: FONDO_PENSIONE_DATA, un array di righe mensili che può arrivare sia
// dai dati mock (chiavi es. "contrVolont") sia dal foglio Google (chiavi es.
// "contrVolontaria", "totAccumulato") — normalizedData qui sotto unifica le due forme.
// Qui si leggono e ordinano le righe; il disegno sta in DettaglioFondoPensione (computer)
// e in FondoPensioneTelefono.
interface FondoPensioneProps {
  FONDO_PENSIONE_DATA: any[];
  selectedMonthName: string;
  selectedYearStr: string;
}

// Converte una stringa mese come "Gennaio 2024", "gen-24" o "01/2024" in { month, year } numerici,
// così le righe del fondo pensione possono essere ordinate e confrontate cronologicamente
// anche se il testo del foglio Google non è sempre scritto nello stesso formato.
function parseMeseStringToMonthYear(meseStr: string): { month: number; year: number } | null {
  if (!meseStr) return null;
  const str = String(meseStr).trim().toLowerCase();

  // Trova l'anno (4 cifre o 2 cifre)
  const yearMatch = str.match(/\b(20\d{2}|\d{2})\b/);
  let year = yearMatch ? parseInt(yearMatch[1], 10) : null;
  if (year !== null && year < 100) {
    year += 2000;
  }

  // Mappa dei mesi in italiano e inglese, sia completi che abbreviati
  const months: Record<string, number> = {
    gennaio: 1, january: 1, gen: 1, jan: 1, '01': 1,
    febbraio: 2, february: 2, feb: 2, '02': 2,
    marzo: 3, march: 3, mar: 3, '03': 3,
    aprile: 4, april: 4, apr: 4, '04': 4,
    maggio: 5, may: 5, mag: 5, '05': 5,
    giugno: 6, june: 6, giu: 6, jun: 6, '06': 6,
    luglio: 7, july: 7, lug: 7, jul: 7, '07': 7,
    agosto: 8, august: 8, ago: 8, aug: 8, '08': 8,
    settembre: 9, september: 9, set: 9, sep: 9, '09': 9,
    ottobre: 10, october: 10, ott: 10, oct: 10, '10': 10,
    novembre: 11, november: 11, nov: 11, '11': 11,
    dicembre: 12, december: 12, dic: 12, dec: 12, '12': 12
  };

  let foundMonth: number | null = null;
  let maxMatchLength = 0;
  for (const [key, value] of Object.entries(months)) {
    if (str.includes(key) && key.length > maxMatchLength) {
      foundMonth = value;
      maxMatchLength = key.length;
    }
  }

  if (!foundMonth) {
    const parts = str.split(/[\s/\.\-]+/);
    for (const part of parts) {
      const num = parseInt(part, 10);
      if (!isNaN(num) && num >= 1 && num <= 12 && part.length <= 2) {
        foundMonth = num;
        break;
      }
    }
  }

  if (!foundMonth || !year) {
    return null;
  }

  return { month: foundMonth, year };
}

export default function FondoPensione({
  FONDO_PENSIONE_DATA,
  selectedMonthName,
  selectedYearStr,
}: FondoPensioneProps) {
  const isPhone = useIsMobile(768);

  // Normalize data to support both mock keys and Google Sheets keys dynamically
  // Questo blocco "appiattisce" le righe grezze in una forma unica (mese, tfr, contrBase,
  // contrVolont, contrAzienda, totMensile, totCumulativo), indipendentemente dal fatto che
  // i dati vengano dai mock locali o dal foglio Google (che usa nomi di colonna leggermente diversi).
  const normalizedData = useMemo(() => {
    let rawList = FONDO_PENSIONE_DATA || [];

    // Check if the data comes from Google Sheets. Google Sheets maps fields like 'contrVolontaria' or 'totAccumulato'.
    const isFromSheets = rawList.some((item: any) => 'contrVolontaria' in item || 'totAccumulato' in item);
    if (isFromSheets && rawList.length > 0) {
      // Skip the second row of the Google Sheet, which is at index 0 of the parsed data
      // (This is the calculations/percentage row)
      rawList = rawList.slice(1);
    }

    return rawList
      .map((item: any) => {
        const tfr = Number(item.tfr) || 0;
        const contrBase = Number(item.contrBase) || 0;
        
        let contrVolont = 0;
        if (item.contrVolontaria !== undefined && item.contrVolontaria !== null && item.contrVolontaria !== '') {
          contrVolont = Number(item.contrVolontaria);
        } else if (item.contrVolont !== undefined && item.contrVolont !== null && item.contrVolont !== '') {
          contrVolont = Number(item.contrVolont);
        }
        if (isNaN(contrVolont)) contrVolont = 0;

        const contrAzienda = Number(item.contrAzienda) || 0;

        // Preferisce il totale mensile già calcolato nel foglio (colonna totMensile);
        // se manca, non è un numero valido o è zero, lo ricalcola sommando le singole voci.
        let totMensile = 0;
        if (item.totMensile !== undefined && item.totMensile !== null && item.totMensile !== '') {
          totMensile = Number(item.totMensile);
        } else {
          totMensile = tfr + contrBase + contrVolont + contrAzienda;
        }
        if (isNaN(totMensile) || totMensile === 0) {
          totMensile = tfr + contrBase + contrVolont + contrAzienda;
        }
        let totCumulativo = 0;

        // totAccumulato è il nome della colonna sul foglio Google, totCumulativo quello usato
        // dai dati mock: si prova prima la colonna del foglio, poi quella mock, poi si resta a 0.
        if (item.totAccumulato !== undefined && item.totAccumulato !== null && item.totAccumulato !== '') {
          totCumulativo = Number(item.totAccumulato);
        } else if (item.totCumulativo !== undefined && item.totCumulativo !== null && item.totCumulativo !== '') {
          totCumulativo = Number(item.totCumulativo);
        }
        if (isNaN(totCumulativo)) {
          totCumulativo = 0;
        }
        
        return {
          mese: item.mese || '',
          tfr,
          contrBase,
          contrVolont,
          contrAzienda,
          totMensile,
          totCumulativo,
        };
      })
      .filter((r: any) => {
        // Filter out empty rows, rows where month is empty, or contains percentage signs or says 'mese'
        const cleanMese = String(r.mese || '').trim();
        if (!cleanMese || cleanMese === '' || cleanMese.includes('%') || cleanMese.toLowerCase() === 'mese') {
          return false;
        }
        // Also filter out any trailing blank rows where all values are zero
        if (r.tfr === 0 && r.contrBase === 0 && r.contrVolont === 0 && r.contrAzienda === 0 && r.totCumulativo === 0) {
          return false;
        }
        return true;
      });
  }, [FONDO_PENSIONE_DATA]);

  // Derive key indicators dynamically
  // Trova la riga da usare per i KPI in base al mese/anno selezionati globalmente nell'header:
  // se non c'è una riga esatta per quel mese (es. mese corrente non ancora versato), usa l'ultima
  // riga cronologicamente precedente disponibile; se anche quella manca, usa la primissima riga.
  const resolvedRecord = useMemo(() => {
    const parsedRows = normalizedData.map(row => {
      const parsed = parseMeseStringToMonthYear(row.mese);
      return {
        ...row,
        parsedDate: parsed ? parsed.year * 12 + parsed.month : 0
      };
    }).sort((a, b) => a.parsedDate - b.parsedDate);

    if (parsedRows.length === 0) return null;

    const targetParsed = parseMeseStringToMonthYear(`${selectedMonthName} ${selectedYearStr}`);
    if (!targetParsed) {
      return parsedRows[parsedRows.length - 1];
    }
    const selectedParsedDate = targetParsed.year * 12 + targetParsed.month;

    // Look for exact match
    const exactMatch = parsedRows.find(r => r.parsedDate === selectedParsedDate);
    if (exactMatch) return exactMatch;

    // Fallback to previous chronologically
    const earlierRows = parsedRows.filter(r => r.parsedDate < selectedParsedDate);
    if (earlierRows.length > 0) {
      return earlierRows[earlierRows.length - 1];
    }

    // Fallback to the first available record
    return parsedRows[0];
  }, [normalizedData, selectedMonthName, selectedYearStr]);

  // Dalla più vecchia. A parità di mese resta l'ordine del foglio, così l'ultima riga è davvero l'ultima.
  const righe = useMemo(() => normalizedData.map(row => {
    const parsed = parseMeseStringToMonthYear(row.mese);
    return { ...row, k: parsed ? parsed.year * 12 + parsed.month - 1 : 0 };
  }).sort((a, b) => a.k - b.k), [normalizedData]);

  const avgMonthly = useMemo(() => {
    if (normalizedData.length === 0) return 0;
    const total = normalizedData.reduce((sum, item) => sum + item.totMensile, 0);
    return total / normalizedData.length;
  }, [normalizedData]);

  // Pie chart data: breakdown of all historical contributions summed up
  // Somma su tutto lo storico (non solo l'anno/mese selezionato) le 3 fonti di versamento,
  // per mostrare nella torta quanto pesa il TFR rispetto ai contributi di azienda e dipendente.
  const pieData = useMemo(() => {
    if (normalizedData.length === 0) return [];
    let totalTfr = 0;
    let totalAzienda = 0;
    let totalDipendente = 0;

    normalizedData.forEach((row) => {
      totalTfr += row.tfr;
      totalAzienda += row.contrAzienda;
      totalDipendente += (row.contrBase + row.contrVolont);
    });

    return [
      { name: 'Quota TFR', value: totalTfr, color: '#4f46e5' },
      { name: 'Contributo Azienda', value: totalAzienda, color: '#8b5cf6' },
      { name: 'Dipendente (Base + Vol.)', value: totalDipendente, color: '#f59e0b' },
    ];
  }, [normalizedData]);

  if (normalizedData.length === 0) {
    return (
      <div className="p-8 text-center text-ink-soft">
        Nel fondo pensione non c'è ancora niente.
      </div>
    );
  }

  if (isPhone) return <FondoPensioneTelefono righe={[...righe].reverse()} mese={resolvedRecord} media={avgMonthly} quote={pieData} />;

  return <DettaglioFondoPensione righe={righe} />;
}
