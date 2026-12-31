import React from 'react';
import { ComposedChart, ResponsiveContainer } from 'recharts';

/**
 * Struttura comune di TUTTI i grafici cartesiani (linee, aree, barre) dell'app,
 * presa da quelli di Previsioni: contenitore, griglia, assi, pallini, legenda
 * e tooltip. Un grafico nuovo parte da qui e non ridefinisce niente di questo.
 *
 * - Griglia: solo linee orizzontali, tratteggiate e tenui (metà opacità).
 * - Linea di base (asse X): SOLIDA e unita, mai tratteggiata. È l'unica linea
 *   degli assi; l'asse Y non ha linea.
 * - Assi: testo 11 px grigio, senza tacche.
 * - Tooltip: riquadro scuro, nome nel colore della serie, cifra in bianco.
 */

/**
 * Riga di griglia che salta quella sul fondo: lì c'è la linea di base dell'asse X
 * (solida) e una riga tratteggiata sotto di lei traspare e sembra una base tratteggiata.
 */
const rigaGriglia = ({ offset, key, ...riga }: any) =>
  Math.abs(riga.y1 - (offset.top + offset.height)) < 1 ? <g key={key} /> : <line key={key} {...riga} />;

/** Griglia: linee orizzontali tratteggiate e tenui, senza la riga sul fondo. */
export const GRIGLIA = { strokeDasharray: '3 3', vertical: false, horizontal: rigaGriglia, stroke: 'var(--grafico-griglia)', strokeOpacity: 0.5 } as const;

export const ASSE = { stroke: 'var(--grafico-testo)', fontSize: 11, tickLine: false, axisLine: false } as const;

/** Asse X: la linea di base è piena (nessun dasharray). */
export const ASSE_X = { ...ASSE, axisLine: { stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '0' } } as const;

/** Asse Y: solo i valori, senza linea. */
export const ASSE_Y = ASSE;

/** Pallino dei punti mensili veri: bianco con il bordo del colore della serie. */
export const pallino = (colore: string) => ({ r: 3, fill: '#fff', stroke: colore, strokeWidth: 1.5 });

/** Margini di default dei grafici. */
export const MARGINI = { top: 10, right: 10, left: 0, bottom: 0 } as const;

/** Stile scuro per i tooltip fatti con `contentStyle` di Recharts. */
export const TOOLTIP_STILE = { background: '#1e293b', border: 'none', borderRadius: 16, color: '#fff', fontSize: 12 } as const;

/**
 * Recharts rimanda il movimento al fotogramma dopo: col dito, movimento e clic arrivano insieme
 * e il clic sceglierebbe il punto toccato la volta prima. Qui il movimento è letto subito.
 */
const SENZA_ATTESA: [] = [];

/**
 * Contenitore del grafico: altezza fissa, ResponsiveContainer e margini.
 * Gli assi, la griglia e le serie restano figli diretti (Recharts li cerca lì):
 * usare `{...GRIGLIA}`, `{...ASSE_X}` e `{...ASSE_Y}`.
 */
export function Grafico({ children, className = 'h-72', classeGrafico, margin = MARGINI, ...resto }: {
  children: React.ReactNode; className?: string; classeGrafico?: string; margin?: { top?: number; right?: number; left?: number; bottom?: number };
} & Record<string, any>) {
  return (
    <div className={className}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart margin={margin} className={classeGrafico} throttledEvents={SENZA_ATTESA} {...resto}>{children}</ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Tooltip dei grafici: riquadro scuro come nella Home, nome nel colore della serie e cifra in bianco. */
export function Suggerimento({ titolo, righe }: { titolo: string; righe: { nome: string; valore: string; colore?: string }[] }) {
  return (
    <div style={{ background: '#1e293b', borderRadius: 16, color: '#fff', fontSize: 12, padding: '10px 14px' }} className="shadow-lg">
      <div className="font-bold capitalize" style={{ marginBottom: 6 }}>{titolo}</div>
      {righe.map((r, i) => (
        <div key={r.nome} className="flex items-center justify-between gap-4" style={{ marginTop: i > 0 ? 4 : 0 }}>
          <span className="font-bold" style={{ color: r.colore ?? '#cbd5e1' }}>{r.nome}</span>
          <span className="text-white font-mono">{r.valore}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Trama di ciò che è stimato: righe con l'inclinazione delle barre del logo (8 ogni 13, circa 31,7°).
 * Tinta piena = dato vero, trama = previsione. Va dentro i <defs> del grafico; l'area usa `trama(colore)`.
 */
const idTrama = (colore: string) => `trama-${colore.slice(1)}`;
export const trama = (colore: string) => `url(#${idTrama(colore)})`;
export function TramaStima({ colore }: { colore: string }) {
  return (
    <pattern id={idTrama(colore)} width={13} height={8} patternUnits="userSpaceOnUse">
      <rect width={13} height={8} fill={colore} fillOpacity={0.25} />
      <path d="M-13,0 L13,16 M0,0 L13,8 M0,-8 L26,8" stroke={colore} strokeWidth={2} fill="none" />
    </pattern>
  );
}

export type VoceLegenda = { nome: string; colore: string; forma?: 'punto' | 'tratteggio' | 'puntini' | 'fascia'; opacita?: number };

/** Legenda sopra i grafici, come in Uscite: pallino (o trattino) colorato e nome. */
export function Legenda({ voci, className = '' }: { voci: VoceLegenda[]; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 ${className}`}>
      {voci.map(v => (
        <span key={v.nome} className="flex items-center gap-1.5 text-ink-soft" style={{ fontSize: 11, fontWeight: 600 }}>
          {v.forma === 'tratteggio' || v.forma === 'puntini' ? (
            <span className={`w-4 border-t-2 ${v.forma === 'tratteggio' ? 'border-dashed' : 'border-dotted'}`} style={{ borderColor: v.colore }} />
          ) : v.forma === 'fascia' ? (
            <span className="w-4 h-3 rounded-sm" style={{ opacity: v.opacita ?? 0.6,
              background: `repeating-linear-gradient(31.7deg, ${v.colore} 0 1.5px, color-mix(in srgb, ${v.colore} 25%, transparent) 1.5px 5px)` }} />
          ) : (
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: v.colore }} />
          )}
          {v.nome}
        </span>
      ))}
    </div>
  );
}
