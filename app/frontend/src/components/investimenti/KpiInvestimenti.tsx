import React from 'react';
import type { LucideIcon } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import { formatPercent } from '../../utils/format';
import { kpiColorRGB, thresholdRange } from '../../utils/kpiColorScale';

// Le 4 card in alto di Cruscotto e Rendimenti: stessa forma, icona grande sullo sfondo e percentuale
// nel riquadrino a destra. Il colore della card viene dall'esito (rosso, ambra, giallo, verde);
// senza esito resta azzurra.
const AZZURRO = [56, 189, 248];

export interface VoceKpi {
  titolo: string;
  icona: LucideIcon;
  /** Percentuale che decide il colore, e di quanti punti dallo zero si arriva al rosso o al verde pieno. */
  esito?: [percentuale: number | undefined, ampiezza: number];
  valore: number | undefined;
  /** La cifra è un guadagno o una perdita: verde o rossa, con il segno. */
  conSegno?: boolean;
  percentuale?: number;
  sotto: string;
  sottoValore: string;
}

export default function KpiInvestimenti({ voci }: { voci: VoceKpi[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 text-left">
      {voci.map(({ titolo, icona: Icona, esito, valore, conSegno, percentuale, sotto, sottoValore }) => {
        const rgb = (esito && Number.isFinite(Number(esito[0] ?? NaN)) ? kpiColorRGB(Number(esito[0]), thresholdRange(0, esito[1])) : AZZURRO).join(' ');
        const colore = (alfa: number) => `rgb(${rgb} / ${alfa})`;
        const testo = { color: `color-mix(in srgb, rgb(${rgb}), var(--kpi-testo-mix))` };
        const positivo = Number(valore || 0) >= 0;
        const percSu = Number(percentuale) >= 0;
        return (
          <div key={titolo} style={{ borderColor: colore(0.4), backgroundImage: `linear-gradient(135deg, ${colore(0.22)}, ${colore(0.04)})` }}
            className={`relative overflow-hidden bg-white dark:bg-slate-950 border p-3 sm:p-5 rounded-2xl flex flex-col justify-between gap-2 min-h-[132px] sm:min-h-[156px]`}>
            <Icona aria-hidden style={testo} className="absolute -right-3 -bottom-4 w-24 h-24 opacity-10 pointer-events-none" />
            <div className="flex justify-between items-start gap-2">
              <span style={testo} className="text-3xs font-extrabold uppercase tracking-wider">{titolo}</span>
              <span style={{ backgroundColor: colore(0.12) }} className="p-1 rounded-lg shrink-0"><Icona style={testo} className="w-4 h-4" /></span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className={`text-lg sm:text-2xl font-black font-display flex items-center ${conSegno ? (positivo ? 'text-up' : 'text-down') : 'text-ink dark:text-white'}`}>
                {conSegno && valore !== undefined && positivo && '+'}<EuroAmount value={valore} />
              </span>
              {percentuale !== undefined && Number.isFinite(percentuale) && (
                <span className={`ml-auto text-2xs px-2 py-0.5 rounded-lg border font-extrabold font-mono ${percSu
                  ? 'bg-up/15 light:bg-white/75 text-up border-up/40 dark:shadow-[0_0_12px_rgba(16,185,129,0.45)]'
                  : 'bg-down/15 light:bg-white/75 text-down border-down/40 dark:shadow-[0_0_12px_rgba(244,63,94,0.45)]'}`}>
                  {formatPercent(percentuale, { signed: true })}
                </span>
              )}
            </div>
            <div className="relative border-t border-hairline dark:border-white/10 pt-2 flex flex-wrap justify-between items-center gap-x-2 text-3xs text-ink-soft">
              <span>{sotto}</span>
              <span className="text-xs font-bold font-mono text-ink dark:text-slate-100">{sottoValore}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
