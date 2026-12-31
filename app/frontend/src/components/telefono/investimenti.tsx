import React, { useState } from 'react';
import Segmentato from '../Segmentato';
import EuroAmount from '../EuroAmount';
import { formatEuro, formatPercent } from '../../utils/format';
import { RigaApribile } from './comuni';

/** Pezzi comuni delle quattro schede di Investimenti da telefono. */

export type Periodo = '12' | '24' | 'tutto';
export const ultimi = <T,>(righe: T[], p: Periodo): T[] => (p === 'tutto' ? righe : righe.slice(-Number(p)));

export function MenuPeriodo({ valore, onChange }: { valore: Periodo; onChange: (p: Periodo) => void }) {
  return <Segmentato accento="sky" etichetta="Periodo" attiva={valore} onChange={onChange}
    voci={[['12', 'Ultimi 12 mesi'], ['24', 'Ultimi 24 mesi'], ['tutto', 'Tutto']]} />;
}

const segno = (v: number) => (v < 0 ? '−' : '+');
export const euroSegno = (v: number) => `${segno(v)}${formatEuro(Math.abs(v))}`;
export const percSegno = (v: number) => `${segno(v)}${formatPercent(Math.abs(v))}`;
export const coloreSegno = (v: number) => (v < 0 ? 'text-down' : 'text-up');

/** Cifra in euro con il segno davanti, decimali piccoli. */
export const Guadagno = ({ v }: { v: number }) => <>{segno(v)}<EuroAmount value={Math.abs(v)} /></>;

/** Rettangolino colorato con una percentuale già calcolata. */
export function Esito({ perc }: { perc: unknown }) {
  if (perc === undefined || perc === null || isNaN(Number(perc))) return null;
  const p = Number(perc);
  return (
    <span className={`inline-block align-middle rounded-md px-1.5 py-1 text-xs font-bold font-sans leading-none whitespace-nowrap ${p < 0
      ? 'bg-rose-800 text-rose-100 light:bg-rose-100 light:text-rose-800'
      : 'bg-emerald-800 text-emerald-100 light:bg-emerald-200 light:text-emerald-900'}`}>
      {p < 0 ? '↓' : '↑'} {formatPercent(Math.abs(p))}
    </span>
  );
}

export interface VoceRegistro { chiave: string; titolo: string; sotto?: string; importo: React.ReactNode; cifre: [string, string][] }

/** Un mese (o un rifornimento) per riga: al tocco si aprono le altre cifre. Prima le `prime` righe. */
export function Registro({ righe, prime = 6, nome = 'mesi', classe = 'text-sky-700 dark:text-sky-400' }: { righe: VoceRegistro[]; prime?: number; nome?: string; classe?: string }) {
  const [aperta, setAperta] = useState('');
  const [tutte, setTutte] = useState(false);
  return (
    <>
      <ul className="mt-2 divide-y divide-hairline dark:divide-white/10">
        {(tutte ? righe : righe.slice(0, prime)).map(r => (
          <li key={r.chiave}>
            <RigaApribile aperta={aperta === r.chiave} onApri={() => setAperta(a => (a === r.chiave ? '' : r.chiave))} importo={r.importo}>
              <span className="min-w-0 flex-1 text-sm font-semibold text-ink capitalize">{r.titolo}{r.sotto && <span className="block text-xs font-normal normal-case text-ink-soft">{r.sotto}</span>}</span>
            </RigaApribile>
            {aperta === r.chiave && (
              <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 pb-3.5 text-sm">
                {r.cifre.map(([nome, valore]) => (
                  <React.Fragment key={nome}>
                    <dt className="text-ink-soft">{nome}</dt>
                    <dd className="text-right font-semibold text-ink tabular-nums">{valore}</dd>
                  </React.Fragment>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>
      {righe.length > prime && (
        <button type="button" onClick={() => setTutte(t => !t)} aria-expanded={tutte}
          className={`block w-full min-h-11 -mb-2 text-sm font-semibold cursor-pointer ${classe}`}>
          {tutte ? 'Mostra meno' : `Tutti i ${righe.length} ${nome}`}
        </button>
      )}
    </>
  );
}

/** Importo con la percentuale sotto, per le righe del registro. */
export const ImportoEsito = ({ euro, perc }: { euro: number; perc: number }) => (
  <span className={`block text-right ${coloreSegno(euro)}`}>{euroSegno(euro)}<span className="block text-xs font-medium">{percSegno(perc)}</span></span>
);

/** Barra sottile divisa per tipo di investimento. */
export function BarraTipi({ tipi }: { tipi: { tipo: string; colore: string; valore: number }[] }) {
  return (
    <span aria-hidden="true" className="flex gap-[3px] h-2">
      {tipi.filter(t => t.valore > 0).map(t => <span key={t.tipo} className="rounded-full min-w-1" style={{ flexGrow: t.valore, flexBasis: 0, backgroundColor: t.colore }} />)}
    </span>
  );
}

export const Pallino = ({ colore }: { colore: string }) => <span aria-hidden="true" className="inline-block w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: colore }} />;
