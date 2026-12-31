import React, { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Bar, CartesianGrid, Rectangle, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import DropdownMenu from '../DropdownMenu';
import Segmentato from '../Segmentato';
import SelettorePeriodo from '../SelettorePeriodo';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Legenda, Suggerimento } from '../grafici/struttura';
import type { usePeriodoAnalisi } from '../../hooks/usePeriodoAnalisi';
import { formatAxisCompact, formatEuro } from '../../utils/format';
import { CARD_TELEFONO, Titolo } from './comuni';

/** Pezzi comuni delle due schede "Analisi periodo" da telefono (Uscite ed Entrate). */

interface MenuFiltro { nome: string; valore: string; opzioni: string[]; onScegli: (v: string) => void }

/** Periodo sempre in vista; gli altri filtri si aprono con "Filtri", che dice quanti sono attivi. */
export function FiltriPeriodo({ p, accent, menu, testo, onTesto, onAzzera }: {
  p: ReturnType<typeof usePeriodoAnalisi>; accent: 'orange' | 'emerald';
  menu: MenuFiltro[]; testo: string; onTesto: (v: string) => void; onAzzera: () => void;
}) {
  const [aperti, setAperti] = useState(false);
  const attivi = menu.filter(m => m.valore).length + (testo ? 1 : 0);
  const pulsante = 'flex items-center gap-1.5 min-h-10 px-3 rounded-xl text-xs font-bold cursor-pointer';
  const tinta = accent === 'orange' ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
  return (
    <section aria-label="Periodo e filtri" className="bg-white border border-hairline rounded-3xl shadow-sm p-3">
      <div className="flex flex-wrap items-center gap-2">
        <SelettorePeriodo p={p} accent={accent} senzaNome />
        <span className="flex gap-1 ml-auto">
          <button type="button" onClick={() => setAperti(a => !a)} aria-expanded={aperti} className={`${pulsante} ${attivi ? tinta : 'bg-canvas dark:bg-slate-400/10 text-ink-soft'}`}>
            <SlidersHorizontal className="w-3.5 h-3.5" />Filtri{attivi > 0 && ` (${attivi})`}
          </button>
          {attivi > 0 && <button type="button" onClick={onAzzera} aria-label="Togli tutti i filtri" className={`${pulsante} ${tinta}`}><X className="w-4 h-4" /></button>}
        </span>
      </div>
      {aperti && (
        <div className="mt-3 space-y-2">
          {menu.map(m => (
            <DropdownMenu key={m.nome} fullWidth accent={accent} label={m.nome} value={m.valore || 'Tutte'} displayValue={m.valore || 'Tutte'}
              options={['Tutte', ...m.opzioni]} onSelect={v => m.onScegli(v === 'Tutte' ? '' : v)} />
          ))}
          <label className="relative block">
            <Search aria-hidden="true" className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="search" aria-label="Cerca nel periodo" placeholder="Cerca" value={testo} onChange={e => onTesto(e.target.value)}
              className="w-full min-h-11 bg-canvas dark:bg-slate-400/10 border border-hairline rounded-xl pl-10 pr-4 text-base text-ink focus:outline-hidden focus:ring-1 focus:ring-current" />
          </label>
        </div>
      )}
    </section>
  );
}

interface Punto { etichetta: string; totale: number }

/** Barre impilate mese per mese (o anno per anno); toccando un mese si leggono le cifre. */
export function AndamentoPeriodo<P extends Punto>({ punti, serie, media, accento, raggruppa, onRaggruppa, piuAnni, controlli }: {
  punti: P[]; serie: { nome: string; colore: string; valore: (p: P) => number }[]; media: number; accento: 'orange' | 'emerald';
  raggruppa: 'mese' | 'anno'; onRaggruppa: (r: 'mese' | 'anno') => void; piuAnni: boolean; controlli?: React.ReactNode;
}) {
  const perAnno = raggruppa === 'anno' && piuAnni;
  const usate = serie.filter(s => punti.some(p => s.valore(p) > 0));
  const massimo = punti.reduce((m, p) => Math.max(m, p.totale), 0);
  return (
    <section className={CARD_TELEFONO}>
      <Titolo destra={<span className="flex gap-1.5">
        {controlli}
        {piuAnni && <Segmentato accento={accento} etichetta="Raggruppa per" attiva={raggruppa} onChange={onRaggruppa} voci={[['mese', 'Mesi'], ['anno', 'Anni']]} />}
      </span>}>{perAnno ? 'Anno per anno' : 'Mese per mese'}</Titolo>
      <Grafico className="h-56 mt-4" data={punti} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
        <CartesianGrid {...GRIGLIA} />
        <XAxis {...ASSE_X} dataKey="etichetta" minTickGap={8} />
        <YAxis {...ASSE_Y} width={52} tickFormatter={(v: number) => formatAxisCompact(v, massimo)} />
        <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)' }} content={({ active, payload }: any) => {
          if (!active || !payload?.length) return null;
          const p: P = payload[0].payload;
          const righe = usate.filter(s => s.valore(p) > 0).map(s => ({ nome: s.nome, valore: formatEuro(s.valore(p)), colore: s.colore }));
          return <Suggerimento titolo={p.etichetta} righe={[...righe, { nome: 'Totale', valore: formatEuro(p.totale) }]} />;
        }} />
        {usate.map((s, i) => (
          <Bar key={s.nome} dataKey={s.valore as any} name={s.nome} stackId="s" fill={s.colore} maxBarSize={40}
            shape={(b: any) => <Rectangle {...b} radius={usate.slice(i + 1).some(x => x.valore(b.payload) > 0) ? 0 : [4, 4, 0, 0]} />} />
        ))}
        {!perAnno && media > 0 && <ReferenceLine y={media} stroke="#94a3b8" strokeDasharray="4 4" ifOverflow="extendDomain" />}
      </Grafico>
      <Legenda className="mt-3" voci={[...usate.map(s => ({ nome: s.nome, colore: s.colore })), ...(!perAnno && media > 0 ? [{ nome: 'Media al mese', colore: '#94a3b8', forma: 'tratteggio' as const }] : [])]} />
    </section>
  );
}
