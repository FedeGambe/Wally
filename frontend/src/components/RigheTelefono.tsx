import React, { useState } from 'react';

export interface CifraRiga {
  etichetta: string;
  valore: React.ReactNode;
  /** Colore del valore (es. rendColorTesto), altrimenti inchiostro normale. */
  colore?: string;
}

export interface RigaTelefono {
  chiave: React.Key;
  titolo: React.ReactNode;
  /** Cifra principale accanto al titolo (es. il saldo del mese). */
  destra?: React.ReactNode;
  cifre: CifraRiga[];
}

const RIGHE_INIZIALI = 6;

/**
 * Versione da telefono delle tabelle larghe (Investimenti: Conti, Rendimenti,
 * Fondo pensione, Asset Class): una riga per mese o anno, a righe alternate,
 * con le cifre principali in una griglia a 3 colonne ed etichetta sopra ogni
 * cifra. Le tabelle a 7-14 colonne andavano scorse di lato e si perdeva quale
 * cifra fosse quale. Si aprono sulle prime 6 righe, le altre con "Mostra tutti"; le colonne secondarie restano nella tabella da computer.
 */
export default function RigheTelefono({ righe, className = '' }: { righe: RigaTelefono[]; className?: string }) {
  const [tutte, setTutte] = useState(false);
  return (
    <div className={`md:hidden ${className}`}>
    <ul className="-mx-2 space-y-1">
      {(tutte ? righe : righe.slice(0, RIGHE_INIZIALI)).map(r => (
        <li key={r.chiave} className="px-3 py-3.5 rounded-2xl odd:bg-canvas dark:odd:bg-white/[0.03]">
          <span className="flex items-baseline justify-between gap-3">
            <span className="text-sm font-bold text-ink dark:text-slate-100 capitalize">{r.titolo}</span>
            {r.destra !== undefined && (
              <span className="text-sm font-extrabold text-ink dark:text-slate-100 tabular-nums">{r.destra}</span>
            )}
          </span>
          <span className="grid grid-cols-3 gap-x-3 gap-y-3 mt-3">
            {r.cifre.map(c => (
              <span key={c.etichetta} className="block min-w-0">
                <span className="block text-3xs font-bold uppercase tracking-wider text-ink-soft dark:text-slate-400">{c.etichetta}</span>
                <span
                  className={`block mt-0.5 text-xs font-semibold font-mono tabular-nums ${c.colore ? '' : 'text-ink dark:text-slate-100'}`}
                  style={c.colore ? { color: c.colore } : undefined}
                >
                  {c.valore}
                </span>
              </span>
            ))}
          </span>
        </li>
      ))}
    </ul>
    {righe.length > RIGHE_INIZIALI && (
      <button type="button" onClick={() => setTutte(t => !t)} aria-expanded={tutte}
        className="block mx-auto mt-3 px-4 rounded-xl border border-hairline dark:border-white/10 text-xs font-bold text-ink dark:text-slate-100 cursor-pointer">
        {tutte ? 'Mostra meno' : `Mostra tutti (${righe.length})`}
      </button>
    )}
    </div>
  );
}
