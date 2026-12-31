import React from 'react';
import { ChevronRight } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import { formatEuro } from '../../utils/format';
import { aMese } from '../../utils/date';

interface PanoramicaPatrimonioCardProps {
  capitaleDisponibile: number;
  capitaleInvestito: number;
  capitaleImpegnato: number;
  /** Cambio del patrimonio nel mese; `stima` finché manca la verifica degli investimenti o lo stipendio. */
  variazione: { mese: string; importo: number; stima: boolean } | null;
  onOpen: () => void;
}

/**
 * Card "Patrimonio" della Home, solo su telefono (da tablet in su ci sono le 4 di
 * PanoramicaWealthCards): il totale, accantonato compreso, di quanto è
 * cambiato nel mese e sotto le tre parti che lo
 * compongono con la loro quota. Al tocco apre la pagina Patrimonio.
 */
export default function PanoramicaPatrimonioCard({ capitaleDisponibile, capitaleInvestito, capitaleImpegnato, variazione, onOpen }: PanoramicaPatrimonioCardProps) {
  // Gli stessi colori delle card su computer. L'azzurro chiaro è scritto in esadecimale perché
  // .glass-theme .bg-sky-500 (pulsanti) lo sostituirebbe con una sfumatura scura.
  const parti = [
    { nome: 'Disponibile', valore: capitaleDisponibile, fondo: 'bg-emerald-500 dark:bg-emerald-400' },
    { nome: 'Investito', valore: capitaleInvestito, fondo: 'bg-[#0ea5e9] dark:bg-sky-400' },
    { nome: 'Accantonato', valore: capitaleImpegnato, fondo: 'bg-amber-500 dark:bg-amber-400' },
  ];

  // Il fondo sta sul div e non sul bottone: vedi PanoramicaConsumiCard.
  return (
    <div className="bg-white border border-hairline rounded-3xl shadow-sm">
      <button
        type="button"
        onClick={onOpen}
        className="w-full p-5 rounded-3xl text-left cursor-pointer active:scale-[0.99] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="text-base font-bold font-display text-ink">Patrimonio</span>
          <ChevronRight className="w-4.5 h-4.5 text-ink-soft" />
        </span>
        <span className="block mt-2 text-4xl font-black font-display leading-none tabular-nums text-ink">
          <EuroAmount value={capitaleDisponibile + capitaleInvestito + capitaleImpegnato} />
        </span>
        {variazione && (
          <span className="block mt-2 text-sm text-ink-soft">
            <strong className={`font-bold tabular-nums ${variazione.importo < 0 ? 'text-down' : 'text-up'}`}>
              {variazione.stima && '~ '}{variazione.importo < 0 ? '−' : '+'}{formatEuro(Math.abs(variazione.importo))}
            </strong>
            {` ${aMese(variazione.mese)}`}{variazione.stima && ' (stima)'}
          </span>
        )}
        <span className="flex gap-[3px] h-2 mt-4" aria-hidden="true">
          {parti.filter(p => p.valore > 0).map(p => (
            <span key={p.nome} className={`rounded-full min-w-1 ${p.fondo}`} style={{ flexGrow: p.valore, flexBasis: 0 }} />
          ))}
        </span>
        <span className="grid grid-cols-3 gap-2 max-[359px]:grid-cols-[auto_auto_auto] max-[359px]:justify-between max-[359px]:gap-1 mt-3">
          {parti.map(p => (
            <span key={p.nome} className="block min-w-0">
              <span className="flex items-center gap-1.5 max-[359px]:gap-1 text-2xs font-semibold text-ink-soft">
                <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full shrink-0 ${p.fondo}`} />
                {p.nome}
              </span>
              <span className="block mt-1 text-[0.9375rem] max-[359px]:text-[0.8125rem] font-bold font-display leading-none tabular-nums text-ink"><EuroAmount value={p.valore} /></span>
            </span>
          ))}
        </span>
      </button>
    </div>
  );
}
