import React, { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { Bar, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico } from '../grafici/struttura';
import SpeseFuoriNormaCard from './SpeseFuoriNormaCard';
import { useIsMobile } from '../../hooks/useIsMobile';
import { etichettaMese } from '../../hooks/usePeriodoAnalisi';
import type { useAnalisiUsciteData } from '../../hooks/useAnalisiUsciteData';
import { annoSuAnno } from '../../utils/analisiEntrate';
import { FiltriUscite, filtraUscite } from '../../utils/filtriUscite';
import { chiaveMeseTransazione, sopraAnnoPrima } from '../../utils/speseFuoriNorma';
import { formatAxisCompact, formatEuro, formatPercent } from '../../utils/format';

type Scheda = 'fuori' | 'anno' | 'macro';
const SCHEDE: Record<Scheda, string> = { fuori: 'Fuori dal normale', anno: 'Anno su anno', macro: 'Macro a confronto' };
const ARANCIO = '#ea580c';
const GRIGIO = '#94a3b8';

interface Props {
  d: ReturnType<typeof useAnalisiUsciteData>;
  onFiltra: (patch: Partial<FiltriUscite>) => void;
}

const conSegno = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${formatEuro(Math.abs(v))}`;
// Per le spese salire è male (rosso), scendere è bene (verde).
const coloreDelta = (v: number) => (v > 0 ? 'text-down' : v < 0 ? 'text-up' : 'text-ink-soft');

/**
 * Tre confronti con l'anno prima sugli ultimi mesi del periodo (al massimo 12):
 * categorie fuori dal normale, mese per mese, e macro categorie salite o scese.
 * L'altezza la decide il contenitore: il contenuto scorre.
 */
export default function UsciteApprofondimentiCard({ d, onFiltra }: Props) {
  const isMobile = useIsMobile();
  const [scheda, setScheda] = useState<Scheda>('fuori');
  const { filtri } = d;

  const da = Math.max(d.inizio, d.fine - 11);
  const intervallo = (a: number, b: number) => (a === b ? etichettaMese(a) : `${etichettaMese(a)} – ${etichettaMese(b)}`);
  const confrontabile = d.primoMese <= da - 12;

  const righe = filtraUscite(d.tutte, filtri).flatMap(t => {
    const k = chiaveMeseTransazione(t);
    return k === null ? [] : [{ k, categoria: t.macroCategoria || 'Altro', importo: Number(t.importo) || 0 }];
  });
  const a = annoSuAnno(righe, da, d.fine);
  // Stessi mesi dell'andamento: fino all'ultimo con spese.
  const ultimo = a.punti.length ? a.punti[a.punti.length - 1].k : d.fine;

  const perMacro = new Map<string, { ora: number; prima: number }>();
  righe.forEach(r => {
    const ora = r.k >= da && r.k <= ultimo;
    if (!ora && !(r.k >= da - 12 && r.k <= ultimo - 12)) return;
    const v = perMacro.get(r.categoria) ?? { ora: 0, prima: 0 };
    if (ora) v.ora += r.importo; else v.prima += r.importo;
    perMacro.set(r.categoria, v);
  });
  const macro = [...perMacro.entries()]
    .map(([nome, v]) => ({ nome, ...v, delta: v.ora - v.prima }))
    .sort((x, y) => y.delta - x.delta);

  let corpo: React.ReactNode;
  if (!confrontabile) {
    corpo = (
      <p className="text-xs text-ink-soft py-10 text-center border border-dashed border-hairline rounded-2xl">
        Confronto con l'anno prima non disponibile: non ci sono dati di {intervallo(da - 12, d.fine - 12)} per intero.
      </p>
    );
  } else if (scheda === 'fuori') {
    corpo = (
      <SpeseFuoriNormaCard
        incorporata
        spese={sopraAnnoPrima(filtraUscite(d.tutte, filtri, ['categoria']), da, ultimo)}
        periodo={intervallo(da, ultimo)}
        vuoto={`Niente fuori norma: nessuna categoria di ${intervallo(da, ultimo)} è molto sopra l'anno prima.`}
        categoriaScelta={filtri.categoria}
        onScegli={s => {
          const gia = filtri.categoria === s.categoria && filtri.macro === s.macroCategoria;
          onFiltra({ macro: gia ? '' : s.macroCategoria, categoria: gia ? '' : s.categoria });
        }}
      />
    );
  } else if (scheda === 'anno') {
    const max = a.punti.reduce((m, p) => Math.max(m, p.corrente, p.prima), 0);
    const punti = a.punti.map(p => ({ ...p, etichetta: etichettaMese(p.k) }));
    corpo = (
      <div>
        <p className="text-xs text-ink-soft mb-3">
          <strong className="text-ink">{formatEuro(a.corrente)}</strong> contro {formatEuro(a.prima)} un anno prima:{' '}
          <strong className={coloreDelta(a.differenza)}>
            {conSegno(a.differenza)}{a.percentuale === null ? '' : ` (${formatPercent(a.percentuale, { signed: true })})`}
          </strong>
        </p>
        <div className="flex items-center justify-center gap-2 mb-3">
          {[['Un anno prima', GRIGIO], ['Nel periodo', ARANCIO]].map(([nome, colore]) => (
            <span key={nome} className="text-2xs font-bold text-white px-2.5 py-1 rounded-lg" style={{ backgroundColor: colore }}>{nome}</span>
          ))}
        </div>
        <Grafico className="h-72" data={punti} margin={{ top: 10, right: 10, left: isMobile ? 0 : 10, bottom: 0 }}>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="etichetta" minTickGap={isMobile ? 8 : 4} />
          <YAxis {...ASSE_Y} width={isMobile ? 44 : 64}
            tickFormatter={v => isMobile ? formatAxisCompact(v, max) : `${Number(v).toLocaleString('it-IT')} €`} />
          <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)' }} formatter={v => formatEuro(Number(v))}
            contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 12, fontSize: 12 }} labelStyle={{ color: '#fff' }} itemStyle={{ color: '#fff' }} />
          <Bar dataKey="prima" name="Un anno prima" fill={GRIGIO} maxBarSize={22} radius={[4, 4, 0, 0]} />
          <Bar dataKey="corrente" name="Nel periodo" fill={ARANCIO} maxBarSize={22} radius={[4, 4, 0, 0]} />
        </Grafico>
      </div>
    );
  } else {
    corpo = (
      <ul className="space-y-1">
        {macro.map(m => (
          <li key={m.nome}>
            <button type="button" onClick={() => onFiltra({ macro: filtri.macro === m.nome ? '' : m.nome, categoria: '' })}
              aria-pressed={filtri.macro === m.nome}
              className={`w-full flex items-center gap-3 text-xs px-3 py-2 rounded-xl cursor-pointer ${filtri.macro === m.nome ? 'bg-orange-500/10' : 'hover:bg-canvas dark:hover:bg-[rgb(255_255_255/0.05)]'}`}>
              <span className="font-semibold text-ink truncate flex-1 text-left">{m.nome}</span>
              <span className="text-ink-soft tabular-nums whitespace-nowrap">{formatEuro(m.prima)} → {formatEuro(m.ora)}</span>
              <span className={`font-extrabold tabular-nums whitespace-nowrap w-24 text-right ${coloreDelta(m.delta)}`}>{conSegno(m.delta)}</span>
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left h-full min-h-0 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="font-bold text-ink font-display text-base flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-orange-600 shrink-0" />
            Confronto con l'anno prima
          </h2>
          <p className="text-xs text-ink-soft mt-1">{intervallo(da, ultimo)} contro {intervallo(da - 12, ultimo - 12)}</p>
        </div>
        <div role="group" aria-label="Approfondimento" className="flex bg-canvas p-1 rounded-xl gap-0.5 border border-hairline select-none max-w-full overflow-x-auto">
          {(Object.keys(SCHEDE) as Scheda[]).map(s => (
            <button key={s} type="button" onClick={() => setScheda(s)} aria-pressed={scheda === s}
              className={`text-3xs px-3 py-1.5 font-extrabold rounded-lg transition-all cursor-pointer whitespace-nowrap ${scheda === s ? 'bg-orange-600 text-white shadow-sm' : 'text-ink-soft hover:text-orange-600'}`}>
              {SCHEDE[s]}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1">{corpo}</div>
    </section>
  );
}
