import React, { useMemo, useState } from 'react';
import { Area, Bar, CartesianGrid, Cell, Line, Tooltip, XAxis, YAxis } from 'recharts';
import CruscottoInspectorWidget from '../investimenti/CruscottoInspectorWidget';
import Segmentato from '../Segmentato';
import StatoVuoto from '../StatoVuoto';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Legenda, Suggerimento } from '../grafici/struttura';
import { parseMeseStringToMonthYear } from '../../hooks/useInvestimentiData';
import { toMeseCompatto } from '../../utils/date';
import { formatAxisCompact, formatEuro, formatPercent } from '../../utils/format';
import { mediaMobile12, riepilogoRendimenti } from '../../utils/rendimenti';
import { CARD_TELEFONO, CifreEroe, EROE, Titolo } from './comuni';
import { Esito, Guadagno, ImportoEsito, MenuPeriodo, Registro, coloreSegno, euroSegno, percSegno, ultimi, type Periodo } from './investimenti';

const BLU = '#38bdf8';
// Dal rosso (in basso) al verde, come il grafico da computer: colore e opacità dell'area sotto.
const SCALA = [[0, '7 207 150', 0.22], [50, '163 230 53', 0.16], [60, '251 191 36', 0.12], [75, '249 115 22', 0.08], [100, '187 27 27', 0.02]] as const;
const annoDi = (r: any) => parseMeseStringToMonthYear(r.mese)?.year ?? 0;
const num = (v: unknown) => Number(v) || 0;

/** Rendimenti da telefono. `righe`: i mesi con un portafoglio, in ordine; `scelto`: il mese scritto in alto. */
export default function RendimentiTelefono({ righe, scelto, onScegli }: { righe: any[]; scelto: any; onScegli: (mese: string) => void }) {
  const [girata, setGirata] = useState(false);
  const [unita, setUnita] = useState<'euro' | 'perc'>('euro');
  const [periodo, setPeriodo] = useState<Periodo>('12');
  const [periodoCrescita, setPeriodoCrescita] = useState<Periodo>('tutto');
  const [anno, setAnno] = useState('');

  const suffisso = unita === 'euro' ? 'Euro' : 'Perc';
  const campo = `rendimentoMensile${suffisso}`, campoTotale = `rendimentoCumulativo${suffisso}`;
  const punti = useMemo(() => {
    const media = mediaMobile12(righe, campo);
    return righe.map((r, i) => ({ ...r, etichetta: toMeseCompatto(r.mese), media: media[i] }));
  }, [righe, campo]);

  if (!righe.length) return <div className={CARD_TELEFONO}><StatoVuoto>Nei rendimenti non c'è ancora niente.</StatoVuoto></div>;

  const ultimo = righe[righe.length - 1];
  const riep = riepilogoRendimenti(righe);
  const annoUltimo = annoDi(ultimo);
  const somma = (campo: string) => righe.filter(r => annoDi(r) === annoUltimo).reduce((s, r) => s + num(r[campo]), 0);
  const conMese = (r: any) => <><Guadagno v={num(r.rendimentoMensileEuro)} /><span className="flex items-center gap-1.5 mt-1.5 text-xs font-medium font-sans whitespace-nowrap">{toMeseCompatto(r.mese)} <Esito perc={r.rendimentoMensilePerc} /></span></>;

  const mostrati = ultimi(punti, periodo);
  const crescita = ultimi(punti, periodoCrescita);
  const indice = righe.findIndex(r => r.mese === scelto?.mese);
  const nelGrafico = mostrati.find(r => r.mese === scelto?.mese);
  const asse = (dati: any[], k: string) => {
    const massimo = dati.reduce((m, r) => Math.max(m, Math.abs(num(r[k]))), 0);
    return (v: number) => (unita === 'euro' ? formatAxisCompact(v, massimo) : `${v.toLocaleString('it-IT')}%`);
  };
  const cifra = (v: number) => (unita === 'euro' ? euroSegno(v) : percSegno(v));

  const anni = [...new Set(righe.map(annoDi))].sort((a, b) => b - a).map(String);
  const annoScelto = anni.includes(anno) ? anno : anni[0];

  // Le due facce della card; quella nascosta è `inert`, così non prende tocchi né lettore di schermo.
  const faccia = 'col-start-1 row-start-1 min-w-0 rounded-3xl border p-5 pb-14 backface-hidden transition-[visibility] duration-0 delay-250 motion-reduce:delay-0';
  const gira = 'absolute bottom-1.5 inset-x-5 min-h-11 text-center text-sm font-semibold cursor-pointer';

  return (
    <div className="space-y-4 text-left">
      <div className="perspective-distant">
        <div className={`grid transform-3d transition-transform duration-500 motion-reduce:transition-none ${girata ? 'rotate-y-180' : ''}`}>
          <section inert={girata} onClick={() => setGirata(true)} className={`${faccia} relative cursor-pointer text-white light:text-ink ${EROE.investimenti} ${girata ? 'invisible' : ''}`}>
            <h2 className="text-base font-bold font-display">Guadagno totale</h2>
            <div className="mt-2 text-4xl font-black font-display leading-none tabular-nums"><Guadagno v={num(ultimo.rendimentoCumulativoEuro)} /></div>
            <div className="mt-2.5 text-sm"><Esito perc={ultimo.rendimentoCumulativoPerc} /> su <span className="tabular-nums">{formatEuro(ultimo.importoInvestitoCumulato)}</span> versati</div>
            <CifreEroe conRighe voci={[
              ['Media al mese', <Guadagno v={riep.mediaEuro} />],
              ['Media al mese in %', percSegno(riep.mediaPerc)],
              ['Mese migliore', conMese(riep.migliore)],
              ['Mese peggiore', conMese(riep.peggiore)],
              ['Mesi in guadagno', `${riep.positivi} su ${righe.length}`],
              [`Nel ${annoUltimo}`, <><Guadagno v={somma('rendimentoMensileEuro')} /><span className="block mt-1.5"><Esito perc={somma('rendimentoMensilePerc')} /></span></>],
            ]} />
            <button type="button" className={gira}>Vedi il mese selezionato</button>
          </section>
          <section inert={!girata} className={`${faccia} rotate-y-180 fondo-sidebar bordo-sidebar relative overflow-hidden isolate bg-canvas border-hairline ${girata ? '' : 'invisible'}`}>
            <CruscottoInspectorWidget record={scelto} formatEuro={formatEuro} formatPercent={v => formatPercent(v, { signed: true })} frecce={{
              prima: indice > 0 ? () => onScegli(righe[indice - 1].mese) : undefined,
              dopo: indice >= 0 && indice < righe.length - 1 ? () => onScegli(righe[indice + 1].mese) : undefined,
            }} />
            <button type="button" onClick={() => setGirata(false)} className={`${gira} text-ink`}>Torna al totale</button>
          </section>
        </div>
      </div>

      <section className={CARD_TELEFONO}>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h2 className="text-base font-bold font-display text-ink whitespace-nowrap">Mese per mese</h2>
          <span className="flex gap-1.5">
          <Segmentato accento="sky" etichetta="Unità" attiva={unita} onChange={setUnita} voci={[['euro', 'In €'], ['perc', 'In %']]} />
          <MenuPeriodo valore={periodo} onChange={setPeriodo} />
          </span>
        </div>
        <p className="mt-3 text-sm text-ink-soft" aria-live="polite">
          {nelGrafico
            ? <><span className="capitalize">{nelGrafico.etichetta}</span>: <strong className={coloreSegno(num(nelGrafico.rendimentoMensileEuro))}>{euroSegno(num(nelGrafico.rendimentoMensileEuro))}</strong>, {percSegno(num(nelGrafico.rendimentoMensilePerc))}
              {nelGrafico.media != null && <span className="block text-xs">Media 12 mesi: <strong className="text-sky-700 dark:text-sky-400">{cifra(nelGrafico.media)}</strong></span>}</>
            : 'Tocca una barra per scegliere il mese.'}
        </p>
        <Grafico className="h-56 mt-3" classeGrafico="cursor-pointer" data={mostrati} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
          onClick={(e: any) => { const r = mostrati[Number(e?.activeTooltipIndex)]; if (r) onScegli(r.mese); }}>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="etichetta" minTickGap={16} />
          <YAxis {...ASSE_Y} width={52} tickFormatter={asse(mostrati, campo)} />
          {/* Le cifre stanno nella riga sopra; il suggerimento serve solo a Recharts per sapere quale mese si tocca. */}
          <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)' }} content={() => null} />
          <Bar dataKey={campo} radius={[4, 4, 0, 0]} maxBarSize={26}>
            {mostrati.map(r => <Cell key={r.mese} fill={num(r[campo]) < 0 ? '#f43f5e' : '#10b981'} opacity={!nelGrafico || r === nelGrafico ? 1 : 0.6} />)}
          </Bar>
          <Line type="monotone" dataKey="media" stroke={BLU} strokeWidth={2.5} dot={false} activeDot={false} />
        </Grafico>
        <Legenda className="mt-3" voci={[{ nome: 'Guadagno', colore: '#10b981' }, { nome: 'Perdita', colore: '#f43f5e' }, { nome: 'Media 12 mesi', colore: BLU }]} />
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo destra={<MenuPeriodo valore={periodoCrescita} onChange={setPeriodoCrescita} />}>Come è cresciuto</Titolo>
        <Grafico className="h-56 mt-4" data={crescita} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <defs>
            {(['linea', 'area'] as const).map(id => (
              <linearGradient key={id} id={`crescita-${id}`} x1="0" y1="0" x2="0" y2="1">
                {SCALA.map(([punto, rgb, opacita]) => <stop key={punto} offset={`${punto}%`} stopColor={`rgb(${rgb})`} stopOpacity={id === 'area' ? opacita : 1} />)}
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="etichetta" minTickGap={16} />
          <YAxis {...ASSE_Y} width={52} tickFormatter={asse(crescita, campoTotale)} />
          <Tooltip content={({ active, payload }: any) => active && payload?.length
            ? <Suggerimento titolo={payload[0].payload.etichetta} righe={[{ nome: 'Guadagno totale', valore: euroSegno(num(payload[0].payload.rendimentoCumulativoEuro)) }, { nome: 'In %', valore: percSegno(num(payload[0].payload.rendimentoCumulativoPerc)) }]} /> : null} />
          <Area type="monotone" dataKey={campoTotale} stroke="url(#crescita-linea)" strokeWidth={3} fill="url(#crescita-area)" fillOpacity={1} dot={false} />
        </Grafico>
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo destra={<Segmentato accento="sky" etichetta="Anno" attiva={annoScelto} onChange={setAnno} voci={anni.map(a => [a, a] as const)} />}>Registro</Titolo>
        <Registro key={annoScelto} righe={righe.filter(r => String(annoDi(r)) === annoScelto).reverse().map(r => ({
          chiave: r.mese, titolo: toMeseCompatto(r.mese),
          importo: <ImportoEsito euro={num(r.rendimentoMensileEuro)} perc={num(r.rendimentoMensilePerc)} />,
          cifre: [
            ['Valore a fine mese', formatEuro(r.valoreAttualePortafoglio)],
            ['Versato nel mese', formatEuro(r.importoMensileInvestito || 0)],
            ['Versato in tutto', formatEuro(r.importoInvestitoCumulato)],
            ['Guadagno totale', euroSegno(num(r.rendimentoCumulativoEuro))],
            ['In percentuale', percSegno(num(r.rendimentoCumulativoPerc))],
          ],
        }))} />
      </section>
    </div>
  );
}
