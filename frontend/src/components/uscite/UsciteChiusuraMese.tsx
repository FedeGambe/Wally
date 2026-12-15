import React from 'react';
import { usePrevisioni } from '../../hooks/usePrevisioni';
import PrevisioniFineMese, { type Tipo } from '../previsioni/PrevisioniFineMese';
import { Riquadro, NonDisponibile } from '../previsioni/comune';
import { CalendarClock } from 'lucide-react';

/** Mese in corso: lo stesso grafico di Previsioni → Questo mese (spesa cumulata, stima di chiusura, soglia). */
export default function UsciteChiusuraMese({ tipo }: { tipo: Tipo }) {
  const { risposta, errore } = usePrevisioni();
  if (risposta) return <PrevisioniFineMese tipo={tipo} arancio fineMese={risposta.fineMese} />;
  if (errore) return <Riquadro arancio icona={CalendarClock} titolo="Chiusura del mese"><NonDisponibile motivo={errore} /></Riquadro>;
  return (
    <div className="flex items-center justify-center py-12">
      <div className="w-8 h-8 border-2 border-hairline border-t-orange-600 rounded-full animate-spin" />
    </div>
  );
}
