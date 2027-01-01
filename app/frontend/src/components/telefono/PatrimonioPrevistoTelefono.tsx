import React, { useState } from 'react';
import { Area, Bar, CartesianGrid, Cell, Line, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import EuroAmount from '../EuroAmount';
import Modal from '../Modal';
import { ASSE_X, ASSE_Y, COLORI, GRIGLIA, Grafico, Legenda, Segmenti, euroAsse, euroEsatto, meseAsse, meseLungo, percentuale } from '../previsioni/comune';
import { Ipotesi, Obiettivo } from '../previsioni/PrevisioniProiezione';
import { IPOTESI_PREDEFINITE, type IpotesiPrevisioni, type NonDisponibile, type Patrimonio, type Ripartizione } from '../../lib/previsioniService';
import { formatPercent } from '../../utils/format';
import { CARD_TELEFONO, Titolo } from './comuni';
import { Guadagno, Pallino, coloreSegno, euroSegno } from './investimenti';
import { EroeStima, GraficoStima, SchedaVuota, Sotto, Spiega, VOCI_STIMA, numero, stimaEuro, traEuro } from './previsioni';

interface Props {
  ipotesi: IpotesiPrevisioni; setIpotesi: React.Dispatch<React.SetStateAction<IpotesiPrevisioni>>;
  ripristina: () => void; bloccati: boolean; inCaricamento: boolean;
}
const mese = (chiave: string) => meseAsse(chiave).replace("'", '');

/** Patrimonio in Previsioni: dove può arrivare (stime) oppure da dove viene (cifre vere). */
export default function PatrimonioPrevistoTelefono({ dati, ...resto }: Props & { dati: Patrimonio | NonDisponibile }) {
  const [vista, setVista] = useState<'futuro' | 'passato'>('futuro');
  if (!dati.disponibile) return <SchedaVuota>{dati.motivo}</SchedaVuota>;
  return (
    <div className="space-y-4 text-left">
      <div role="group" aria-label="Cosa vedere" className="grid grid-cols-2 gap-1 p-1 rounded-2xl border border-hairline bg-[rgb(148_163_184/0.12)]">
        {([['futuro', 'Dove può arrivare'], ['passato', 'Da dove viene']] as const).map(([v, nome]) => (
          <button key={v} type="button" onClick={() => setVista(v)} aria-pressed={vista === v}
            className={`min-h-11 rounded-xl text-sm font-semibold cursor-pointer ${vista === v ? 'bg-violet-700 text-white' : 'text-ink-soft'}`}>{nome}</button>
        ))}
      </div>
      {vista === 'futuro' ? <Futuro patrimonio={dati} {...resto} /> : <Passato patrimonio={dati} />}
    </div>
  );
}

const PARTI = [['liquidita', 'conti', COLORI.risparmio], ['investimenti', 'investiti', COLORI.versamenti], ['fondoPensione', 'fondo', COLORI.fondoPensione]] as const;

function Divisione({ titolo, totale, parti, esatta = false }: { titolo: string; totale: number; parti: Ripartizione; esatta?: boolean }) {
  const cifra = esatta ? euroEsatto : stimaEuro;
  const usate = PARTI.filter(([k]) => parti[k].importo > 0);
  return (
    <div className="mt-4 tabular-nums">
      <div className="flex justify-between gap-3 text-sm font-semibold text-ink"><span className="first-letter:uppercase">{titolo}</span>{cifra(totale)}</div>
      <span aria-hidden="true" className="flex gap-[3px] h-3 my-1.5">
        {usate.map(([k, , colore]) => <span key={k} className="rounded-full min-w-1" style={{ flexGrow: parti[k].quota, flexBasis: 0, backgroundColor: colore }} />)}
      </span>
      <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-xs text-ink-soft">
        {usate.map(([k, nome, colore]) => <span key={k} className="flex items-center gap-1.5"><Pallino colore={colore} />{nome} {cifra(parti[k].importo)}</span>)}
      </div>
    </div>
  );
}

const anni = (n: number) => (n === 1 ? 'Tra 1 anno' : `Tra ${n} anni`);

function Futuro({ patrimonio, ipotesi, setIpotesi, ripristina, bloccati, inCaricamento }: Props & { patrimonio: Patrimonio }) {
  const { proiezione } = patrimonio;
  const [scelto, setScelto] = useState<string | null>(null);
  const [aperte, setAperte] = useState(false);
  // Le cifre sono quelle della risposta: anni e inflazione si leggono da lì, non dai cursori che stanno ancora ricalcolando.
  const usate = patrimonio.ipotesi;
  const fine = proiezione.punti[proiezione.punti.length - 1];
  const anniMeta = usate.anni > 10 ? 10 : usate.anni > 5 ? 5 : null;
  const meta = anniMeta && proiezione.punti[anniMeta * 4 - 1]; // un punto ogni 3 mesi
  const fascia = (p: { p10: number; p90: number }) => traEuro({ basso: p.p10, alto: p.p90 });
  const punti = [
    { x: 'oggi', centrale: proiezione.partenza, fascia: [proiezione.partenza, proiezione.partenza] as [number, number], interna: [proiezione.partenza, proiezione.partenza] as [number, number], sfondo: proiezione.partenza, dati: null },
    ...proiezione.punti.map(p => ({ x: p.mese, centrale: p.p50, fascia: [p.p10, p.p90] as [number, number], interna: [p.p25, p.p75] as [number, number], sfondo: p.soloVersamenti, dati: p })),
  ];
  const punto = proiezione.punti.find(p => p.mese === scelto) ?? (scelto === 'oggi' ? null : fine);
  const cambiate = (['anni', 'risparmioExtra', 'pacExtra', 'crescitaEntrate', 'inflazione', 'includiFondoPensione'] as const).filter(k => ipotesi[k] !== IPOTESI_PREDEFINITE[k]).length
    + (JSON.stringify(ipotesi.rendimenti) !== JSON.stringify(IPOTESI_PREDEFINITE.rendimenti) ? 1 : 0);
  const obiettivo = usate.obiettivo;
  if (!fine) return <SchedaVuota>Nessuna stima per questo periodo.</SchedaVuota>;
  const mercato = fine.p50 - fine.soloVersamenti;

  return (
    <>
      <EroeStima titolo={anni(usate.anni)} valore={stimaEuro(fine.p50)}
        sotto={<>stima, {fascia(fine)}<br />Oggi {euroEsatto(proiezione.partenza)}, {proiezione.fondoIncluso ? 'con il fondo pensione' : 'fondo pensione a parte'}{usate.inflazione > 0 && '. In euro di oggi'}</>}
        cifre={[
          ...(meta ? [[anni(anniMeta!), <>{stimaEuro(meta.p50)}<Sotto>{fascia(meta)}</Sotto></>] as [string, React.ReactNode]] : []),
          ['Dal mercato', <>{stimaEuro(mercato)}<Sotto>senza sarebbero {stimaEuro(fine.soloVersamenti)}</Sotto></>],
        ]} />

      <section className={CARD_TELEFONO}>
        <Titolo>Anno per anno</Titolo>
        <GraficoStima punti={punti} scelto={scelto} onScegli={x => setScelto(String(x))} asseX={x => (x === 'oggi' ? 'Oggi' : x.slice(0, 4))} asseY={euroAsse}
          limite={obiettivo ? { nome: 'obiettivo', valore: obiettivo } : undefined}
          lettura={p => (p.dati ? <><span className="capitalize">{meseLungo(p.x)}</span>: <strong>{stimaEuro(p.centrale)}</strong>, {fascia(p.dati)}</> : <>Oggi: <strong>{euroEsatto(p.centrale)}</strong></>)}
          legenda={[{ ...VOCI_STIMA[0], nome: 'Più probabile' }, VOCI_STIMA[1], { nome: 'Senza mercato', colore: COLORI.neutro }]} />
        <Divisione titolo="Oggi" totale={proiezione.partenza} parti={proiezione.ripartizioneOggi} esatta />
        {punto && <Divisione titolo={meseLungo(punto.mese)} totale={punto.p50} parti={punto.ripartizione} />}
        <button type="button" onClick={() => setAperte(true)} className="w-full min-h-12 mt-4 rounded-2xl bg-violet-700 text-white text-sm font-semibold cursor-pointer">
          {cambiate ? `Ipotesi cambiate: ${cambiate}` : 'E se cambio qualcosa?'}
        </button>
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo destra={<button type="button" onClick={() => setAperte(true)} className="min-h-11 -my-3 px-1 text-sm font-semibold text-violet-700 dark:text-violet-300 cursor-pointer">Cambia</button>}>Obiettivo</Titolo>
        {obiettivo && proiezione.obiettivo
          ? <><p className="mt-2 text-2xl font-bold font-display leading-none tabular-nums text-ink"><EuroAmount value={obiettivo} /></p><Obiettivo obiettivo={proiezione.obiettivo} /></>
          : <p className="mt-2 text-sm text-ink-soft">Nessun obiettivo.</p>}
      </section>

      <Spiega>
        {numero(proiezione.scenari)} futuri simulati. Ogni mese l'avanzo previsto va sui conti e il PAC di {euroEsatto(proiezione.pacMensile)} passa negli investimenti, che crescono con rendimenti che cambiano di anno in anno.
        Non sono previste spese straordinarie, come casa o auto.
      </Spiega>

      <Modal isOpen={aperte} onClose={() => setAperte(false)} title="E se…" fullScreenOnMobile consultazione>
        {/* Il pannello sta in un portal fuori dal contenitore dell'app: glass-theme va rimesso (vedi Uscite). */}
        <div className={document.documentElement.classList.contains('dark') ? 'glass-theme' : undefined}>
        <div className="sticky -top-5 z-10 -mx-5 -mt-5 mb-5 px-5 py-3 bg-[#ffffff] dark:bg-[#141b2a] border-b border-hairline" aria-live="polite">
          <p className="text-2xl font-black font-display leading-none tabular-nums text-ink">{stimaEuro(fine.p50)}</p>
          <p className="mt-1.5 text-sm text-ink-soft">{inCaricamento ? 'Ricalcolo…' : `${anni(usate.anni).toLowerCase()}, ${fascia(fine)}`}</p>
        </div>
        <label className="block mb-5 text-sm font-semibold text-ink">Obiettivo in euro
          <input type="number" inputMode="numeric" min={0} step={5000} value={ipotesi.obiettivo ?? ''} disabled={bloccati}
            onChange={e => setIpotesi(i => ({ ...i, obiettivo: e.target.value ? Number(e.target.value) : null }))}
            className="block w-full min-h-11 mt-1.5 px-3 rounded-xl border border-hairline bg-canvas dark:bg-white/5 text-base text-ink" />
        </label>
        <Ipotesi patrimonio={patrimonio} ipotesi={ipotesi} setIpotesi={setIpotesi} ripristina={ripristina} bloccati={bloccati} />
        </div>
      </Modal>
    </>
  );
}

function Passato({ patrimonio }: { patrimonio: Patrimonio }) {
  const { oggi, storico } = patrimonio;
  const [vista, setVista] = useState<'origine' | 'tasso'>('origine');
  const [periodo, setPeriodo] = useState<'12' | 'tutto'>('12');
  const [scelto, setScelto] = useState<string | null>(null);
  const totale = oggi.totale - oggi.fondoPensione;
  const u = storico.ultimi12;
  // Il risparmio del foglio è senza le rate accantonate, che però sono ancora sui conti.
  const mesiChiusi = storico.mesi.filter(m => !m.inCorso);
  const suiConti = u.risparmio + (mesiChiusi.at(-1)?.accantonato ?? 0) - (mesiChiusi.at(-13)?.accantonato ?? 0);
  const voci = [['Rimasti sui conti', suiConti, COLORI.risparmio], ['Messi negli investimenti', u.versamenti, COLORI.versamenti], ['Guadagno dal mercato', u.mercato, COLORI.mercato]] as const;
  const crescita = suiConti + u.versamenti + u.mercato;

  const righe = periodo === '12' ? storico.mesi.slice(-12) : storico.mesi;
  // L'ultimo punto è oggi: il saldo vero dei conti, come nel grafico da computer.
  const punti = righe.map(m => ({
    ...m, unicredit: m.cumulato.fondoUnicredit ?? 0, mercato: m.cumulato.mercato, versamenti: m.cumulato.versamenti,
    conti: m === storico.mesi[storico.mesi.length - 1] ? oggi.liquidita : m.cumulato.risparmio + (m.accantonato ?? 0),
    tassoMese: m.inCorso ? null : m.tassoRisparmio,
  }));
  const SERIE = ([['mercato', 'Mercato', COLORI.mercato], ['unicredit', 'Fondo Unicredit', COLORI.fondoUnicredit], ['versamenti', 'Versati', COLORI.versamenti], ['conti', 'Conti', COLORI.risparmio]] as const)
    .filter(([k]) => k !== 'unicredit' || punti.some(p => p.unicredit));
  const tasso = vista === 'tasso';
  const chiusi = storico.mesi.filter(m => !m.inCorso && m.tassoRisparmio12 !== null);
  const annoFa = chiusi[chiusi.length - 13]?.tassoRisparmio12 ?? null;
  const attivo = punti.find(p => p.mese === scelto) ?? (tasso ? [...punti].reverse().find(p => p.tassoMese !== null) : undefined) ?? punti[punti.length - 1];

  return (
    <>
      <EroeStima titolo="Patrimonio di oggi" valore={<EuroAmount value={totale} />} sotto={<>Più {euroEsatto(oggi.fondoPensione)} nel fondo pensione, che non puoi usare ora.</>} cifre={[
        ['Sui conti', <><EuroAmount value={oggi.liquidita} />{oggi.impegnato > 0 && <Sotto>di cui {euroEsatto(oggi.impegnato)} impegnati</Sotto>}</>],
        ['Investimenti', <><EuroAmount value={oggi.investimenti} />{totale > 0 && <Sotto>{formatPercent(oggi.investimenti / totale * 100)} del totale</Sotto>}</>],
        ['Mesi di autonomia', <>{oggi.mesiAutonomia === null ? '—' : numero(oggi.mesiAutonomia, 1)}<Sotto>coi soldi liberi sui conti</Sotto></>],
        ['Anni di spese', <>{oggi.speseMedieMensili > 0 ? numero(totale / (oggi.speseMedieMensili * 12), 1) : '—'}<Sotto>a {euroEsatto(oggi.speseMedieMensili)} al mese</Sotto></>],
      ]} />

      <section className={CARD_TELEFONO}>
        <Titolo>Ultimi 12 mesi</Titolo>
        <div className={`mt-2.5 text-2xl font-bold font-display leading-none tabular-nums ${coloreSegno(crescita)}`}><Guadagno v={crescita} /></div>
        <span aria-hidden="true" className="flex gap-[3px] h-2 mt-4 mb-1">
          {voci.filter(([, v]) => v > 0).map(([n, v, c]) => <span key={n} className="rounded-full min-w-1" style={{ flexGrow: v, flexBasis: 0, backgroundColor: c }} />)}
        </span>
        <ul className="divide-y divide-hairline dark:divide-white/10">
          {voci.map(([n, v, c]) => <li key={n} className="flex items-center justify-between gap-3 py-2.5 text-sm font-semibold text-ink"><span className="flex items-center gap-2"><Pallino colore={c} />{n}</span><span className={`tabular-nums whitespace-nowrap ${v < 0 ? 'text-down' : ''}`}>{v < 0 ? euroSegno(v) : euroEsatto(v)}</span></li>)}
        </ul>
        {crescita > 0 && u.mercato >= 0 && u.mercato <= crescita && <p className="mt-1.5 text-sm text-ink-soft"><strong className="text-ink">{percentuale(1 - u.mercato / crescita)}</strong> l'hai messo tu, <strong className="text-ink">{percentuale(u.mercato / crescita)}</strong> è arrivato dal mercato.</p>}
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo>Nel tempo</Titolo>
        <div className="flex flex-wrap gap-2 mt-3">
          <Segmenti voci={{ origine: 'Per origine', tasso: 'Tasso di risparmio' }} attiva={vista} onChange={setVista} etichetta="Cosa vedere" />
          <Segmenti voci={{ '12': 'Ultimi 12 mesi', tutto: 'Tutto' }} attiva={periodo} onChange={setPeriodo} etichetta="Periodo" />
        </div>
        {attivo && <p className="mt-3 min-h-10 text-sm text-ink-soft tabular-nums [&_strong]:text-ink dark:[&_strong]:text-slate-100" aria-live="polite">
          <span className="capitalize">{meseLungo(attivo.mese)}</span>: {tasso
            ? <>{attivo.tassoMese === null ? 'mese in corso' : <strong>{percentuale(attivo.tassoMese, 1)}</strong>}{attivo.tassoRisparmio12 !== null && <>, media 12 mesi <strong>{percentuale(attivo.tassoRisparmio12, 1)}</strong></>}</>
            : [...SERIE].reverse().map(([k, n], i) => <React.Fragment key={k}>{i > 0 && ', '}{n.toLowerCase()} <strong className="whitespace-nowrap">{euroEsatto(attivo[k])}</strong></React.Fragment>)}
        </p>}
        <Grafico className="h-56 mt-2" classeGrafico="cursor-pointer" data={punti} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}
          onClick={(e: any) => { const p = punti[Number(e?.activeTooltipIndex)]; if (p) setScelto(p.mese); }}>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="mese" tickFormatter={mese} minTickGap={20} />
          {/* I mesi molto fuori scala (es. -200%) escono dal grafico invece di schiacciarlo; la cifra vera è nella riga sopra. */}
          <YAxis {...ASSE_Y} width={52} tickFormatter={(v: number) => (tasso ? percentuale(v) : euroAsse(v))} allowDataOverflow={tasso}
            domain={tasso ? [(m: number) => Math.max(-0.5, Math.min(0, Math.floor(m * 10) / 10)), (m: number) => Math.min(1, Math.ceil(m * 10) / 10)] : undefined} />
          <Tooltip cursor={false} content={() => null} />
          {attivo && <ReferenceLine x={attivo.mese} stroke="#94a3b8" strokeOpacity={0.7} />}
          {tasso
            ? <Bar dataKey="tassoMese" radius={[4, 4, 0, 0]} maxBarSize={26} isAnimationActive={false}>{punti.map(p => <Cell key={p.mese} fill={(p.tassoMese ?? 0) < 0 ? COLORI.soglia : COLORI.entrate} opacity={p === attivo ? 1 : 0.6} />)}</Bar>
            : SERIE.map(([k, , c]) => <Area key={k} type="monotone" dataKey={k} stackId="1" stroke={c} strokeWidth={2} fill={c} fillOpacity={0.4} activeDot={false} isAnimationActive={false} />)}
          {tasso && <Line type="monotone" dataKey="tassoRisparmio12" stroke={COLORI.stima} strokeWidth={2.5} dot={false} activeDot={false} connectNulls isAnimationActive={false} />}
        </Grafico>
        <Legenda className="mt-3" voci={tasso ? [{ nome: 'Mese', colore: COLORI.entrate }, { nome: 'Media 12 mesi', colore: COLORI.stima }] : [...SERIE].reverse().map(([, nome, colore]) => ({ nome, colore }))} />
        {tasso && <p className="mt-3 text-xs text-ink-soft">La parte delle entrate che non spendi.{annoFa !== null && ` Un anno fa la media era ${percentuale(annoFa, 1)}.`}</p>}
      </section>

      <Spiega>
        Sono cifre vere, nessuna stima. I conti partono da {euroEsatto(storico.liquiditaPartenza)} e ogni mese si muovono di entrate meno spese meno investiti, più le rate messe da parte.
        L'ultimo punto è il saldo di oggi: se fa un salto, nei mesi passati ci sono movimenti non registrati. Il fondo pensione resta sempre a parte.
      </Spiega>
    </>
  );
}
