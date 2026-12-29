import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import { useFinanceData } from '../../context/FinanceDataContext';
import { usciteMaggiori } from '../../utils/usciteMaggiori';
import { formatEuro } from '../../utils/format';

// Gli stessi della torta di Uscite (SECTOR_COLORS in useUsciteData), nello stesso ordine.
const COLORI = ['#3b82f6', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6'];

/**
 * Card "Uscite" della Home, solo su telefono: il totale del mese e le cinque macro
 * categorie più pesanti, una barra ciascuna con nome e importo scritti dentro. Al tocco apre la pagina Uscite.
 */
export default function PanoramicaUsciteCard({ mese, anno, onOpen }: { mese: string; anno: number; onOpen: () => void }) {
  const { data } = useFinanceData();
  const { totale, maggiori, altre } = useMemo(() => usciteMaggiori(data.uscite, mese, anno), [data.uscite, mese, anno]);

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
        {maggiori.length === 0 && <span className="block mt-3 text-xs text-ink-soft">Nessuna uscita registrata in questo mese.</span>}
        <span className="block mt-4 space-y-2">
          {maggiori.map((v, i) => (
            // Barra lunga in proporzione alla più pesante, in tinta tenue: il testo ci sta sopra e può uscirne restando leggibile.
            <span key={v.nome} className="relative flex items-center justify-between gap-3 h-10 px-3 rounded-lg overflow-hidden bg-canvas">
              <span aria-hidden="true" className="absolute inset-y-0 left-0 rounded-lg opacity-35 dark:opacity-45"
                style={{ width: `${(v.valore / maggiori[0].valore) * 100}%`, backgroundColor: COLORI[i] }} />
              <span className="relative min-w-0 truncate text-sm font-semibold text-ink">{v.nome}</span>
              <span className="relative shrink-0 text-sm font-bold text-ink tabular-nums">{formatEuro(v.valore)}</span>
            </span>
          ))}
        </span>
        {altre > 0 && <span className="block mt-3 text-xs text-ink-soft">Altre categorie: {formatEuro(altre)}</span>}
      </button>
    </div>
  );
}
