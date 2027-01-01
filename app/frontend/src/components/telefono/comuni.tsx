import React from 'react';
import { ChevronDown } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import { formatEuro, formatPercent } from '../../utils/format';

/** Pezzi comuni delle pagine da telefono (Uscite, Entrate, Patrimonio). Su computer le pagine hanno i loro componenti. */

export const CARD_TELEFONO = 'bg-white border border-hairline rounded-3xl shadow-sm p-5 text-left';
/** Card piena in cima alla pagina: scura nel tema scuro, in tinta unita (niente sfumatura) in quello chiaro, dove il testo tenue è più scuro per leggersi sul colore. */
export const EROE = {
  uscite: 'bg-linear-to-br from-orange-700 to-orange-900 border-orange-500/50 light:bg-none light:bg-orange-200 light:border-orange-400 light:[--color-ink-soft:#4b4b49]',
  entrate: 'bg-linear-to-br from-emerald-700 to-emerald-900 border-emerald-500/50 light:bg-none light:bg-emerald-200 light:border-emerald-400 light:[--color-ink-soft:#4b4b49]',
  previsioni: 'bg-linear-to-br from-violet-800 to-violet-950 border-violet-400/50 light:bg-none light:bg-violet-200 light:border-violet-400 light:[--color-ink-soft:#4b4b49]',
  consumi: 'bg-linear-to-br from-rose-800 to-rose-950 border-rose-400/50 light:bg-none light:bg-rose-200 light:border-rose-400 light:[--color-ink-soft:#4b4b49]',
  investimenti: 'bg-linear-to-br from-sky-800 to-sky-950 border-sky-500/50 light:bg-none light:bg-sky-200 light:border-sky-400 light:[--color-ink-soft:#4b4b49]',
};

/** Tinta (grafici, tema chiaro) e versione piena, su cui il testo bianco si legge a 4,5:1 (tema scuro). */
export const COLORI_BARRE = [
  ['#3b82f6', '#2563eb'], ['#f59e0b', '#b45309'], ['#10b981', '#047857'], ['#ec4899', '#db2777'],
  ['#8b5cf6', '#7c3aed'], ['#ef4444', '#dc2626'], ['#14b8a6', '#0f766e'], ['#06b6d4', '#0e7490'],
  ['#84cc16', '#4d7c0f'], ['#f97316', '#c2410c'], ['#94a3b8', '#475569'], ['#d946ef', '#c026d3'],
] as const;

export function Titolo({ children, destra }: { children: React.ReactNode; destra?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-base font-bold font-display text-ink">{children}</h2>
      {destra}
    </div>
  );
}

/** Rettangolino con freccia e percentuale rispetto a `prima`. `suBene`: salire è una buona notizia (entrate);
 *  sta sulla card verde, quindi nel tema scuro il fondo è chiaro, altrimenti il verde si perderebbe. */
export function Variazione({ ora, prima, suBene = false }: { ora: number; prima?: number; suBene?: boolean }) {
  if (!prima) return null;
  const perc = ((ora - prima) / Math.abs(prima)) * 100;
  const colore = perc === 0
    ? 'bg-slate-500/20 text-ink'
    : suBene ? (perc > 0 ? 'bg-emerald-100 text-emerald-800 light:bg-emerald-800 light:text-emerald-50' : 'bg-rose-100 text-rose-800')
    : perc < 0 ? 'bg-emerald-800 text-emerald-100 light:bg-emerald-100 light:text-emerald-800' : 'bg-rose-800 text-rose-100 light:bg-rose-100 light:text-rose-800';
  return (
    <span className={`inline-block align-middle rounded-md px-1.5 py-1 text-xs font-bold leading-none whitespace-nowrap ${colore}`}>
      {perc === 0 ? '=' : perc > 0 ? '↑' : '↓'} {formatPercent(Math.abs(perc))}
    </span>
  );
}

/** Quanto si è speso della soglia. La scala arriva a "soglia + 5 punti", così la tacca non sta appiccicata al bordo. */
export function BarraSoglia({ percentuale, soglia, classe, fondo }: { percentuale: number; soglia: number; classe: string; fondo: string }) {
  const scala = soglia + 5;
  return (
    <span aria-hidden="true" className={`relative block h-2 rounded-full overflow-hidden ${fondo}`}>
      <span className={`block h-full rounded-full bg-linear-to-r ${classe}`} style={{ width: `${Math.min(100, Math.max(0, percentuale / scala * 100))}%` }} />
      <span className="absolute inset-y-0 w-0.5 bg-white/70 light:bg-slate-500" style={{ left: `${soglia / scala * 100}%` }} />
    </span>
  );
}

/** Riga con nome e importo scritti dentro la barra; sotto, se c'è, una linea lunga quanto la spesa tipica. */
export function BarraPiena({ nome, valore, scala, colore, solito, quota }: {
  nome: string; valore: number; scala: number; colore: readonly [string, string]; solito?: number | null; quota?: number;
}) {
  const stile = { '--colore': colore[0], '--pieno': colore[1] } as React.CSSProperties;
  return (
    <>
      {/* Piena nel tema scuro; in chiaro in tinta tenue, perché il testo scuro ci sta sopra e può uscirne. */}
      <span className="relative flex items-center justify-between gap-3 h-10 px-3 rounded-xl overflow-hidden bg-canvas">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 rounded-xl bg-(--colore) opacity-35 dark:bg-(--pieno) dark:opacity-100"
          style={{ width: `${(valore / scala) * 100}%`, ...stile }} />
        <span className="relative min-w-0 truncate text-sm font-semibold text-ink">{nome}</span>
        <span className="relative shrink-0 text-sm font-bold text-ink tabular-nums">
          {formatEuro(valore)}
          {quota !== undefined && <span className="ml-1.5 text-xs font-medium">{formatPercent(quota)}</span>}
        </span>
      </span>
      {!!solito && (
        <>
          {/* Il colore della barra, più chiaro; sul bianco resta pieno, altrimenti non si vedrebbe. */}
          <span aria-hidden="true" className="block mt-1 h-[3px] rounded-full bg-(--colore) dark:bg-[color-mix(in_srgb,var(--colore)_60%,white)]"
            style={{ width: `${(solito / scala) * 100}%`, ...stile }} />
          <span className="sr-only">, di solito {formatEuro(solito)}</span>
        </>
      )}
    </>
  );
}

export interface VoceCategoria { nome: string; valore: number; colore: readonly [string, string]; solito?: number | null }

/** Le prime 5 categorie, le altre a richiesta; toccarne una la sceglie come filtro. */
export function ElencoCategorie({ voci, scelta, onScegli, conQuota = false, classeAltre, dettaglio }: {
  voci: VoceCategoria[]; scelta?: string; onScegli: (nome: string) => void; conQuota?: boolean; classeAltre: string;
  /** Sotto la categoria scelta: le sue voci. */
  dettaglio?: React.ReactNode;
}) {
  const [tutte, setTutte] = React.useState(false);
  const scala = Math.max(1, ...voci.map(v => Math.max(v.valore, v.solito ?? 0)));
  const totale = voci.reduce((s, v) => s + v.valore, 0);
  const altre = voci.length - 5;
  return (
    <>
      <ul className="mt-4 space-y-3">
        {voci.filter((v, i) => tutte || i < 5 || v.nome === scelta).map(v => (
          <li key={v.nome}>
            <button type="button" onClick={() => onScegli(v.nome)} aria-pressed={scelta === v.nome}
              className={`block w-full text-left rounded-xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${scelta === v.nome ? 'ring-2 ring-ink dark:ring-white' : ''}`}>
              <BarraPiena {...v} scala={scala} quota={conQuota && totale > 0 ? v.valore / totale * 100 : undefined} />
            </button>
            {dettaglio && scelta === v.nome && <div className="mt-1">{dettaglio}</div>}
          </li>
        ))}
      </ul>
      {altre > 0 && (
        <button type="button" onClick={() => setTutte(t => !t)} aria-expanded={tutte}
          className={`block w-full min-h-11 mt-2 -mb-2 text-sm font-semibold cursor-pointer ${classeAltre}`}>
          {tutte ? 'Mostra meno' : altre === 1 ? "Un'altra categoria" : `Altre ${altre} categorie`}
        </button>
      )}
    </>
  );
}

export function RigaMovimento({ icona, titolo, sotto, importo, segno }: {
  icona?: React.ReactNode; titolo: React.ReactNode; sotto?: React.ReactNode; importo: number; segno?: '+' | '−';
}) {
  // Un rimborso (importo negativo) ha il segno opposto.
  const s = !segno ? '' : importo >= 0 ? segno : segno === '+' ? '−' : '+';
  return (
    <div className="flex items-center gap-3 py-2.5">
      {icona && <span aria-hidden="true" className="w-9 h-9 rounded-xl bg-canvas dark:bg-white/5 text-ink-soft flex items-center justify-center shrink-0">{icona}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink truncate">{titolo}</span>
        {sotto && <span className="block text-xs text-ink-soft">{sotto}</span>}
      </span>
      <span className="shrink-0 text-sm font-semibold text-ink tabular-nums">{s}{formatEuro(s ? Math.abs(importo) : importo)}</span>
    </div>
  );
}

/** Riga che si apre al tocco. */
export function RigaApribile({ aperta, onApri, children, importo }: { aperta: boolean; onApri: () => void; children: React.ReactNode; importo: React.ReactNode }) {
  return (
    <button type="button" onClick={onApri} aria-expanded={aperta} className="flex items-center gap-3 w-full min-h-11 py-2.5 text-left cursor-pointer">
      {children}
      <span className="shrink-0 text-sm font-semibold text-ink tabular-nums">{importo}</span>
      <ChevronDown className={`w-4 h-4 shrink-0 text-ink-soft transition-transform motion-reduce:transition-none ${aperta ? 'rotate-180' : ''}`} />
    </button>
  );
}

const ALTEZZA = 110;

/** Una colonna per mese con la cifra in euro interi scritta sopra; al tocco si sceglie il mese. */
export function ColonneMesi({ mesi, colori, scelto, onScegli }: {
  mesi: { chiave: string; mese: string; anno: number; valori: number[] }[];
  colori: string[]; scelto: string; onScegli: (mese: string, anno: number) => void;
}) {
  const totali = mesi.map(m => m.valori.reduce((s, v) => s + v, 0));
  const massimo = Math.max(1, ...totali);
  return (
    <div className="flex items-end gap-2 mt-4">
      {mesi.map((m, i) => (
        <button key={m.chiave} type="button" onClick={() => onScegli(m.mese, m.anno)} aria-pressed={m.chiave === scelto}
          aria-label={`${m.mese} ${m.anno}: ${formatEuro(totali[i])}`}
          className={`flex-1 min-w-0 text-center text-xs tabular-nums cursor-pointer ${m.chiave === scelto ? 'font-bold text-ink' : 'text-ink-soft'}`}>
          {Math.round(totali[i]).toLocaleString('it-IT', { useGrouping: true })}
          <span className={`flex flex-col-reverse my-1 rounded-t-md rounded-b-xs overflow-hidden ${m.chiave === scelto ? '' : 'opacity-70'}`}>
            {m.valori.map((v, j) => <span key={j} style={{ height: Math.max(0, v) / massimo * ALTEZZA, backgroundColor: colori[j] }} />)}
          </span>
          {m.mese.slice(0, 3)}
        </button>
      ))}
    </div>
  );
}

/** Cifre a due a due sotto il totale della card piena; `conRighe` mette una linea fra una fila e l'altra. */
export function CifreEroe({ voci, conRighe = false }: { voci: [string, React.ReactNode][]; conRighe?: boolean }) {
  const linea = 'border-t border-white/20 light:border-ink/10';
  return (
    <span className={`grid grid-cols-2 mt-4 ${conRighe ? '' : `gap-4 pt-3.5 ${linea}`}`}>
      {voci.map(([nome, valore]) => (
        <span key={nome} className={`block min-w-0 ${conRighe ? `py-3 pr-2 ${linea}` : ''}`}>
          <span className="block text-xs font-semibold text-white/85 light:text-ink-soft">{nome}</span>
          <span className="block mt-1.5 text-lg font-bold font-display leading-none tabular-nums">{valore}</span>
        </span>
      ))}
    </span>
  );
}

export function CifraEroe({ valore }: { valore: number }) {
  return <span className="block mt-2 text-4xl font-black font-display leading-none tabular-nums"><EuroAmount value={valore} /></span>;
}

export type TipoSpesa = '' | 'primarie' | 'secondarie';

/** Totale, primarie e secondarie: tre card che filtrano la pagina. Ritoccare quella scelta torna a tutto. */
export function CardTipi({ scelto, onScegli, totale, primarie, secondarie }: {
  scelto: TipoSpesa; onScegli: (t: TipoSpesa) => void; totale: React.ReactNode; primarie: React.ReactNode; secondarie: React.ReactNode;
}) {
  const anello = (t: TipoSpesa) => (scelto === t ? 'ring-3 ring-orange-400/60' : '');
  const comune = 'block w-full text-left rounded-3xl border cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600';
  return (
    <div className="space-y-3">
      <button type="button" onClick={() => onScegli('')} aria-pressed={scelto === ''}
        className={`${comune} p-5 text-white light:text-ink ${EROE.uscite} ${anello('')}`}>{totale}</button>
      <div className="grid grid-cols-2 gap-3">
        {([['primarie', 'Primarie', primarie], ['secondarie', 'Secondarie', secondarie]] as const).map(([t, nome, corpo]) => (
          <button key={t} type="button" onClick={() => onScegli(scelto === t ? '' : t)} aria-pressed={scelto === t}
            className={`${comune} p-4 bg-[#2c3036] light:bg-[#fff] border-hairline text-ink ${anello(t)}`}>
            <span className="block text-xs font-semibold text-ink-soft">{nome}</span>
            {corpo}
          </button>
        ))}
      </div>
    </div>
  );
}
