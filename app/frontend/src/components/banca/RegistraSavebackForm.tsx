import React, { useId, useState } from 'react';
import { Calendar, Check, LineChart } from 'lucide-react';
import { useFinanceData } from '../../context/FinanceDataContext';
import { useProdottiSaveback } from '../../hooks/useProdottiSaveback';
import { meseLabelBroker, valoreCampoBroker } from '../../utils/investimentiRicorrenti';
import { formatEuro } from '../../utils/format';
import AmountHero from '../AmountHero';
import CampiMancanti from '../CampiMancanti';
import DropdownMenu from '../DropdownMenu';
import PiedeModulo from '../PiedeModulo';

const SCHEDA = 'Trade Republic';

interface RegistraSavebackFormProps {
  onSaved: () => void | Promise<void>;
  /** Mese (0-11) e anno dell'accredito in banca, e importo del movimento. */
  iniziale: { meseIdx: number; anno: number; importo: number };
}

/**
 * Registra un accredito di Trade Republic come saveback invece che come
 * entrata: stessa scrittura della Verifica mensile, cioè importo nella colonna
 * Savebacks del mese di accredito e riferimento nello strumento scelto
 * ("=52+U24"). Se il mese ha già un saveback (es. messo dalla Verifica
 * mensile) non riscrive niente: si può solo segnare il movimento.
 */
export default function RegistraSavebackForm({ onSaved, iniziale }: RegistraSavebackFormProps) {
  const importoId = useId();
  const { data, accessToken, spreadsheetId, refreshData } = useFinanceData();
  const { prodotti, prodotto, setProdotto, errore: erroreProdotti } = useProdottiSaveback();
  const mesi = [-1, 0, 1].map(d => meseLabelBroker(new Date(iniziale.anno, iniziale.meseIdx + d, 1)));
  const [mese, setMese] = useState(mesi[1]);
  const [importo, setImporto] = useState(String(iniziale.importo));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const presente = valoreCampoBroker(data, SCHEDA, 'savebacks', mese);
  const isValid = Number(importo) > 0 && Boolean(prodotto);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || isSaving || presente !== null) return;
    if (!accessToken || !spreadsheetId) {
      setError('L\'accesso a Google è scaduto: esci, rientra e riprova.');
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const { writeVerificaMensileToSheet } = await import('../../lib/sheetsService');
      await writeVerificaMensileToSheet(accessToken, spreadsheetId, SCHEDA, [
        { intestazione: 'Savebacks', meseLabel: mese, valore: Number(importo), prodotto }
      ]);
    } catch (err: any) {
      setError(err?.message || 'Non sono riuscito a scrivere sul foglio Google. Riprova.');
      setIsSaving(false);
      return;
    }
    // Prima si segna il movimento, poi si rilegge il foglio (totali e rendimenti
    // li calcolano le formule): al contrario ricomparirebbe tra i da confermare.
    await onSaved();
    refreshData();
  };

  const labelClass = 'block text-2xs font-bold text-ink-soft uppercase mb-1.5 tracking-wider';
  const pulsanteClass = 'w-full flex items-center justify-center gap-2 py-3 bg-sky-700 hover:bg-sky-800 text-white font-bold text-sm rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {presente === null && <AmountHero id={importoId} label="Saveback" value={importo} onChange={setImporto} quickAmounts={[]} />}

      <div>
        <p className={labelClass}>Mese di accredito</p>
        <DropdownMenu
          icon={Calendar}
          label="Mese di accredito"
          accent="sky"
          fullWidth
          hideLabel
          borderless
          value={mese}
          displayValue={mese}
          options={mesi}
          onSelect={setMese}
        />
      </div>

      {presente !== null ? (
        <>
          <p className="p-3 rounded-2xl bg-canvas dark:bg-white/5 text-sm text-ink dark:text-slate-200">
            Il saveback di {mese} è già inserito: <strong className="tabular-nums">{formatEuro(presente)}</strong>.
          </p>
          <PiedeModulo>
            <button type="button" onClick={onSaved} className={pulsanteClass}>
              <Check className="w-4 h-4" strokeWidth={3} />
              È lo stesso, non aggiungere niente
            </button>
          </PiedeModulo>
        </>
      ) : (
        <>
          <div>
            <p className={labelClass}>Investito in</p>
            <DropdownMenu
              icon={LineChart}
              label="Strumento"
              accent="sky"
              fullWidth
              hideLabel
              borderless
              value={prodotto}
              displayValue={prodotto || (prodotti || erroreProdotti ? 'Scegli lo strumento' : 'Caricamento...')}
              options={prodotti ?? []}
              onSelect={setProdotto}
            />
            <p className="mt-1.5 text-2xs text-ink-soft">Si somma al contributo del mese. Non viene contato tra le entrate.</p>
          </div>
          <PiedeModulo>
            {(error || erroreProdotti) && <p role="alert" className="text-xs text-down font-semibold">{error || erroreProdotti}</p>}
            <CampiMancanti campi={[[Number(importo) > 0, 'importo'], [prodotto, 'strumento']]} />
            <button type="submit" disabled={!isValid || isSaving} className={pulsanteClass}>
              {isSaving ? 'Salvataggio...' : 'Aggiungi Saveback'}
            </button>
          </PiedeModulo>
        </>
      )}
    </form>
  );
}
