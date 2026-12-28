import React from 'react';
import { createPortal } from 'react-dom';
import { Plus } from 'lucide-react';
import { useNascondiAggiunta } from '../hooks/useBolleAperte';

interface FloatingAddButtonProps {
  label: string;
  onClick: () => void;
  /** Classi colore del bottone (sfondo + hover), una per pagina. */
  colorClass: string;
}

/**
 * Bottone "Aggiungi ..." fisso in basso a destra, comune a tutte le pagine.
 * Su mobile è un cerchio con il solo "+" al centro della barra di navigazione in
 * basso, che sporge sopra il suo bordo (stesse misure in AggiungiDatoBubbles), così non copre mai le cifre; da md in su mostra anche l'etichetta. Reso in portal su body: le
 * pagine hanno animazioni d'ingresso con transform, che renderebbero il
 * `fixed` relativo alla pagina invece che alla finestra.
 */

export default function FloatingAddButton({ label, onClick, colorClass }: FloatingAddButtonProps) {
  const nascosto = useNascondiAggiunta();
  return createPortal(
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      tabIndex={nascosto ? -1 : undefined}
      aria-hidden={nascosto || undefined}
      className={`fixed z-40 max-md:left-1/2 max-md:-translate-x-1/2 bottom-[calc(max(1.25rem,env(safe-area-inset-bottom))+0.75rem)] md:right-8 md:bottom-8 inline-flex items-center justify-center gap-2 w-14 h-14 md:w-auto md:h-auto md:px-5 md:py-3.5 rounded-full text-white text-sm font-bold shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer ${colorClass} ${nascosto ? 'scale-0 opacity-0 pointer-events-none' : ''}`}
    >
      <Plus className="w-7 h-7 md:w-4 md:h-4" />
      <span className="hidden md:inline">{label}</span>
    </button>,
    document.body
  );
}
