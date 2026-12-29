import React from 'react';
import { CalendarClock, CalendarDays, CalendarRange, Car, ChartColumn, ChevronRight, Coins, Settings, TrendingUp } from 'lucide-react';
import { FirmaWally } from '../components/ScrittaWally';
import type { SchedaConsumi } from './AnalisiConsumi';
import type { SchedaPrevisioni } from '../components/previsioni/PrevisioniKpiCards';

export type SchedaAltro = SchedaConsumi | SchedaPrevisioni;

interface Voce { id: string; scheda?: SchedaAltro; label: string; descrizione: string; icon: React.ElementType; iconColor: string }

const PAGINE: Voce[] = [
  { id: 'patrimonio', label: 'Patrimonio', descrizione: 'Saldi dei conti e andamento', icon: Coins, iconColor: 'text-amber-500' }
];

const CONSUMI: Voce[] = [
  { id: 'consumi', scheda: 'settimana', label: 'Settimana', descrizione: 'Consumi e costi di una settimana', icon: CalendarDays, iconColor: 'text-down' },
  { id: 'consumi', scheda: 'analisi', label: 'Analisi periodo', descrizione: 'Spesa e rifornimenti nel tempo', icon: ChartColumn, iconColor: 'text-down' }
];

const PREVISIONI: Voce[] = [
  { id: 'previsioni', scheda: 'mese', label: 'Questo mese', descrizione: 'Come chiude il mese in corso', icon: CalendarClock, iconColor: 'text-violet-500' },
  { id: 'previsioni', scheda: 'prossimi', label: 'Prossimi 12 mesi', descrizione: 'Entrate, spese e avanzo', icon: CalendarRange, iconColor: 'text-violet-500' },
  { id: 'previsioni', scheda: 'patrimonio', label: 'Patrimonio', descrizione: 'Da dove cresce e dove può arrivare', icon: TrendingUp, iconColor: 'text-violet-500' },
  { id: 'previsioni', scheda: 'auto', label: 'Auto', descrizione: 'Km e costi dei prossimi 12 mesi', icon: Car, iconColor: 'text-violet-500' }
];

const APP: Voce[] = [
  { id: 'impostazioni', label: 'Impostazioni', descrizione: 'Aspetto, fogli, banche e dati base', icon: Settings, iconColor: 'text-accent' }
];

/** Pagine raggiungibili da "Altro" nella barra in basso (vedi MobileBottomNav). */
export const PAGINE_ALTRO = [...PAGINE, ...CONSUMI, ...PREVISIONI, ...APP].map(v => v.id);

interface AltroProps {
  /** Apre la pagina; per Analisi consumi e Previsioni anche la scheda. */
  onApri: (view: string, scheda?: SchedaAltro) => void;
}

/** Pagina "Altro", solo su telefono: elenco, senza riquadro, delle pagine che non stanno
 *  nella barra in basso, con le schede di Analisi consumi e Previsioni una per riga. */
export default function Altro({ onApri }: AltroProps) {
  const elenco = (voci: Voce[]) => (
    <ul>
      {voci.map(({ id, scheda, label, descrizione, icon: Icon, iconColor }) => (
        <li key={scheda ?? id}>
          <button
            type="button"
            onClick={() => onApri(id, scheda)}
            className="w-full flex items-center gap-3 px-1 py-3 rounded-xl text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Icon className={`w-5 h-5 shrink-0 ${iconColor}`} />
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-bold text-ink">{label}</span>
              <span className="block text-xs text-ink-soft">{descrizione}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-ink-soft shrink-0" />
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="text-left">
      <h1 className="px-1 mb-2 text-2xl font-extrabold font-display text-ink leading-tight">Altro</h1>
      {elenco(PAGINE)}
      <h2 className="px-1 mt-5 mb-1 text-base font-bold font-display text-ink">Analisi consumi</h2>
      {elenco(CONSUMI)}
      <h2 className="px-1 mt-5 mb-1 text-base font-bold font-display text-ink">Previsioni</h2>
      {elenco(PREVISIONI)}
      <h2 className="px-1 mt-5 mb-1 text-base font-bold font-display text-ink">App</h2>
      {elenco(APP)}
      <FirmaWally className="pt-8 pb-4" />
    </div>
  );
}
