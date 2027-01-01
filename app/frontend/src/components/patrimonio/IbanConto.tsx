import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check } from 'lucide-react';
import { formattaIban } from '../../utils/iban';

/** Gli IBAN di un conto: un clic sull'IBAN lo copia (senza spazi) e al suo posto compare per un attimo "Copiato". Senza IBAN non mostra niente. */
export default function IbanConto({ iban, className = '' }: { iban: string[]; className?: string }) {
  const [esito, setEsito] = useState<{ iban: string; riuscito: boolean } | null>(null);
  useEffect(() => {
    if (!esito) return;
    const t = setTimeout(() => setEsito(null), 1500);
    return () => clearTimeout(t);
  }, [esito]);

  const copia = async (i: string) => {
    try {
      await navigator.clipboard.writeText(i);
      setEsito({ iban: i, riuscito: true });
    } catch {
      setEsito({ iban: i, riuscito: false }); // il browser può negare gli appunti
    }
  };

  if (iban.length === 0) return null;
  return (
    <div className={className}>
      {iban.map(i => {
        const suo = esito?.iban === i ? esito : null;
        return (
          <button key={i} type="button" onClick={() => copia(i)} title="Clicca per copiare" aria-label={`Copia IBAN ${formattaIban(i)}`}
            className="group flex items-center gap-1.5 max-w-full min-h-11 md:min-h-8 text-left text-xs text-ink-soft font-medium cursor-pointer">
            IBAN
            {/* IBAN e messaggio stanno nella stessa cella: la riga non cambia misura */}
            <span className="grid min-w-0 items-center">
              <motion.span animate={{ opacity: suo ? 0 : 1, y: suo ? -6 : 0 }} transition={{ duration: 0.2 }}
                className="[grid-area:1/1] font-bold text-ink tabular-nums underline-offset-4 decoration-dotted group-hover:underline">
                {formattaIban(i)}
              </motion.span>
              <AnimatePresence>
                {suo && (
                  <motion.span initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.2 }}
                    className={`[grid-area:1/1] flex items-center gap-1 font-bold ${suo.riuscito ? 'text-up' : 'text-down'}`}>
                    {suo.riuscito && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 20 }}><Check className="w-4 h-4" /></motion.span>}
                    {suo.riuscito ? 'Copiato' : 'Copia non riuscita'}
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          </button>
        );
      })}
      <span className="sr-only" aria-live="polite">{esito && (esito.riuscito ? 'IBAN copiato' : 'Copia non riuscita')}</span>
    </div>
  );
}
