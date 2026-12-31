import React from 'react';
import { formatEuro } from '../utils/format';

/**
 * Cifra euro per i numeri "titolo" dei widget: parte intera a dimensione piena,
 * decimali + simbolo "€" più piccoli (dimensione relativa via em, si adatta a
 * qualunque font-size del contenitore, ma mai sotto gli 11px). Libera spazio prezioso su mobile senza
 * perdere precisione.
 */
export default function EuroAmount({ value }: { value: unknown }) {
  const formatted = formatEuro(value);
  const commaIndex = formatted.indexOf(',');
  if (commaIndex === -1) return <>{formatted}</>;
  return (
    <>
      {formatted.slice(0, commaIndex)}
      <span className="text-[max(0.6em,0.6875rem)]">{formatted.slice(commaIndex)}</span>
    </>
  );
}
