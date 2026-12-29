import React, { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import Modal from './Modal';
import { MESI_ITALIANI } from '../utils/date';

interface ScegliPeriodoProps {
  anno: string;
  setAnno: (anno: string) => void;
  mese: string;
  setMese: (mese: string) => void;
  anni: string[];
  meseDisponibile: (mese: string) => boolean;
}

/** Scelta di anno e mese su telefono: icona del calendario nell'Header (col periodo
 *  scelto accanto) che apre un popup. L'anno si applica subito, il mese chiude. */
export default function ScegliPeriodo({ anno, setAnno, mese, setMese, anni, meseDisponibile }: ScegliPeriodoProps) {
  const [aperto, setAperto] = useState(false);
  const classe = (scelto: boolean) => `h-11 rounded-xl text-sm font-bold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
    scelto ? 'bg-accent-strong text-white' : 'bg-canvas dark:bg-white/5 text-ink dark:text-slate-200'}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setAperto(true)}
        aria-label={`Scegli mese e anno, ora ${mese} ${anno}`}
        aria-haspopup="dialog"
        className="md:hidden flex items-center gap-2 h-10 px-2 rounded-lg text-ink-soft hover:bg-canvas cursor-pointer"
      >
        <CalendarDays className="w-5 h-5 shrink-0 text-accent" />
        <span className="text-xs font-bold text-ink">{mese.slice(0, 3)} {anno}</span>
      </button>
      <Modal isOpen={aperto} onClose={() => setAperto(false)} title="Scegli mese e anno" maxWidthClass="max-w-sm" borderless>
        <div className="space-y-5">
          <div role="group" aria-label="Anno" className="grid grid-cols-4 gap-2">
            {anni.map(a => (
              <button key={a} type="button" aria-pressed={a === anno} onClick={() => setAnno(a)} className={classe(a === anno)}>{a}</button>
            ))}
          </div>
          <div role="group" aria-label="Mese" className="grid grid-cols-3 gap-2">
            {MESI_ITALIANI.map(m => (
              <button key={m} type="button" aria-pressed={m === mese} disabled={!meseDisponibile(m)}
                onClick={() => { setMese(m); setAperto(false); }} className={classe(m === mese)}>{m}</button>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}
