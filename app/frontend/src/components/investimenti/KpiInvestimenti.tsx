import React from 'react';
import type { LucideIcon } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import { formatPercent } from '../../utils/format';

// Le 4 card in alto di Cruscotto e Rendimenti: fondo neutro e icona azzurra (il colore della sezione).
// Verde e rosso solo sulle cifre che sono un guadagno o una perdita.
export interface VoceKpi {
  titolo: string;
  icona: LucideIcon;
  /** Importo in euro, oppure un testo già pronto (es. "31 su 41"). */
  valore: number | string | undefined;
  /** La cifra è un guadagno o una perdita: verde o rossa, con il segno. */
  conSegno?: boolean;
  /** Rendimento in %, nel riquadrino a destra. */
  percentuale?: number;
  sotto: string;
  sottoValore: string;
}

export default function KpiInvestimenti({ voci }: { voci: VoceKpi[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 text-left">
      {voci.map(({ titolo, icona: Icona, valore, conSegno, percentuale, sotto, sottoValore }) => {
        const cifra = Number(valore || 0);
        const colore = !conSegno || cifra === 0 ? 'text-ink dark:text-white' : cifra > 0 ? 'text-up' : 'text-down';
        return (
          <div key={titolo} className="bg-white border border-hairline shadow-sm p-3 sm:p-5 rounded-2xl flex flex-col justify-between gap-2 min-h-[132px] sm:min-h-[156px]">
            <div className="flex justify-between items-start gap-2">
              <span className="text-3xs font-extrabold uppercase tracking-wider text-ink-soft">{titolo}</span>
              <Icona aria-hidden className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className={`text-lg sm:text-2xl font-black font-display flex items-center ${colore}`}>
                {typeof valore === 'string' ? valore : <>{conSegno && cifra > 0 && '+'}<EuroAmount value={valore} /></>}
              </span>
              {percentuale !== undefined && Number.isFinite(percentuale) && percentuale !== 0 && (
                <span className={`ml-auto text-2xs px-2 py-0.5 rounded-lg font-extrabold font-mono ${percentuale > 0 ? 'bg-up/10 text-up' : 'bg-down/10 text-down'}`}>
                  {formatPercent(percentuale, { signed: true })}
                </span>
              )}
            </div>
            <div className="border-t border-hairline dark:border-white/10 pt-2 flex flex-wrap justify-between items-center gap-x-2 text-3xs text-ink-soft">
              <span>{sotto}</span>
              <span className="text-xs font-bold font-mono text-ink dark:text-slate-100">{sottoValore}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
