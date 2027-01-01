import React, { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { formattaIban } from '../../utils/iban';

/** Gli IBAN di un conto, ognuno con il pulsante per copiarlo (senza spazi). Senza IBAN non mostra niente. */
export default function IbanConto({ iban, className = '' }: { iban: string[]; className?: string }) {
  const [copiato, setCopiato] = useState<string | null>(null);
  useEffect(() => {
    if (!copiato) return;
    const t = setTimeout(() => setCopiato(null), 2000);
    return () => clearTimeout(t);
  }, [copiato]);

  if (iban.length === 0) return null;
  return (
    <div className={className}>
      {iban.map(i => (
        <div key={i} className="flex items-center justify-between gap-3">
          <span className="min-w-0 text-xs text-ink-soft font-medium">
            IBAN <span className="font-bold text-ink tabular-nums select-text">{formattaIban(i)}</span>
          </span>
          {/* Se il browser nega gli appunti l'IBAN resta selezionabile a mano */}
          <button type="button" onClick={() => navigator.clipboard?.writeText(i).then(() => setCopiato(i), () => {})}
            aria-label={`Copia IBAN ${formattaIban(i)}`}
            className="flex items-center gap-1.5 shrink-0 min-h-11 px-3 rounded-xl text-xs font-bold text-ink-soft hover:text-ink hover:bg-canvas dark:hover:bg-white/10 cursor-pointer">
            {copiato === i ? <Check className="w-4 h-4 text-up" /> : <Copy className="w-4 h-4" />}
            <span aria-live="polite">{copiato === i ? 'Copiato' : 'Copia'}</span>
          </button>
        </div>
      ))}
    </div>
  );
}
