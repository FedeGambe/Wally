import { useMemo } from 'react';
import { ChevronUp, TrendingUp } from 'lucide-react';
import { rendColor, rendColorTesto } from '../utils/format';
import RigheTelefono from '../components/RigheTelefono';
import EuroAmount from '../components/EuroAmount';
import InvestimentiResoconto from '../components/investimenti/InvestimentiResoconto';
import Ultimi12Mesi from '../components/investimenti/Ultimi12Mesi';
import StatoVuoto from '../components/StatoVuoto';

// Sotto-vista "Conti" della pagina Investimenti: mostra il dettaglio dei due
// conti broker (Scalable Capital e Trade Republic), selezionabili con i tab in alto.
// Dati usati: sortedFilteredRecords (righe mensili del broker attivo, già filtrate
// per anno) e accountKPIs (valori di fallback quando non ci sono dati reali dal foglio).
// Contenuti principali:
//  - 4 KPI in alto: Saldo, Investito, Plusvalenza (ultimo mese disponibile) e dividendi dell'anno
//  - scheda Resoconto (default): Scalable e Trade Republic a confronto
//  - ultimi 12 mesi a confronto con i 12 prima (Ultimi12Mesi)
//  - tabella "Storico mensile" del broker attivo (gli interessi sulla liquidità sono in Patrimonio)
interface ContiProps {
  activeConto: 'resoconto' | 'scalable' | 'trade';
  setActiveConto: (conto: 'resoconto' | 'scalable' | 'trade') => void;
  /** Tutte le righe mensili dei due broker, non filtrate per anno (Resoconto) */
  scalableMensile: any[];
  tradeMensile: any[];
  accountKPIs: any;
  localScalableInstruments: any[];
  localTradeRepublicInstruments: any[];
  sortedFilteredRecords: any[];
  globalSelectedYear: string;
  formatEuro: (val: any) => string;
  formatPercent: (val: any) => string;
}

export default function Conti({
  activeConto,
  setActiveConto,
  accountKPIs,
  sortedFilteredRecords,
  scalableMensile,
  tradeMensile,
  globalSelectedYear,
  formatEuro,
  formatPercent,
}: ContiProps) {
  // 1. Find the latest record in the chronological filtered records
  const latestRecord = useMemo(() => {
    return sortedFilteredRecords.length > 0 ? sortedFilteredRecords[sortedFilteredRecords.length - 1] : null;
  }, [sortedFilteredRecords]);

  // 2. Compute dynamic metrics for top 3 KPIs (Saldo, Investito, Plusvalenza)
  const topKPIs = useMemo(() => {
    let targetRecord = latestRecord;
    let isFallbackMonth = false;

    // Se il mese più recente ha saldo zero (es. dato non ancora aggiornato sul foglio),
    // torniamo indietro nel tempo finché non troviamo un mese con saldo reale, così i KPI
    // non mostrano "0 €" solo perché manca l'ultima riga.
    if (latestRecord && Number(latestRecord.saldoConto || 0) === 0 && sortedFilteredRecords.length > 1) {
      // Find the first record going backwards that has a non-zero saldoConto
      for (let i = sortedFilteredRecords.length - 2; i >= 0; i--) {
        const r = sortedFilteredRecords[i];
        if (Number(r.saldoConto || 0) !== 0) {
          targetRecord = r;
          isFallbackMonth = true;
          break;
        }
      }
    }

    if (targetRecord) {
      const saldo = Number(targetRecord.saldoConto || 0);
      const investito = Number(targetRecord.totaleInvestito || 0);
      const plusvalenza = Number(targetRecord.rendimentoCumulativoEuro || 0);

      if (saldo !== 0 || investito !== 0 || plusvalenza !== 0) {
        return {
          saldo,
          investito,
          plusvalenza,
          isReal: true,
          mese: targetRecord.mese,
          isFallbackMonth
        };
      }
    }

    // Se non c'è nessun dato utile (né reale né fallback) nel foglio, mostriamo
    // i valori statici precalcolati in accountKPIs (dati mock/demo) invece che zero.
    // Fallback to the static mock-based KPIs
    return {
      saldo: accountKPIs[activeConto]?.saldo || 0,
      investito: accountKPIs[activeConto]?.investito || 0,
      plusvalenza: accountKPIs[activeConto]?.plusvalenza || 0,
      isReal: false,
      mese: null,
      isFallbackMonth: false
    };
  }, [latestRecord, sortedFilteredRecords, accountKPIs, activeConto]);

  // 3. Dividendi dell'anno. Il foglio ha più colonne (iBonds, Amundi, generico
  // "dividendi") perché ne ha aggiunta una per ogni fonte.
  const somma = (campo: string) => sortedFilteredRecords.reduce((s, r) => s + Number(r[campo] || 0), 0);
  const ibonds = somma('dividendiIbonds');
  const amundi = somma('dividendiAmundi');
  const totaleDividendi = ibonds + amundi + somma('dividendi');

  return (
    <div className="space-y-6 text-left animate-fadeIn">
      {/* Schede: Resoconto (i due broker a confronto), Scalable, Trade Republic */}
      <div className="flex border-b border-hairline dark:border-slate-800/60 gap-6 mb-6 select-none outline-hidden overflow-x-auto">
        {([
          ['resoconto', 'Resoconto'],
          ['scalable', 'Scalable Capital'],
          ['trade', 'Trade Republic'],
        ] as const).map(([id, etichetta]) => (
          <button
            key={id}
            onClick={() => setActiveConto(id)}
            className={`pb-3 text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeConto === id
                ? 'border-sky-600 text-sky-600 dark:text-sky-400 dark:border-sky-400'
                : 'border-transparent text-ink-soft hover:text-ink dark:hover:text-slate-200'
            }`}
          >
            {etichetta}
          </button>
        ))}
      </div>

      {activeConto === 'resoconto' ? (
        <InvestimentiResoconto scalableMensile={scalableMensile} tradeMensile={tradeMensile} />
      ) : (<>
      {/* Accounts KPIs panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0c1425]/45 p-5 rounded-3xl border border-hairline dark:border-slate-800/80 shadow-sm flex flex-col justify-between h-32 transition-all duration-300 hover:shadow-md">
          <span className="text-3xs text-ink-soft dark:text-slate-500 font-bold uppercase tracking-wider block">Saldo Attuale Portafoglio</span>
          <span className="text-2xl font-black font-display text-ink dark:text-slate-100 block mt-1">
            <EuroAmount value={topKPIs.saldo} />
          </span>
          <p className="text-3xs text-ink-soft dark:text-slate-500 mt-1">
            {topKPIs.isReal 
              ? `${topKPIs.isFallbackMonth ? 'Dato precedente rilevato' : 'Valutazione reale rilevata'} nel mese di ${topKPIs.mese}` 
              : 'Valutazione corrente di tutti gli strumenti'}
          </p>
        </div>
        
        <div className="bg-white dark:bg-[#0c1425]/45 p-5 rounded-3xl border border-hairline dark:border-slate-800/80 shadow-sm flex flex-col justify-between h-32 transition-all duration-300 hover:shadow-md">
          <span className="text-3xs text-ink-soft dark:text-slate-500 font-bold uppercase tracking-wider block">Totale Capitale Investito</span>
          <span className="text-2xl font-black font-display text-ink dark:text-slate-100 block mt-1">
            <EuroAmount value={topKPIs.investito} />
          </span>
          <p className="text-3xs text-ink-soft dark:text-slate-500 mt-1">
            {topKPIs.isReal ? `Capitale totale investito al mese di ${topKPIs.mese}` : 'Versato cumulativo netto'}
          </p>
        </div>

        <div className={`p-5 rounded-3xl border flex flex-col justify-between h-32 transition-all duration-300 hover:shadow-md ${
          topKPIs.plusvalenza >= 0
            ? 'bg-emerald-50/10 dark:bg-emerald-950/10 border-emerald-500/30 dark:border-emerald-500/25 shadow-sm dark:shadow-[0_0_15px_rgba(16,185,129,0.12)] dark:hover:shadow-[0_0_20px_rgba(16,185,129,0.18)]'
            : 'bg-white dark:bg-[#0c1425]/45 border-hairline dark:border-slate-800/80 shadow-sm'
        }`}>
          <span className="text-3xs text-ink-soft dark:text-slate-500 font-bold uppercase tracking-wider block">Plusvalenza Attiva</span>
          <span className={`text-2xl font-black font-display block mt-1 flex items-center gap-1 ${
            topKPIs.plusvalenza >= 0 ? 'text-up' : 'text-down'
          }`}>
            {topKPIs.plusvalenza >= 0 ? (
              <ChevronUp className="w-5 h-5 shrink-0" />
            ) : (
              <span className="text-lg shrink-0">-</span>
            )}
            <EuroAmount value={Math.abs(topKPIs.plusvalenza)} />
          </span>
          <p className="text-3xs text-ink-soft dark:text-slate-500 mt-1 truncate">
            {topKPIs.isReal
              ? `Rendimento cumulativo registrato al mese di ${topKPIs.mese}`
              : accountKPIs[activeConto]?.topContributor
                ? `Contributore principale: ${accountKPIs[activeConto].topContributor}`
                : 'Contributore principale non disponibile'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#0c1425]/45 p-5 rounded-3xl border border-hairline dark:border-slate-800/80 shadow-sm flex flex-col justify-between h-32 transition-all duration-300 hover:shadow-md">
          <span className="text-3xs text-ink-soft dark:text-slate-500 font-bold uppercase tracking-wider block">{activeConto === 'trade' ? 'Bond e dividendi' : 'Dividendi'}</span>
          <span className="text-2xl font-black font-display text-up block mt-1">
            <EuroAmount value={totaleDividendi} />
          </span>
          <p className="text-3xs text-ink-soft dark:text-slate-500 mt-1 truncate">
            {activeConto === 'trade'
              ? `${globalSelectedYear}: iBonds ${formatEuro(ibonds)} · Amundi ${formatEuro(amundi)}`
              : `Incassati nel ${globalSelectedYear}`}
          </p>
        </div>
      </div>

      <Ultimi12Mesi mensile={activeConto === 'trade' ? tradeMensile : scalableMensile} />

      {/* Historical Monthly Spreadsheet Structure */}
      <div className="bg-white dark:bg-[#0c1425]/45 p-6 rounded-3xl border border-hairline dark:border-slate-800/80 shadow-sm transition-all duration-300 hover:shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-bold text-ink dark:text-slate-100 font-display text-base flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-sky-500 dark:text-sky-400" />
              Storico mensile · {activeConto === 'scalable' ? 'Scalable Capital' : 'Trade Republic'}
            </h2>
            <p className="text-xs text-ink-soft dark:text-slate-500 font-medium mt-0.5">
              Mese per mese, anno {globalSelectedYear}
            </p>
          </div>
          <div className="px-3 py-1 bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 rounded-full text-xs font-bold font-mono self-start sm:self-center">
            Anno: {globalSelectedYear}
          </div>
        </div>

        {sortedFilteredRecords.length === 0 ? (
          <div className="text-center py-8 bg-canvas/50 dark:bg-slate-900/10 rounded-2xl border border-dashed border-hairline dark:border-slate-800">
            <StatoVuoto className="">Nel {globalSelectedYear} non c'è ancora nessun mese.</StatoVuoto>
          </div>
        ) : (
          <>
          {/* Telefono: un mese per riga con le cifre principali; le altre colonne restano da computer */}
          <RigheTelefono
            righe={sortedFilteredRecords.map((r, idx) => {
              const rendMese = Number(r.rendimentoMensileEuro || 0);
              const rendCum = Number(r.rendimentoCumulativoEuro || 0);
              const divSum = Number(r.dividendiIbonds || 0) + Number(r.dividendiAmundi || 0) + Number(r.dividendi || 0);
              return {
                chiave: idx,
                titolo: r.mese,
                destra: formatEuro(r.saldoConto || 0),
                cifre: [
                  { etichetta: 'Rend. mese', valore: `${rendMese >= 0 ? '+' : ''}${formatEuro(rendMese)}`, colore: rendColorTesto(Number(r.rendimentoMensilePerc || 0)) },
                  { etichetta: 'Rend. mese %', valore: formatPercent(r.rendimentoMensilePerc || 0), colore: rendColorTesto(Number(r.rendimentoMensilePerc || 0)) },
                  { etichetta: 'Investito mese', valore: formatEuro(r.importoMensileInvestitoe || r.importoMensileInvestito || 0) },
                  { etichetta: 'Rend. cumulato', valore: `${rendCum >= 0 ? '+' : ''}${formatEuro(rendCum)}`, colore: rendColorTesto(Number(r.rendimentoCumulativoPerc || 0)) },
                  { etichetta: 'Tot. investito', valore: formatEuro(r.totaleInvestito || 0) },
                  { etichetta: 'Commissioni', valore: formatEuro(r.commissioniMensili || 0) },
                  ...(divSum > 0 ? [{ etichetta: 'Dividendi', valore: formatEuro(divSum) }] : [])
                ]
              };
            })}
          />

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap border-collapse">
              <thead>
                <tr className="border-b border-hairline dark:border-slate-800/60 text-2xs font-bold text-ink-soft dark:text-slate-500 uppercase tracking-wider">
                  <th scope="col" className="py-3 px-4">Mese</th>
                  <th scope="col" className="py-3 px-4 text-right">Rend. Mensile €</th>
                  <th scope="col" className="py-3 px-4 text-right">Rend. Mensile %</th>
                  <th scope="col" className="py-3 px-4 text-right">Importo Inv. Mese</th>
                  <th scope="col" className="py-3 px-4 text-right">Rend. Cumulativo €</th>
                  <th scope="col" className="py-3 px-4 text-right">Rend. Cumulativo %</th>
                  <th scope="col" className="py-3 px-4 text-right">Totale Investito</th>
                  <th scope="col" className="py-3 px-4 text-right">Saldo Conto</th>
                  {activeConto === 'scalable' && (
                    <th scope="col" className="py-3 px-4 text-right">Saldo Conto Compl.</th>
                  )}
                  <th scope="col" className="py-3 px-4 text-right">Commissioni Mese</th>
                  <th scope="col" className="py-3 px-4 text-right">Dividendi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50 text-xs">
                {sortedFilteredRecords.map((r, idx) => {
                  const rendMese = Number(r.rendimentoMensileEuro || 0);
                  const rendCum = Number(r.rendimentoCumulativoEuro || 0);
                  const divSum = Number(r.dividendiIbonds || 0) + Number(r.dividendiAmundi || 0) + Number(r.dividendi || 0);
                  return (
                    <tr key={idx} className="hover:bg-canvas/60 dark:hover:bg-slate-800/20 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-ink dark:text-slate-200 capitalize">{r.mese}</td>
                      <td className="py-3.5 px-4 text-right font-semibold font-mono" style={{ color: rendColorTesto(Number(r.rendimentoMensilePerc || 0)) }}>
                        {rendMese >= 0 ? '+' : ''}{formatEuro(rendMese)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold font-mono" style={{ color: rendColorTesto(Number(r.rendimentoMensilePerc || 0)) }}>
                        {formatPercent(r.rendimentoMensilePerc || 0)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono">{formatEuro(r.importoMensileInvestitoe || r.importoMensileInvestito || 0)}</td>
                      <td className="py-3.5 px-4 text-right font-semibold font-mono" style={{ color: rendColorTesto(Number(r.rendimentoCumulativoPerc || 0)) }}>
                        {rendCum >= 0 ? '+' : ''}{formatEuro(rendCum)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold font-mono" style={{ color: rendColorTesto(Number(r.rendimentoCumulativoPerc || 0)) }}>
                        {formatPercent(r.rendimentoCumulativoPerc || 0)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono">{formatEuro(r.totaleInvestito || 0)}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-ink dark:text-slate-100">{formatEuro(r.saldoConto || 0)}</td>
                      {activeConto === 'scalable' && (
                        <td className="py-3.5 px-4 text-right font-mono">{formatEuro(r.saldoContoCompleto || 0)}</td>
                      )}
                      <td className="py-3.5 px-4 text-right font-mono text-ink-soft dark:text-slate-500">{formatEuro(r.commissioniMensili || 0)}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-sky-600 dark:text-sky-400">{formatEuro(divSum)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
      </>)}
    </div>
  );
}
