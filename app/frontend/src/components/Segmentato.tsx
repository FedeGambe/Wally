import type { ReactNode } from 'react';
import DropdownMenu from './DropdownMenu';
import { useIsMobile } from '../hooks/useIsMobile';

// Classi scritte per intero (Tailwind). Sono quelle che index.css veste di
// sfumatura, bordo e ombra nel tema scuro.
const ACCENTI = {
  slate: { attivo: 'bg-slate-500', spento: 'hover:text-slate-600 dark:hover:text-slate-200' },
  teal: { attivo: 'bg-accent-strong', spento: 'hover:text-accent' },
  emerald: { attivo: 'bg-emerald-400 text-slate-950!', spento: 'hover:text-emerald-600 dark:hover:text-emerald-300' },
  orange: { attivo: 'bg-orange-600', spento: 'hover:text-orange-600 dark:hover:text-orange-300' },
  sky: { attivo: 'bg-sky-500', spento: 'hover:text-sky-600 dark:hover:text-sky-300' },
  amber: { attivo: 'bg-amber-500', spento: 'hover:text-amber-600 dark:hover:text-amber-300' },
  rose: { attivo: 'bg-rose-600', spento: 'hover:text-rose-600 dark:hover:text-rose-300' },
  violet: { attivo: 'bg-violet-600', spento: 'hover:text-violet-600 dark:hover:text-violet-300' },
};

/**
 * L'unico interruttore a segmenti dell'app (Mensile/Cumulato, Mesi/Anni, ...):
 * la grandezza si cambia qui, il colore è quello della pagina, salvo che una
 * voce ne porti uno suo (terzo elemento).
 * Su telefono è compresso: si vede solo la voce scelta, toccandola si aprono le altre.
 */
export default function Segmentato<T extends string>({ voci, attiva, onChange, etichetta, accento, menu = false }: {
  voci: readonly (readonly [T, ReactNode, (keyof typeof ACCENTI)?])[];
  attiva: T;
  onChange: (v: T) => void;
  etichetta: string;
  accento: keyof typeof ACCENTI;
  /** Compresso anche su computer: un menu a tendina, dove i segmenti occupano troppo spazio. */
  menu?: boolean;
}) {
  const isPhone = useIsMobile(768);
  if (isPhone || menu) {
    const scelta = voci.find(([v]) => v === attiva);
    return (
      <DropdownMenu compatto hideLabel label={etichetta} accent={scelta?.[2] ?? accento} value={attiva}
        displayValue={scelta?.[1]} options={voci.map(([v]) => v)} onSelect={v => onChange(v as T)}
        getOptionLabel={v => voci.find(([k]) => k === v)?.[1]} />
    );
  }
  return (
    <div role="group" aria-label={etichetta} className="flex bg-canvas p-1 rounded-xl gap-0.5 border border-hairline select-none shrink-0 max-w-full overflow-x-auto">
      {voci.map(([v, testo, suo]) => {
        const colore = ACCENTI[suo ?? accento];
        return (
        <button key={v} type="button" onClick={() => onChange(v)} aria-pressed={attiva === v}
          className={`flex items-center justify-center gap-1 whitespace-nowrap text-3xs px-3 py-1.5 font-extrabold rounded-lg transition-all cursor-pointer ${attiva === v
            ? `${colore.attivo} text-white shadow-sm`
            : `text-ink-soft ${colore.spento}`}`}>
          {testo}
        </button>
        );
      })}
    </div>
  );
}
