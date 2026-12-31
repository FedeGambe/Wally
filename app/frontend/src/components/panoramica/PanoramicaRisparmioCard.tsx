import React from 'react';
import { ChevronRight } from 'lucide-react';
import { formatEuro } from '../../utils/format';

interface PanoramicaRisparmioCardProps {
  mesi: { uniqueKey: string; mese: string; anno: number; risparmioNetto: number }[];
  meseScelto: string;
  onApriMese: (mese: string, anno: number) => void;
  onApriStorico: () => void;
}

const ALTEZZA = 72;

/**
 * Card "Risparmio" della Home, solo su telefono (da tablet in su c'è
 * PanoramicaTrendChart): una barra per mese con la cifra in euro interi; al tocco si apre
 * il dettaglio del mese, con i centesimi. Un mese in perdita ha la barra rossa e il meno.
 */
export default function PanoramicaRisparmioCard({ mesi, meseScelto, onApriMese, onApriStorico }: PanoramicaRisparmioCardProps) {
  const massimo = Math.max(1, ...mesi.map(m => Math.abs(m.risparmioNetto)));
  return (
    <section className="bg-white border border-hairline rounded-3xl shadow-sm p-5 text-left">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold font-display text-ink">Risparmio</h2>
        <button type="button" onClick={onApriStorico} className="flex items-center gap-0.5 min-h-11 -my-3 text-xs font-semibold text-accent-strong dark:text-accent cursor-pointer">
          Storico mesi
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex items-end gap-2 mt-4">
        {mesi.map(m => {
          const scelto = m.mese.toLowerCase() === meseScelto.toLowerCase();
          const colore = m.risparmioNetto < 0 ? 'bg-down' : 'bg-fuchsia-500';
          return (
            <button
              key={m.uniqueKey}
              type="button"
              onClick={() => onApriMese(m.mese, m.anno)}
              aria-label={`${m.mese} ${m.anno}: ${formatEuro(m.risparmioNetto)}`}
              className={`flex-1 min-w-0 text-center text-2xs tabular-nums cursor-pointer ${scelto ? 'font-bold text-ink' : 'text-ink-soft'}`}
            >
              {Math.round(m.risparmioNetto).toLocaleString('it-IT', { useGrouping: true })}
              <span className={`block my-1 rounded-t-md rounded-b-xs ${colore} ${scelto ? '' : 'opacity-40'}`}
                style={{ height: Math.max(2, Math.abs(m.risparmioNetto) / massimo * ALTEZZA) }} />
              {m.mese.slice(0, 3)}
            </button>
          );
        })}
      </div>
    </section>
  );
}
