import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Area, Bar, CartesianGrid, Cell, Line, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import DropdownMenu from '../DropdownMenu';
import EuroAmount from '../EuroAmount';
import Segmentato from '../Segmentato';
import SelettorePeriodo from '../SelettorePeriodo';
import { fmtNum, monthAxisProps } from '../consumi/ConsumiChartHelpers';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Legenda, type VoceLegenda } from '../grafici/struttura';
import type { RecordConsumo, useAnalisiConsumiData } from '../../hooks/useAnalisiConsumiData';
import { vociScomposizione, type useAnalisiConsumiPeriodo } from '../../hooks/useAnalisiConsumiPeriodo';
import type { EsitoSettimana } from '../../utils/esitoSettimanale';
import { formatEuro, formatPercent } from '../../utils/format';
import { CARD_TELEFONO, CifreEroe, EROE, Titolo } from './comuni';
import { Registro, euroSegno } from './investimenti';
import { SchedaVuota, Sotto, Spiega, numero } from './previsioni';

/** Le due schede di Consumi da telefono: la settimana scelta e l'analisi di un periodo. */

const ROSA = '#e11d48', AMBRA = '#f59e0b', VERDE = '#10b981', ROSSO = '#f43f5e', GRIGIO = '#94a3b8';
const EROE_CONSUMI = `rounded-3xl border p-5 text-white light:text-ink ${EROE.consumi}`;
const CIFRA = 'mt-3 text-4xl max-[374px]:text-3xl font-black font-display leading-none tabular-nums';

/** I menu sulla card rosa: rosa su rosso non si leggerebbe. */
const MENU_CHIARO = 'dark:[&_button_*]:text-white!';

/** Differenza in percentuale da `prima`. Sulla card rosa il rosso ha il fondo quasi nero, altrimenti si perderebbe. */
function Scarto({ ora, prima, suBene }: { ora: number; prima?: number; suBene: boolean }) {
  if (!prima || !ora) return null;
  const v = (ora / prima - 1) * 100;
  return (
    <span className={`inline-block align-middle rounded-md px-1.5 py-1 text-xs font-bold font-sans leading-none whitespace-nowrap ${(v >= 0) === suBene
      ? 'bg-emerald-800 text-emerald-100 light:bg-emerald-200 light:text-emerald-900' : 'bg-[#2a0410] text-rose-200 light:bg-rose-200 light:text-rose-900'}`}>
      {v < 0 ? '↓' : '↑'} {formatPercent(Math.abs(v))}
    </span>
  );
}

/** Grafico con la riga di lettura sopra: toccando un punto se ne leggono le cifre. */
function GraficoTocco({ punti, x, attivo, onScegli, lettura, asseX, asseY, stretto, riferimento, legenda, children }: {
  punti: any[]; x: string; attivo?: string; onScegli: (p: any) => void; lettura: React.ReactNode; asseX: Record<string, any>; asseY: (v: number) => string;
  /** Scala attorno ai valori invece che da zero (km al litro, prezzo). */
  stretto: boolean; riferimento?: { nome: string; valore: number }; legenda: VoceLegenda[]; children: React.ReactNode;
}) {
  return (
    <>
      <p className="mt-3 min-h-10 text-sm text-ink-soft tabular-nums [&_strong]:text-ink dark:[&_strong]:text-slate-100" aria-live="polite">{lettura}</p>
      <Grafico className="h-56 mt-2" classeGrafico="cursor-pointer" data={punti} margin={{ top: 8, right: 18, left: 0, bottom: 0 }}
        onClick={(e: any) => { const p = punti[Number(e?.activeTooltipIndex)]; if (p) onScegli(p); }}>
        <CartesianGrid {...GRIGLIA} />
        <XAxis {...ASSE_X} dataKey={x} {...asseX} />
        <YAxis {...ASSE_Y} width={52} domain={stretto ? ['auto', 'auto'] : undefined} tickFormatter={asseY} />
        {/* Le cifre stanno nella riga sopra; il suggerimento serve solo a Recharts per sapere quale punto si tocca. */}
        <Tooltip cursor={false} content={() => null} />
        {children}
        {attivo && <ReferenceLine x={attivo} stroke={GRIGIO} strokeOpacity={0.7} />}
        {riferimento && riferimento.valore > 0 && <ReferenceLine y={riferimento.valore} stroke={GRIGIO} strokeDasharray="4 4" ifOverflow="extendDomain"
          label={{ value: riferimento.nome, position: 'insideBottomRight', fontSize: 11, fill: 'var(--grafico-testo)' }} />}
      </Grafico>
      {legenda.length > 0 && <Legenda className="mt-3" voci={legenda} />}
    </>
  );
}
const FERMO = { dot: false, activeDot: false, isAnimationActive: false } as const;

const COLORE_ESITO: Record<EsitoSettimana, string> = {
  Migliore: '#047857', Ottima: '#047857', Buona: '#15803d', 'Nella media': '#4d7c0f', 'Non buona': '#b45309', Scarsa: '#c2410c', Peggiore: '#b91c1c',
};

const kmLitro = (v: number) => `${fmtNum(v, 1)} km/l`;
type Campo = 'kmAlLitro' | 'euroPer100Km' | 'kmEffettuati' | 'prezzoAlLitro' | 'costoExtra' | 'kmPersi';
/** Cosa disegnare: nome nel menu, come scrivere la cifra, colore. */
const COSE: Record<Campo, { nome: string; cifra: (v: number) => string; colore: string; media4?: 'kmAlLitroMedia4' | 'euroPer100KmMedia4' }> = {
  kmAlLitro: { nome: 'Km al litro', cifra: kmLitro, colore: VERDE, media4: 'kmAlLitroMedia4' },
  euroPer100Km: { nome: 'Costo per 100 km', cifra: formatEuro, colore: AMBRA, media4: 'euroPer100KmMedia4' },
  kmEffettuati: { nome: 'Km percorsi', cifra: v => `${fmtNum(v, 1)} km`, colore: ROSA },
  prezzoAlLitro: { nome: 'Prezzo al litro', cifra: v => `${fmtNum(v, 3)} €/l`, colore: AMBRA },
  costoExtra: { nome: 'Speso in più o in meno', cifra: formatEuro, colore: ROSSO },
  kmPersi: { nome: 'Km persi o guadagnati', cifra: v => `${fmtNum(v, 1)} km`, colore: ROSSO },
};

export function ConsumiSettimanaTelefono({ d }: { d: ReturnType<typeof useAnalisiConsumiData> }) {
  const [cosa, setCosa] = useState<Campo>('kmAlLitro');
  const { consumiRecords: tutte, selectedWeek: w, setSelectedWeekState: scegli, stats, previousWeek } = d;
  if (!tutte.length) return <SchedaVuota>Nessun rifornimento registrato.</SchedaVuota>;

  const indice = tutte.findIndex(r => r.settimana === w.settimana);
  const solito = stats.kmAlLitro.median;
  const { cifra, colore, media4 } = COSE[cosa];
  // Le ultime due voci sono scarti dal solito: sopra lo zero peggio (rosso), sotto meglio (verde).
  const segno = cosa === 'costoExtra' || cosa === 'kmPersi';
  const euro = cosa === 'costoExtra';
  const ogni100 = segno && d.extraMode === 'perKm';
  const valore = w[cosa] * (ogni100 ? (w.kmEffettuati > 0 ? 100 / w.kmEffettuati : 0) : 1);
  const punti: RecordConsumo[] = segno ? d.extraChartData : d.chartData;
  const barre = segno || cosa === 'kmEffettuati';
  const freccia = 'flex items-center justify-center w-11 h-11 shrink-0 rounded-xl cursor-pointer disabled:opacity-35 disabled:cursor-default';
  const parola = !segno ? '' : valore > 0 ? (euro ? 'spesi in più' : 'persi') : valore < 0 ? (euro ? 'risparmiati' : 'guadagnati') : '';

  return (
    <div className="space-y-4 text-left">
      <section className={EROE_CONSUMI}>
        <h2 className="sr-only">Settimana {w.settimana}</h2>
        <div className={`flex flex-wrap items-center gap-y-2 ${MENU_CHIARO}`}>
          <button type="button" aria-label="Settimana prima" disabled={indice <= 0} onClick={() => scegli(tutte[indice - 1])} className={`${freccia} -ml-3`}><ChevronLeft className="w-5 h-5" /></button>
          <DropdownMenu label="Settimana" ariaLabel={`Settimana: ${w.settimana}`} hideLabel accent="rose" value={w.settimana} displayValue={w.settimana}
            options={tutte.map(r => r.settimana).reverse()} onSelect={s => { const r = tutte.find(x => x.settimana === s); if (r) scegli(r); }} />
          <button type="button" aria-label="Settimana dopo" disabled={indice >= tutte.length - 1} onClick={() => scegli(tutte[indice + 1])} className={freccia}><ChevronRight className="w-5 h-5" /></button>
          <span className="ml-auto rounded-md px-2 py-1.5 text-xs font-bold leading-none whitespace-nowrap text-[#fff]" style={{ backgroundColor: COLORE_ESITO[w.esitoSettimana] }}>{w.esitoSettimana}</span>
        </div>
        <div className={CIFRA}>{fmtNum(w.kmAlLitro, 1)}<span className="text-lg font-semibold"> km al litro</span></div>
        <div className="mt-2.5 text-sm"><Scarto ora={w.kmAlLitro} prima={solito} suBene /> di solito ne fai {fmtNum(solito, 1)}</div>
        <CifreEroe conRighe voci={[
          ['Km percorsi', <>{fmtNum(w.kmEffettuati, 1)}{previousWeek && d.kmDelta !== null && <Sotto>{fmtNum(Math.abs(d.kmDelta), 1)} in {d.kmDelta >= 0 ? 'più' : 'meno'} della prima</Sotto>}</>],
          ['Speso', <><EuroAmount value={w.costo} /><Sotto>{fmtNum(w.quantitaLitri)} litri a {fmtNum(w.prezzoAlLitro, 3)} €</Sotto></>],
          ['Costo per 100 km', <><EuroAmount value={w.euroPer100Km} /><Sotto><Scarto ora={w.euroPer100Km} prima={stats.costo100.median} suBene={false} /></Sotto></>],
          ['Punteggio', <>{fmtNum(w.efficienzaPercentuale)}<span className="text-xs font-medium font-sans"> su 1</span></>],
          [w.costoExtra < 0 ? 'Risparmiati' : 'Spesi in più', <><EuroAmount value={Math.abs(w.costoExtra)} /><Sotto>dal tuo record {formatEuro(w.costoExtraRecord)}</Sotto></>],
          [w.kmPersi < 0 ? 'Km guadagnati' : 'Km persi', <>{fmtNum(Math.abs(w.kmPersi), 1)}<Sotto>dal tuo record {fmtNum(w.kmPersiRecord, 1)}</Sotto></>],
        ]} />
        {(w.bisettimanale || w.rifornimenti > 1) && (
          <div className="pt-3 text-sm border-t border-white/20 light:border-ink/10">
            {w.bisettimanale ? `Metà del pieno del ${w.data}, che copre 2 settimane.` : `${w.rifornimenti} rifornimenti, ultimo il ${w.data}.`}
          </div>
        )}
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo>Andamento</Titolo>
        <div className="flex flex-wrap gap-2 mt-3">
          <Segmentato accento="rose" etichetta="Cosa vedere" attiva={cosa} onChange={setCosa} voci={(Object.keys(COSE) as Campo[]).map(k => [k, COSE[k].nome] as const)} />
          <Segmentato accento="rose" etichetta="Periodo" attiva={d.chartRange} onChange={d.setChartRange} voci={[['12mesi', 'Ultimi 12 mesi'], ['storico', 'Tutto']]} />
          {segno && <Segmentato accento="rose" etichetta="Come" attiva={d.extraMode} onChange={d.setExtraMode} voci={[['accumulato', 'Totale'], ['perKm', 'Ogni 100 km']]} />}
        </div>
        <GraficoTocco punti={punti} x="settimana" attivo={punti.some(r => r.settimana === w.settimana) ? w.settimana : undefined}
          onScegli={p => { const r = tutte.find(x => x.settimana === p.settimana); if (r) scegli(r); }}
          asseX={monthAxisProps(punti, true)} stretto={!barre}
          asseY={v => (cosa === 'euroPer100Km' || euro ? `${fmtNum(v, 1)}\u00A0€` : fmtNum(v))}
          riferimento={media4 && { nome: 'di solito', valore: cosa === 'kmAlLitro' ? solito : stats.costo100.median }}
          lettura={<>{w.settimana}: <strong className={!segno || !valore ? '' : valore > 0 ? 'text-down!' : 'text-up!'}>{cifra(segno ? Math.abs(valore) : valore)}{ogni100 && ' ogni 100 km'}</strong> {parola}
            {media4 && w[media4] !== null && <span className="block text-xs">Media 4 settimane <strong>{cifra(w[media4]!)}</strong>{cosa === 'kmAlLitro' && w.kmAlLitroAuto !== null && <>, computer di bordo <strong>{kmLitro(w.kmAlLitroAuto)}</strong></>}</span>}</>}
          legenda={media4 ? [{ nome: 'Media 4 settimane', colore }, { nome: 'Settimana', colore: `color-mix(in srgb, ${colore} 50%, transparent)` }, ...(cosa === 'kmAlLitro' ? [{ nome: 'Computer di bordo', colore: GRIGIO, forma: 'tratteggio' as const }] : [])]
            : segno ? [{ nome: euro ? 'Spesi in più' : 'Persi', colore: ROSSO }, { nome: euro ? 'Risparmiati' : 'Guadagnati', colore: VERDE }] : []}>
          {segno && <ReferenceLine y={0} stroke={GRIGIO} />}
          {barre
            ? <Bar key={cosa} dataKey={cosa} radius={[3, 3, 0, 0]} maxBarSize={20} isAnimationActive={false}>
                {punti.map(r => <Cell key={r.settimana} fill={segno && r[cosa] < 0 ? VERDE : colore} opacity={r.settimana === w.settimana ? 1 : 0.7} />)}
              </Bar>
            : <Area key={cosa} type="monotone" dataKey={cosa} stroke={colore} strokeOpacity={media4 ? 0.45 : 1} strokeWidth={media4 ? 1.5 : 2.5} fill={colore} fillOpacity={0.1} {...FERMO} />}
          {cosa === 'kmAlLitro' && <Line type="monotone" dataKey="kmAlLitroAuto" stroke={GRIGIO} strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="4 4" {...FERMO} />}
          {media4 && <Line type="monotone" dataKey={media4} stroke={colore} strokeWidth={2.5} connectNulls {...FERMO} />}
        </GraficoTocco>
      </section>

      <Spiega titolo="Come leggere i risultati">
        Il giudizio dice dove sta la settimana fra tutte le tue. "Di solito" è il tuo consumo tipico, {fmtNum(solito, 1)} km al litro: verde se fai meglio, rosso se fai peggio.
        "Dal tuo record" è quanto avresti risparmiato guidando come nella tua settimana migliore.
      </Spiega>
    </div>
  );
}

const VISTE = {
  spesa: { nome: 'Spesa', cifra: formatEuro },
  euroPer100Km: { nome: 'Costo per 100 km', cifra: formatEuro },
  km: { nome: 'Km percorsi', cifra: (v: number) => `${numero(v)} km` },
};

export function ConsumiPeriodoTelefono({ d }: { d: ReturnType<typeof useAnalisiConsumiPeriodo> }) {
  const [vista, setVista] = useState<keyof typeof VISTE>('spesa');
  const [scelto, setScelto] = useState('');
  const { totali: t, alMese: m, precedente, scomposizione: s } = d;
  const prima = precedente?.alMese;
  const perAnno = d.raggruppa === 'anno' && d.piuAnni;
  const { cifra } = VISTE[vista];
  const media = vista === 'euroPer100Km' ? t.euroPer100Km : m[vista];
  const punto = d.andamento.find(p => p.etichetta === scelto) ?? d.andamento[d.andamento.length - 1];
  const nome = (e: string) => e.replace("'", '');
  const voci = s ? vociScomposizione(s) : [];
  const massimo = Math.max(0.01, ...voci.map(v => Math.abs(v.valore)));

  return (
    <div className="space-y-4 text-left">
      <section className={EROE_CONSUMI}>
        <h2 className="text-base font-bold font-display">Spesa carburante</h2>
        <div className={`flex flex-wrap items-center gap-2 mt-3 ${MENU_CHIARO}`}><SelettorePeriodo p={d} accent="rose" senzaNome /></div>
        <div className={CIFRA}><EuroAmount value={t.spesa} /></div>
        <div className="mt-2.5 text-sm"><span className="tabular-nums">{formatEuro(m.spesa)}</span> al mese <Scarto ora={m.spesa} prima={prima?.spesa} suBene={false} />
          {precedente && <><br />rispetto a {precedente.etichetta.replaceAll("'", '')}</>}</div>
        <CifreEroe conRighe voci={[
          ['Km percorsi', <>{numero(t.km)}<Sotto>{numero(m.km)} al mese{prima && prima.km > 0 && `, ${formatPercent((m.km / prima.km - 1) * 100, { signed: true })}`}</Sotto></>],
          ['Rifornimenti', <>{t.rifornimenti}{t.litri > 0 && <Sotto>{numero(t.litri, 0, 1)} litri a {fmtNum(t.prezzo, 3)} €</Sotto>}</>],
          ['Costo per 100 km', <><EuroAmount value={t.euroPer100Km} /><Sotto><Scarto ora={t.euroPer100Km} prima={prima?.euroPer100Km} suBene={false} /></Sotto></>],
          ['Km al litro', <>{fmtNum(t.kmAlLitro, 1)}<Sotto><Scarto ora={t.kmAlLitro} prima={prima?.kmAlLitro} suBene /></Sotto></>],
        ]} />
      </section>

      {t.rifornimenti === 0 ? <SchedaVuota>Nessun rifornimento nel periodo.</SchedaVuota> : (
        <section className={CARD_TELEFONO}>
          <Titolo>{perAnno ? 'Anno per anno' : 'Mese per mese'}</Titolo>
          <div className="flex flex-wrap gap-2 mt-3">
            <Segmentato accento="rose" etichetta="Cosa vedere" attiva={vista} onChange={setVista} voci={(Object.keys(VISTE) as (keyof typeof VISTE)[]).map(k => [k, VISTE[k].nome] as const)} />
            {d.piuAnni && <Segmentato accento="rose" etichetta="Raggruppa per" attiva={d.raggruppa} onChange={d.setRaggruppa} voci={[['mese', 'Mesi'], ['anno', 'Anni']]} />}
          </div>
          <GraficoTocco punti={d.andamento} x="etichetta" attivo={punto?.etichetta} onScegli={p => setScelto(p.etichetta)} asseX={{ tickFormatter: nome, minTickGap: 16 }}
            asseY={v => (vista === 'km' ? numero(v) : `${numero(v, 0, 1)}\u00A0€`)} stretto={vista === 'euroPer100Km'}
            riferimento={perAnno && vista !== 'euroPer100Km' ? undefined : { nome: 'media', valore: media }} legenda={[]}
            lettura={punto && <>{nome(punto.etichetta)}: <strong>{punto[vista] === null ? 'nessun pieno' : cifra(punto[vista]!)}</strong>
              {!(perAnno && vista !== 'euroPer100Km') && <span className="block text-xs">Media <strong>{cifra(media)}</strong></span>}</>}>
            {vista === 'euroPer100Km'
              ? <Line type="monotone" dataKey={vista} stroke={AMBRA} strokeWidth={2.5} connectNulls {...FERMO} dot={{ r: 3, fill: AMBRA, stroke: AMBRA }} />
              : <Bar key={vista} dataKey={vista} radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false}>
                  {d.andamento.map(p => <Cell key={p.etichetta} fill={ROSA} opacity={p === punto ? 1 : 0.7} />)}
                </Bar>}
          </GraficoTocco>
        </section>
      )}

      <section className={CARD_TELEFONO}>
        <Titolo>Perché la spesa è cambiata</Titolo>
        {s && precedente ? <>
          <p className="mt-1 text-sm text-ink-soft tabular-nums">Al mese <strong className={s.differenza > 0 ? 'text-down' : 'text-up'}>{euroSegno(s.differenza)}</strong> rispetto a {precedente.etichetta.replaceAll("'", '')}, quando spendevi {formatEuro(precedente.alMese.spesa)}.</p>
          <ul className="mt-4 space-y-4">
            {voci.map(v => (
              <li key={v.nome}>
                <span className="flex justify-between gap-3 text-sm font-semibold text-ink">{v.nome}<span className={`tabular-nums ${v.valore > 0 ? 'text-down' : 'text-up'}`}>{euroSegno(v.valore)}</span></span>
                <span className="block text-xs text-ink-soft first-letter:uppercase">{v.testo}</span>
                <span aria-hidden="true" className="block h-2 mt-1.5 rounded-full overflow-hidden bg-[rgb(148_163_184/0.18)]"><span className="block h-full rounded-full" style={{ width: `${Math.abs(v.valore) / massimo * 100}%`, backgroundColor: v.valore > 0 ? ROSA : VERDE }} /></span>
              </li>
            ))}
          </ul>
        </> : <p className="mt-2 text-sm text-ink-soft">Nessun rifornimento prima di questo periodo con cui confrontarlo.</p>}
      </section>

      {d.righe.length > 0 && (
        <section className={CARD_TELEFONO}>
          <Titolo>Rifornimenti</Titolo>
          <Registro key={`${d.inizio}-${d.fine}`} prime={5} nome="rifornimenti" classe="text-rose-700 dark:text-rose-300" righe={d.righe.map((r, i) => {
            const conKm = r.kmEffettuati > 0 && r.quantitaLitri > 0;
            return {
              chiave: `${r.date.getTime()}-${i}`, titolo: r.date.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }),
              sotto: `${fmtNum(r.quantitaLitri)} litri${r.kmEffettuati > 0 ? `, ${fmtNum(r.kmEffettuati, 0)} km` : ''}`, importo: formatEuro(r.costo),
              cifre: [
                ['Prezzo al litro', `${fmtNum(r.prezzoAlLitro || (r.quantitaLitri > 0 ? r.costo / r.quantitaLitri : 0), 3)} €`],
                ['Km al litro', conKm ? fmtNum(r.kmEffettuati / r.quantitaLitri, 1) : '—'],
                ['Costo per 100 km', conKm ? formatEuro(r.costo / r.kmEffettuati * 100) : '—'],
              ],
            };
          })} />
        </section>
      )}
    </div>
  );
}
