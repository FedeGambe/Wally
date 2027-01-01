import React, { useMemo, useState } from 'react';
import { ChevronDown, TriangleAlert } from 'lucide-react';
import { Area, Line, Tooltip, XAxis, YAxis } from 'recharts';
import EuroAmount from '../EuroAmount';
import StatoVuoto from '../StatoVuoto';
import { ASSE_X, Grafico, Suggerimento } from '../grafici/struttura';
import { euroStima } from '../previsioni/comune';
import { NOMI_FILTRO, eccessoSoglia, importoConto, type FiltroCapitale } from '../patrimonio/PatrimonioContoCard';
import IbanConto from '../patrimonio/IbanConto';
import PatrimonioEngagedCapitalCard from '../patrimonio/PatrimonioEngagedCapitalCard';
import PatrimonioAccantonatoChart from '../patrimonio/PatrimonioAccantonatoChart';
import PatrimonioInteressi from '../patrimonio/PatrimonioInteressi';
import { useFinanceData } from '../../context/FinanceDataContext';
import type { usePatrimonioData } from '../../hooks/usePatrimonioData';
import { useIbanConti } from '../../hooks/useMovimentiBanca';
import { chiaveEntrata } from '../../hooks/useAnalisiEntrateData';
import { meseCorrenteChiave } from '../../hooks/usePeriodoAnalisi';
import { formatEuro } from '../../utils/format';
import { aMese, toMeseCompatto } from '../../utils/date';
import { eInteresse } from '../../utils/interessi';
import type { variazionePatrimonio } from '../../utils/variazionePatrimonio';
import { CARD_TELEFONO, RigaApribile, Titolo } from './comuni';

type Parte = Exclude<FiltroCapitale, 'totale'>;
// L'azzurro in esadecimale: .glass-theme .bg-sky-500 è una sfumatura (vedi PanoramicaPatrimonioCard).
const FONDI: Record<Parte, string> = {
  disponibile: 'bg-emerald-500 dark:bg-emerald-400', investito: 'bg-[#0ea5e9] dark:bg-sky-400', accantonato: 'bg-amber-500 dark:bg-amber-400',
};
const PARTI: Parte[] = ['disponibile', 'investito', 'accantonato'];
const PERIODI = [[7, '6 mesi'], [13, '1 anno'], [Infinity, 'Tutto']] as const;
const GIALLO = '#f59e0b';

/** Pagina Patrimonio da telefono: totale come in Home, andamento, conti, e sotto accantonato e interessi da aprire. */
export default function PatrimonioTelefono({ p, variazione, interessiAperti }: {
  p: ReturnType<typeof usePatrimonioData>; variazione: ReturnType<typeof variazionePatrimonio>; interessiAperti: boolean;
}) {
  const { data } = useFinanceData();
  const [filtro, setFiltro] = useState<FiltroCapitale>('totale');
  const ibanDi = useIbanConti();
  const [contoAperto, setContoAperto] = useState<string | null>(null);
  const [mesi, setMesi] = useState<number>(13);
  const [aperto, setAperto] = useState<'accantonato' | 'interessi' | null>(interessiAperti ? 'interessi' : null);

  const importi: Record<Parte, number> = { disponibile: p.totalDisponibile, investito: p.totalInvestito, accantonato: p.totalImpegnato };
  const conti = p.localConti.filter(c => filtro === 'totale' || Math.abs(importoConto(c, filtro)) > 0.005)
    .sort((a, b) => importoConto(b, filtro) - importoConto(a, filtro));

  // Mesi senza verifica degli investimenti: il valore è una stima, tra il caso peggiore e il migliore.
  const punti = useMemo(() => (mesi === Infinity ? p.cumulativeRisparmioData : p.cumulativeRisparmioData.slice(-mesi)).map(d => ({
    mese: toMeseCompatto(d.uniqueKey),
    netto: d.andamentoNetto,
    stima: 'andamentoNettoStimaPessimistica' in d ? [d.andamentoNettoStimaPessimistica, d.andamentoNettoStimaOttimistica] as [number, number] : undefined,
  })).map(d => ({ ...d, centro: d.stima && (d.stima[0] + d.stima[1]) / 2 })), [p.cumulativeRisparmioData, mesi]);

  const interessi = useMemo(() => {
    const ora = meseCorrenteChiave();
    return (data.entrate || []).filter(e => { const k = chiaveEntrata(e); return eInteresse(e) && k !== null && k <= ora && k > ora - 12; })
      .reduce((s, e) => s + (Number(e.importo) || 0), 0);
  }, [data.entrate]);

  return (
    <div className="space-y-4">
      <section className={CARD_TELEFONO}>
        <Titolo>Patrimonio</Titolo>
        <p className="mt-2 text-4xl font-black font-display leading-none tabular-nums text-ink">
          <EuroAmount value={p.totalDisponibile + p.totalInvestito + p.totalImpegnato} />
        </p>
        {variazione && (
          <p className="mt-2 text-sm text-ink-soft">
            <strong className={`font-bold tabular-nums ${variazione.importo < 0 ? 'text-down' : 'text-up'}`}>
              {variazione.stima && '~ '}{variazione.importo < 0 ? '−' : '+'}{formatEuro(Math.abs(variazione.importo))}
            </strong>
            {` ${aMese(variazione.mese)}`}{variazione.stima && ' (stima)'}
          </p>
        )}
        <p className="mt-0.5 text-xs text-ink-soft">Accantonato compreso, fondo pensione escluso.</p>

        {punti.length > 1 && <>
          <Grafico className="h-40 mt-4" data={punti} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <XAxis {...ASSE_X} dataKey="mese" ticks={[punti[0].mese, punti[punti.length - 1].mese]} interval={0} tick={({ x, y, payload, index }: any) => (
              <text x={x} y={y + 12} fontSize={11} fill="var(--grafico-testo)" textAnchor={index === 0 ? 'start' : 'end'}>{payload.value}</text>
            )} />
            <YAxis hide domain={['auto', 'auto']} />
            <Tooltip content={({ active, payload }: any) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload;
              return <Suggerimento titolo={d.mese} righe={d.netto != null
                ? [{ nome: 'Patrimonio', valore: formatEuro(d.netto), colore: GIALLO }]
                : d.stima ? [{ nome: 'Stima, tra', valore: `${euroStima(d.stima[0])} e ${euroStima(d.stima[1])}`, colore: GIALLO }] : []} />;
            }} />
            <Area type="monotone" dataKey="stima" stroke="none" fill={GIALLO} fillOpacity={0.2} activeDot={false} isAnimationActive={false} />
            <Area type="monotone" dataKey="netto" stroke={GIALLO} strokeWidth={2.5} fill={GIALLO} fillOpacity={0.12} dot={false} />
            <Line type="monotone" dataKey="centro" stroke={GIALLO} strokeWidth={2.5} strokeDasharray="6 4" dot={false} activeDot={false} />
          </Grafico>
          <div role="group" aria-label="Periodo del grafico" className="flex justify-center gap-1.5 mt-1">
            {PERIODI.map(([n, nome]) => (
              <button key={nome} type="button" onClick={() => setMesi(n)} aria-pressed={mesi === n}
                className={`min-h-11 px-4 rounded-xl text-sm font-semibold cursor-pointer ${mesi === n ? 'bg-canvas dark:bg-[rgb(255_255_255/0.1)] text-ink' : 'text-ink-soft'}`}>{nome}</button>
            ))}
          </div>
        </>}

        <span className="flex gap-[3px] h-2 mt-4" aria-hidden="true">
          {PARTI.filter(x => importi[x] > 0).map(x => <span key={x} className={`rounded-full min-w-1 ${FONDI[x]}`} style={{ flexGrow: importi[x], flexBasis: 0 }} />)}
        </span>
        <div role="group" aria-label="Conti da mostrare" className="grid grid-cols-3 max-[359px]:grid-cols-[auto_auto_auto] max-[359px]:justify-between gap-1 max-[359px]:gap-0 mt-2 -mx-2 max-[359px]:-mx-1">
          {PARTI.map(x => (
            <button key={x} type="button" onClick={() => setFiltro(f => (f === x ? 'totale' : x))} aria-pressed={filtro === x}
              className={`min-w-0 min-h-14 px-2 max-[359px]:px-1 py-1.5 rounded-xl text-left cursor-pointer ${filtro === x ? 'bg-canvas dark:bg-[rgb(255_255_255/0.1)]' : ''}`}>
              <span className="flex items-center gap-1.5 max-[359px]:gap-1 text-2xs font-semibold text-ink-soft">
                <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full shrink-0 ${FONDI[x]}`} />{NOMI_FILTRO[x]}
              </span>
              <span className="block mt-1 text-[0.9375rem] max-[359px]:text-[0.8125rem] font-bold font-display leading-none tabular-nums text-ink"><EuroAmount value={importi[x]} /></span>
            </button>
          ))}
        </div>
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo destra={<span className="text-base font-bold font-display tabular-nums text-ink">{formatEuro(conti.reduce((s, c) => s + importoConto(c, filtro), 0))}</span>}>
          Conti{filtro !== 'totale' && `, ${NOMI_FILTRO[filtro].toLowerCase()}`}
        </Titolo>
        {conti.length === 0 && <StatoVuoto>Nessun conto con questo capitale.</StatoVuoto>}
        <ul className="mt-2 divide-y divide-hairline dark:divide-white/10">
          {conti.map((c, i) => {
            const eccesso = eccessoSoglia(c);
            const quote = PARTI.filter(x => Math.abs(importoConto(c, x)) > 0.005);
            // Un conto con l'IBAN si apre al tocco; gli altri non hanno altro da mostrare.
            const iban = ibanDi(c.categoria);
            const chiave = c.id || c.categoria;
            const apertoOra = contoAperto === chiave;
            const riga = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{c.categoria}</span>
                  {eccesso !== null && <span className="block text-xs font-semibold text-down">Fuori soglia di {formatEuro(eccesso)}</span>}
                  {filtro === 'totale' && quote.length > 1 && quote.map(x => (
                    <span key={x} className="block text-xs text-ink-soft">{NOMI_FILTRO[x]} <span className="tabular-nums">{formatEuro(importoConto(c, x))}</span></span>
                  ))}
                </span>
                <span className="shrink-0 text-sm font-semibold text-ink tabular-nums">{formatEuro(importoConto(c, filtro))}</span>
                {eccesso !== null && (
                  <span aria-hidden="true" className="w-9 h-9 rounded-xl bg-down/15 text-down flex items-center justify-center shrink-0"><TriangleAlert className="w-4.5 h-4.5" /></span>
                )}
              </>
            );
            return (
              <li key={chiave || i}>
                {iban.length === 0 ? <div className="flex items-center gap-3 py-2.5">{riga}</div> : (
                  <button type="button" onClick={() => setContoAperto(apertoOra ? null : chiave)} aria-expanded={apertoOra}
                    className="flex items-center gap-3 w-full min-h-11 py-2.5 text-left cursor-pointer">
                    {riga}
                    <ChevronDown className={`w-4 h-4 shrink-0 text-ink-soft transition-transform motion-reduce:transition-none ${apertoOra ? 'rotate-180' : ''}`} />
                  </button>
                )}
                {apertoOra && <IbanConto iban={iban} className="pb-2" />}
              </li>
            );
          })}
        </ul>
      </section>

      <section className={`${CARD_TELEFONO} py-2! divide-y divide-hairline dark:divide-white/10`}>
        {([['accantonato', 'Accantonato', 'Per cosa sono messi da parte', p.schedaAccantonato.totale], ['interessi', 'Interessi dei conti', 'Ultimi 12 mesi', interessi]] as const).map(([id, nome, sotto, importo]) => (
          <RigaApribile key={id} aperta={aperto === id} onApri={() => setAperto(a => (a === id ? null : id))} importo={formatEuro(importo)}>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">{nome}</span>
              <span className="block text-xs text-ink-soft">{sotto}</span>
            </span>
          </RigaApribile>
        ))}
      </section>
      {aperto === 'accantonato' && <>
        <PatrimonioEngagedCapitalCard engagedCapitalData={p.schedaAccantonato.torta} totalImpegnato={p.schedaAccantonato.totale} />
        <PatrimonioAccantonatoChart dati={p.schedaAccantonato.dati} serie={p.schedaAccantonato.serie} />
      </>}
      {aperto === 'interessi' && <PatrimonioInteressi />}
    </div>
  );
}
