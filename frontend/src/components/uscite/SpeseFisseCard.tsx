import React, { useState } from 'react';
import { CheckCircle2, Circle, Repeat } from 'lucide-react';
import Modal from '../Modal';
import AggiungiUsciteRicorrentiForm from './AggiungiUsciteRicorrentiForm';
import EuroAmount from '../EuroAmount';
import { useDatiBase } from '../../hooks/useDatiBase';
import { speseFisseDelMese } from '../../utils/speseFisse';
import { formatEuro } from '../../utils/format';

interface Props {
  usciteDelMese: { descrizione: string; importo: number }[];
  /** Solo nel mese in corso si può aggiungere ciò che manca. */
  meseInCorso: boolean;
}

/** Spese fisse del mese: i preset ricorrenti già registrati e quelli ancora in arrivo. */
export default function SpeseFisseCard({ usciteDelMese, meseInCorso }: Props) {
  const { presetUscite } = useDatiBase();
  const [aperto, setAperto] = useState(false);
  const { righe, mancanti, totaleMancante } = speseFisseDelMese(presetUscite, usciteDelMese);

  return (
    <section className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md flex flex-col">
      <h2 className="font-bold text-ink font-display text-base flex items-center gap-2">
        <Repeat className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
        Spese fisse del mese
      </h2>
      {righe.length === 0 ? (
        <p className="text-xs text-ink-soft mt-3">Nessuna uscita ricorrente impostata: aggiungile in Impostazioni.</p>
      ) : (
        <>
          <ul className="mt-4 space-y-2 flex-1 overflow-y-auto max-h-80">
            {righe.map(({ preset, pagata }) => (
              <li key={preset.id} className="flex items-center gap-2 text-xs">
                {pagata !== null
                  ? <CheckCircle2 className="w-4 h-4 text-up shrink-0" aria-label="Registrata" />
                  : <Circle className="w-4 h-4 text-ink-soft shrink-0" aria-label="Da registrare" />}
                <span className="font-semibold text-ink truncate flex-1">{preset.nome}</span>
                <span className="text-ink-soft whitespace-nowrap">
                  {pagata !== null ? <EuroAmount value={pagata} /> : meseInCorso ? `il ${preset.giornoDelMese} · ${formatEuro(preset.importo)}` : 'non registrata'}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 pt-3 border-t border-hairline flex items-center justify-between gap-2">
            <span className="text-xs text-ink-soft">
              {mancanti.length === 0 ? 'Tutte registrate' : <>Mancano <strong className="text-ink">{formatEuro(totaleMancante)}</strong></>}
            </span>
            {meseInCorso && mancanti.length > 0 && (
              <button type="button" onClick={() => setAperto(true)}
                className="bg-orange-700 text-white font-bold text-xs px-3 py-1.5 rounded-xl transition hover:bg-orange-800 cursor-pointer">
                Aggiungi le mancanti
              </button>
            )}
          </div>
        </>
      )}
      <Modal isOpen={aperto} onClose={() => setAperto(false)} title="Aggiungi uscite ricorrenti">
        <AggiungiUsciteRicorrentiForm onSaved={() => setAperto(false)} />
      </Modal>
    </section>
  );
}
