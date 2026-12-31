import React from 'react';

/**
 * Fondo di un modulo: errore, campi mancanti e pulsante di conferma. Su telefono resta
 * attaccato in basso mentre si scorre, così il pulsante si vede sempre; da md in su
 * sta in fondo al modulo come prima. I colori sono scritti per esteso perché
 * bg-white, nei popup, viene cambiato da index.css; i margini negativi annullano lo
 * spazio interno di Modal.tsx, così il piede arriva fino al bordo dello schermo.
 */
export default function PiedeModulo({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-2.5 max-md:sticky max-md:bottom-[calc(-1*max(1.25rem,env(safe-area-inset-bottom)))] max-md:mb-[calc(-1*max(1.25rem,env(safe-area-inset-bottom)))] max-md:z-10 max-md:-mx-5 max-md:px-5 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:border-t max-md:border-hairline dark:max-md:border-white/10 max-md:bg-[#ffffff] dark:max-md:bg-[#0b0f19]">
      {children}
    </div>
  );
}
