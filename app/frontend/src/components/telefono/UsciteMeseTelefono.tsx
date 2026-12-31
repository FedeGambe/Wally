import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import StatoVuoto from '../StatoVuoto';
import { ChiusuraMeseVista } from '../uscite/UsciteChiusuraMese';
import { euroStima } from '../previsioni/comune';
import { useFinanceData } from '../../context/FinanceDataContext';
import { usePrevisioni } from '../../hooks/usePrevisioni';
import type { useUsciteData } from '../../hooks/useUsciteData';
import type { FineMese } from '../../lib/previsioniService';
import { aMese, dataTransazioneMs, getMonthIndex } from '../../utils/date';
import { formatEuro } from '../../utils/format';
import { usciteMaggiori } from '../../utils/usciteMaggiori';
import { BarraSoglia, CARD_TELEFONO, COLORI_BARRE, CardTipi, CifraEroe, ColonneMesi, ElencoCategorie, RigaMovimento, Titolo, Variazione, type TipoSpesa } from './comuni';

interface Props {
  u: ReturnType<typeof useUsciteData>;
  meseInCorso: boolean;
  /** Riga o bottone "Fuori dal normale". */
  fuoriNorma: React.ReactNode;
  /** Grafico del mese passato; quello del mese in corso è la previsione di chiusura. */
  graficoPassato: React.ReactNode;
  /** Apre l'archivio del mese, con ricerca e filtri. */
  onTutti: () => void;
}

const MOVIMENTI = 5;
const NOME_SOGLIA = { totali: 'Spese Totali', primarie: 'Spese Primarie', secondarie: 'Spese Secondarie' };

/** Scheda del mese di Uscite, solo su telefono (da md in su la pagina resta quella di prima). */
export default function UsciteMeseTelefono(props: Props) {
  // La stima si chiede al backend solo per il mese in corso.
  return props.meseInCorso ? <ConPrevisione {...props} /> : <Corpo {...props} grafico={props.graficoPassato} />;
}

function ConPrevisione(props: Props) {
  const { risposta, errore } = usePrevisioni();
  const { anno, mese } = props.u.selectedRecord;
  const f = risposta?.fineMese;
  const valida = f?.disponibile && f.mese === `${anno}-${String(getMonthIndex(mese) + 1).padStart(2, '0')}` ? f : undefined;
  const tipo = props.u.activeChartFilter === 'all' ? 'totale' : props.u.activeChartFilter;
  return <Corpo {...props} previsione={valida} grafico={<ChiusuraMeseVista tipo={tipo} risposta={risposta} errore={errore} />} />;
}

function Corpo({ u, previsione, grafico, fuoriNorma, onTutti }: Props & { previsione?: FineMese; grafico: React.ReactNode }) {
  const { data } = useFinanceData();
  const { selectedRecord: r, prevRecord: p, dynamicThresholds: soglie, selectedMacroCat, setSelectedMacroCat, setSelectedMicroCat } = u;
  const tipo: TipoSpesa = u.activeChartFilter === 'all' ? '' : u.activeChartFilter;
  const macro = selectedMacroCat === 'Tutte' ? '' : selectedMacroCat;
  const scegliMacro = (nome: string) => { setSelectedMacroCat(nome === macro || !nome ? 'Tutte' : nome); setSelectedMicroCat('Tutte'); };

  // Colori fissi nell'ordine del mese intero: filtrando primarie o secondarie non cambiano.
  const mese = useMemo(() => usciteMaggiori(data.uscite, r.anno * 12 + getMonthIndex(r.mese), Infinity).maggiori, [data.uscite, r.anno, r.mese]);
  const delTipo = useMemo(() => u.activeMonthAllTransactions.filter(t => !tipo || !!t.primaria === (tipo === 'primarie')), [u.activeMonthAllTransactions, tipo]);
  const categorie = useMemo(() => {
    const somme = new Map<string, number>();
    delTipo.forEach(t => somme.set(t.macroCategoria || 'Altro', (somme.get(t.macroCategoria || 'Altro') ?? 0) + (Number(t.importo) || 0)));
    return [...somme].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([nome, valore]) => {
      const i = Math.max(0, mese.findIndex(m => m.nome === nome));
      // La spesa tipica è di tutta la categoria: con un filtro non sarebbe confrontabile.
      return { nome, valore, colore: COLORI_BARRE[i % COLORI_BARRE.length], solito: tipo ? null : mese[i]?.solito };
    });
  }, [delTipo, mese, tipo]);

  const movimenti = useMemo(() => delTipo
    .filter(t => !macro || (t.macroCategoria || 'Altro') === macro)
    .map(t => ({ t, ms: dataTransazioneMs(t.data) }))
    .sort((a, b) => b.ms - a.ms), [delTipo, macro]);
  const mostrati = macro ? movimenti : movimenti.slice(0, MOVIMENTI);

  const pctEntrate = { totali: u.totalPctOfIncome, primarie: u.primaryPctOfIncome, secondarie: u.secondaryPctOfIncome };
  // Finché manca lo stipendio la soglia in euro è quella di Previsioni, calcolata su entrate stimate.
  const soglia = (quale: keyof typeof pctEntrate, speso: number) => {
    const stimata = !!previsione?.entrateStimate;
    const limite = stimata ? previsione!.soglie.find(s => s.nome === NOME_SOGLIA[quale])?.limite ?? 0 : (Number(r.entrate) || 0) * soglie[quale] / 100;
    return {
      percentuale: stimata && limite > 0 ? speso / limite * soglie[quale] : pctEntrate[quale],
      soglia: soglie[quale],
      testo: limite > 0 ? `soglia ${stimata ? `~ ${euroStima(limite)}` : formatEuro(limite)}` : `soglia ${soglie[quale]}% delle entrate`,
      superata: limite > 0 && speso > limite,
    };
  };
  const sTot = soglia('totali', r.speseTotali);
  const differenza = r.speseTotali - (p?.speseTotali ?? 0);
  const suffisso = [tipo, macro].filter(Boolean).map(x => `, ${x}`).join('');

  const mezza = (quale: 'primarie' | 'secondarie', speso: number, prima: number | undefined, classe: string) => {
    const s = soglia(quale, speso);
    return (
      <>
        <span className="block mt-1.5 mb-2 text-xl font-bold font-display leading-none tabular-nums"><EuroAmount value={speso} /></span>
        <Variazione ora={speso} prima={prima} />
        <span className="block mt-3 mb-1.5"><BarraSoglia {...s} classe={classe} fondo="bg-black/30 light:bg-canvas" /></span>
        <span className={`block text-xs ${s.superata ? 'text-down font-semibold' : 'text-ink-soft'}`}>{s.testo}{s.superata && ', superata'}</span>
      </>
    );
  };

  let giorno = '';
  return (
    <div className="space-y-4">
      <CardTipi
        scelto={tipo}
        onScegli={t => { u.setActiveChartFilter(t || 'all'); scegliMacro(''); }}
        totale={<>
          <span className="block text-base font-bold font-display">Speso {aMese(r.mese)}</span>
          <CifraEroe valore={r.speseTotali} />
          {!!p?.speseTotali && (
            <span className="block mt-2.5 text-sm">
              <strong className="tabular-nums">{formatEuro(Math.abs(differenza))}</strong> {differenza >= 0 ? 'più' : 'meno'} di {p.mese.toLowerCase()}{' '}
              <Variazione ora={r.speseTotali} prima={p.speseTotali} />
            </span>
          )}
          <span className="block mt-4 mb-2"><BarraSoglia {...sTot} classe="from-orange-200 to-amber-200 light:from-orange-500 light:to-orange-700" fondo="bg-white/20 light:bg-orange-200/60" /></span>
          <span className="flex flex-wrap justify-between gap-x-3 text-sm">
            <span>{previsione && <>Chiudi a <strong>~ {euroStima(previsione.stima.totale.centrale)}</strong></>}</span>
            <span>{sTot.testo}{sTot.superata && <strong>, superata</strong>}</span>
          </span>
        </>}
        primarie={mezza('primarie', r.spesePrimarie, p?.spesePrimarie, 'from-orange-500 to-orange-700')}
        secondarie={mezza('secondarie', r.speseSecondarie, p?.speseSecondarie, 'from-orange-300 to-orange-400')}
      />

      {fuoriNorma}
      {grafico}

      <section className={CARD_TELEFONO}>
        <Titolo>Categorie{tipo && `, ${tipo}`}</Titolo>
        {categorie.length === 0 ? <StatoVuoto>Nessuna uscita in questo mese.</StatoVuoto> : <>
          <p className="mt-0.5 text-xs text-ink-soft">Toccane una per vedere i suoi movimenti.</p>
          <ElencoCategorie voci={categorie} scelta={macro} onScegli={scegliMacro} classeAltre="text-orange-600 dark:text-orange-400" />
          {categorie.some(c => c.solito) && <p className="mt-3 text-xs text-ink-soft">Linea sotto la barra: spesa tipica del mese.</p>}
        </>}
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo destra={!macro && movimenti.length > 0 && (
          <button type="button" onClick={onTutti} aria-haspopup="dialog" className="flex items-center gap-0.5 min-h-11 -my-3 text-xs font-semibold text-orange-600 dark:text-orange-400 cursor-pointer">
            Vedi tutti ({movimenti.length})<ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}>Movimenti{tipo && `, ${tipo}`}</Titolo>
        {macro && (
          <button type="button" onClick={() => scegliMacro('')} aria-label={`Togli il filtro ${macro}`}
            className="mt-3 min-h-11 px-3.5 rounded-xl bg-canvas dark:bg-slate-400/10 text-sm font-semibold text-ink cursor-pointer">
            {macro}, {movimenti.length} {movimenti.length === 1 ? 'movimento' : 'movimenti'} <span aria-hidden="true">✕</span>
          </button>
        )}
        {movimenti.length === 0 && <StatoVuoto>Nessun movimento.</StatoVuoto>}
        {mostrati.map(({ t, ms }, i) => {
          const g = ms ? new Date(ms).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }) : 'Senza data';
          const nuovo = g !== giorno;
          giorno = g;
          return (
            <React.Fragment key={t.id || i}>
              {nuovo && <h3 className="pt-3 pb-1 text-xs font-semibold text-ink-soft border-b border-hairline dark:border-white/10">{g}</h3>}
              <RigaMovimento icona={t.icon || '💸'} titolo={t.descrizione || t.categoria || 'Senza descrizione'} sotto={[t.categoria, t.conto].filter(Boolean).join(' · ')} importo={Number(t.importo) || 0} segno="−" />
            </React.Fragment>
          );
        })}
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo>Ultimi 6 mesi{suffisso}</Titolo>
        <ColonneMesi
          mesi={u.rolling12MonthsData.slice(-6).map(m => ({
            chiave: `${m.mese} ${m.anno}`, mese: m.mese, anno: m.anno,
            valori: tipo === 'primarie' ? [m.spesePrimarie] : tipo === 'secondarie' ? [m.speseSecondarie] : [m.spesePrimarie, m.speseSecondarie],
          }))}
          colori={tipo === 'secondarie' ? ['#fdba74'] : ['#ea580c', '#fdba74']}
          scelto={`${r.mese} ${r.anno}`}
          onScegli={mese => u.handleChartClick({ activeLabel: mese })}
        />
        {!tipo && (
          <p className="flex gap-4 mt-3 text-xs text-ink-soft">
            {[['Primarie', '#ea580c'], ['Secondarie', '#fdba74']].map(([n, c]) => (
              <span key={n} className="flex items-center gap-1.5"><span aria-hidden="true" className="w-2 h-2 rounded-full" style={{ backgroundColor: c }} />{n}</span>
            ))}
          </p>
        )}
      </section>
    </div>
  );
}
