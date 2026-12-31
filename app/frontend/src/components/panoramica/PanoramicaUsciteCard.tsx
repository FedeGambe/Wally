import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import { useFinanceData } from '../../context/FinanceDataContext';
import { usePrevisioni } from '../../hooks/usePrevisioni';
import { usciteMaggiori } from '../../utils/usciteMaggiori';
import { getMonthIndex } from '../../utils/date';
import { formatEuro } from '../../utils/format';
import { euroStima } from '../previsioni/comune';

// Gli stessi della torta di Uscite (SECTOR_COLORS in useUsciteData), nello stesso ordine.
const COLORI = ['#3b82f6', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6'];
// Le stesse tinte più scure, per le barre piene del tema scuro: il testo bianco ci sta sopra a 4,5:1.
const COLORI_PIENI = ['#2563eb', '#b45309', '#047857', '#db2777', '#7c3aed'];

/** Mese in corso: a quanto si chiude secondo Previsioni. Componente a parte perché
 *  la stima si chiede al backend solo quando serve. */
function ChiusuraStimata({ chiave }: { chiave: number }) {
  const { risposta, errore } = usePrevisioni();
  if (!risposta) return errore ? null : <span className="block mt-2 text-xs text-ink-soft">Calcolo come chiude il mese…</span>;
  const { fineMese } = risposta;
  const mese = `${Math.floor(chiave / 12)}-${String((chiave % 12) + 1).padStart(2, '0')}`;
  if (!fineMese.disponibile || fineMese.mese !== mese) return null;
  return (
    <span className="block mt-2 text-xs text-ink-soft">
      Di questo passo chiudi a <strong className="font-bold text-ink">~ {euroStima(fineMese.stima.totale.centrale)}</strong>
    </span>
  );
}

/**
 * Card "Uscite" della Home, solo su telefono: il totale del mese (e, se è in corso, a
 * quanto si chiude) e le cinque macro categorie più pesanti, una barra ciascuna con nome e
 * importo scritti dentro e sotto una linea sottile lunga quanto la spesa tipica. Al tocco apre la pagina Uscite.
 */
export default function PanoramicaUsciteCard({ mese, anno, onOpen }: { mese: string; anno: number; onOpen: () => void }) {
  const { data } = useFinanceData();
  const chiave = anno * 12 + getMonthIndex(mese);
  const oggi = new Date();
  const { totale, maggiori, altre } = useMemo(() => usciteMaggiori(data.uscite, chiave), [data.uscite, chiave]);
  // Scala comune a barre e linee, così si confrontano a occhio.
  const scala = Math.max(...maggiori.map(v => Math.max(v.valore, v.solito ?? 0)));
  const conLinea = maggiori.some(v => v.solito);

  // Il fondo sta sul div e non sul bottone: vedi PanoramicaConsumiCard.
  return (
    <div className="bg-white border border-hairline rounded-3xl shadow-sm">
      <button
        type="button"
        onClick={onOpen}
        className="w-full p-5 rounded-3xl text-left cursor-pointer active:scale-[0.99] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="text-base font-bold font-display text-ink">Uscite</span>
          <ChevronRight className="w-4.5 h-4.5 text-ink-soft" />
        </span>
        <span className="block mt-2 text-2xl font-black font-display leading-none text-ink"><EuroAmount value={totale} /></span>
        {chiave === oggi.getFullYear() * 12 + oggi.getMonth() && <ChiusuraStimata chiave={chiave} />}
        {maggiori.length === 0 && <span className="block mt-3 text-xs text-ink-soft">Nessuna uscita registrata in questo mese.</span>}
        <span className="block mt-4 space-y-3">
          {maggiori.map((v, i) => (
            <span key={v.nome} className="block">
              {/* Piena nel tema scuro; in chiaro in tinta tenue, perché il testo scuro ci sta sopra e può uscirne. */}
              <span className="relative flex items-center justify-between gap-3 h-10 px-3 rounded-xl overflow-hidden bg-canvas">
                <span aria-hidden="true" className="absolute inset-y-0 left-0 rounded-xl bg-(--colore) opacity-35 dark:bg-(--pieno) dark:opacity-100"
                  style={{ width: `${(v.valore / scala) * 100}%`, '--colore': COLORI[i], '--pieno': COLORI_PIENI[i] } as React.CSSProperties} />
                <span className="relative min-w-0 truncate text-sm font-semibold text-ink">{v.nome}</span>
                <span className="relative shrink-0 text-sm font-bold text-ink tabular-nums">{formatEuro(v.valore)}</span>
              </span>
              {!!v.solito && (
                <>
                  {/* Il colore della barra, più chiaro; sul bianco resta pieno, altrimenti non si vedrebbe. */}
                  <span aria-hidden="true" className="block mt-1 h-[3px] rounded-full bg-(--colore) dark:bg-[color-mix(in_srgb,var(--colore)_60%,white)]"
                    style={{ width: `${(v.solito / scala) * 100}%`, '--colore': COLORI[i] } as React.CSSProperties} />
                  <span className="sr-only">, di solito {formatEuro(v.solito)}</span>
                </>
              )}
            </span>
          ))}
        </span>
        {(altre > 0 || conLinea) && (
          <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mt-3 text-xs text-ink-soft">
            {altre > 0 && <span>Altre categorie: {formatEuro(altre)}</span>}
            {conLinea && (
              <span className="flex items-center gap-1.5" aria-hidden="true">
                <span className="w-4 h-[3px] rounded-full bg-current" />spesa tipica del mese
              </span>
            )}
          </span>
        )}
      </button>
    </div>
  );
}
