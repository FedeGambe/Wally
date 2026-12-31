import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Area, CartesianGrid, Line, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import { ASSE_X, ASSE_Y, COLORI, GRIGLIA, Grafico, Legenda, TramaStima, euroStima, trama, type VoceLegenda } from '../previsioni/comune';
import type { Stima } from '../../lib/previsioniService';
import { CARD_TELEFONO, CifreEroe, EROE } from './comuni';

/** Pezzi comuni delle quattro schede di Previsioni da telefono. */

export const numero = (v: number, min = 0, max = min) => v.toLocaleString('it-IT', { minimumFractionDigits: min, maximumFractionDigits: max, useGrouping: true });
export const stimaEuro = (v: number) => `~\u00A0${euroStima(v)}`;
export const traEuro = (s: Pick<Stima, 'basso' | 'alto'>) => `tra ${euroStima(s.basso)} e ${euroStima(s.alto)}`;
/** Nota piccola sotto una cifra della card piena. */
export const Sotto = ({ children }: { children: React.ReactNode }) => <span className="block mt-1.5 text-xs font-medium font-sans leading-snug">{children}</span>;

/** Card piena in cima: la risposta della scheda, la sua fascia e le altre cifre a due a due. */
export function EroeStima({ titolo, valore, sotto, cifre, children, tinta = 'previsioni' }: {
  titolo: string; valore: React.ReactNode; sotto: React.ReactNode; cifre?: [string, React.ReactNode][]; children?: React.ReactNode; tinta?: 'previsioni' | 'consumi';
}) {
  return (
    <section className={`rounded-3xl border p-5 text-white light:text-ink ${EROE[tinta]}`}>
      <h2 className="text-base font-bold font-display">{titolo}</h2>
      <div className="mt-2 text-4xl max-[374px]:text-3xl font-black font-display leading-none tabular-nums">{valore}</div>
      <div className="mt-2.5 text-sm">{sotto}</div>
      {children}
      {cifre && <CifreEroe conRighe voci={cifre} />}
    </section>
  );
}

/** La spiegazione del calcolo, chiusa. */
export function Spiega({ titolo = 'Come è calcolata', children }: { titolo?: string; children: React.ReactNode }) {
  return (
    <details className="group bg-white border border-hairline rounded-3xl shadow-sm px-5 text-left">
      <summary className="flex items-center justify-between min-h-13 text-sm font-semibold text-ink cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
        {titolo}<ChevronDown className="w-4 h-4 text-ink-soft transition-transform motion-reduce:transition-none group-open:rotate-180" />
      </summary>
      <p className="pb-4 text-sm text-ink-soft leading-relaxed">{children}</p>
    </details>
  );
}

export function SchedaVuota({ children }: { children: React.ReactNode }) {
  return <section className={CARD_TELEFONO}><p className="py-6 text-center text-sm text-ink-soft">{children}</p></section>;
}

/** Riga di un elenco: nome, spiegazione sotto e cifra a destra. */
export function Riga({ nome, sotto, valore }: { nome: string; sotto?: React.ReactNode; valore: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{nome}{sotto && <span className="block text-xs font-normal text-ink-soft">{sotto}</span>}</span>
      <span className="shrink-0 text-right text-sm font-semibold text-ink tabular-nums">{valore}</span>
    </li>
  );
}
export const ELENCO = 'mt-2 divide-y divide-hairline dark:divide-white/10';

export interface PuntoStima {
  x: string | number;
  vero?: number; centrale?: number; fascia?: [number, number]; interna?: [number, number];
  /** Riferimento grigio (mese prima, senza rendimenti) e soglia rossa. */
  sfondo?: number; soglia?: number;
}

/** Cifre vere piene, stima tratteggiata con la sua fascia. Toccando un punto se ne leggono le cifre nella riga sopra. */
export function GraficoStima<P extends PuntoStima>({ punti, colore = COLORI.stima, iniziale, scelto, onScegli, lettura, asseX, asseY, limite, legenda }: {
  punti: P[]; colore?: string; iniziale?: P['x']; scelto?: P['x'] | null; onScegli?: (x: P['x']) => void; lettura: (p: P) => React.ReactNode;
  asseX: (x: any) => string; asseY: (v: number) => string; limite?: { nome: string; valore: number }; legenda: VoceLegenda[];
}) {
  const [interno, setInterno] = useState<P['x'] | null>(null);
  const attivo = punti.find(p => p.x === (scelto ?? interno)) ?? punti.find(p => p.x === iniziale) ?? punti[punti.length - 1];
  if (!attivo) return null;
  const fermo = { dot: false, activeDot: false, isAnimationActive: false } as const;
  return (
    <>
      <p className="mt-3 min-h-10 text-sm text-ink-soft tabular-nums [&_strong]:text-ink dark:[&_strong]:text-slate-100" aria-live="polite">{lettura(attivo)}</p>
      <Grafico className="h-56 mt-2" classeGrafico="cursor-pointer" data={punti} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}
        onClick={(e: any) => { const p = punti[Number(e?.activeTooltipIndex)]; if (p) (onScegli ?? setInterno)(p.x); }}>
        <defs><TramaStima colore={COLORI.fascia} /></defs>
        <CartesianGrid {...GRIGLIA} />
        <XAxis {...ASSE_X} dataKey="x" tickFormatter={asseX} minTickGap={20} />
        <YAxis {...ASSE_Y} width={52} tickFormatter={asseY} />
        {/* Le cifre stanno nella riga sopra; il suggerimento serve solo a Recharts per sapere quale punto si tocca. */}
        <Tooltip cursor={false} content={() => null} />
        <ReferenceLine x={attivo.x} stroke="#94a3b8" strokeOpacity={0.7} />
        <Area type="monotone" dataKey="fascia" stroke="none" fill={trama(COLORI.fascia)} fillOpacity={0.4} {...fermo} />
        <Area type="monotone" dataKey="interna" stroke="none" fill={trama(COLORI.fascia)} fillOpacity={0.5} {...fermo} />
        <Line type="monotone" dataKey="sfondo" stroke={COLORI.neutro} strokeWidth={1.5} {...fermo} />
        <Line type="stepAfter" dataKey="soglia" stroke={COLORI.soglia} strokeWidth={2} strokeDasharray="3 3" {...fermo} />
        {limite && <ReferenceLine y={limite.valore} stroke={COLORI.fondoPensione} strokeDasharray="4 4" ifOverflow="extendDomain"
          label={{ value: limite.nome, position: 'insideBottomRight', fontSize: 11, fill: `color-mix(in srgb, ${COLORI.fondoPensione}, var(--asse-colorato-mix))` }} />}
        <Line type="monotone" dataKey="centrale" stroke={COLORI.stima} strokeWidth={2.5} strokeDasharray="6 4" {...fermo} />
        <Area type="monotone" dataKey="vero" stroke={colore} strokeWidth={2.5} fill={colore} fillOpacity={0.12} {...fermo} />
      </Grafico>
      <Legenda className="mt-3" voci={legenda} />
    </>
  );
}
export const VOCI_STIMA: VoceLegenda[] = [{ nome: 'Stima', colore: COLORI.stima, forma: 'tratteggio' }, { nome: '8 volte su 10', colore: COLORI.fascia, forma: 'fascia' }];
