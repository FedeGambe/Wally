import React from 'react';
import { usePrevisioni } from '../../hooks/usePrevisioni';
import PrevisioniFineMese, { type Tipo } from '../previsioni/PrevisioniFineMese';
import { Riquadro, NonDisponibile } from '../previsioni/comune';
import { CalendarClock } from 'lucide-react';
import { CaricamentoWally } from '../LogoWally';

type Previsioni = Pick<ReturnType<typeof usePrevisioni>, 'risposta' | 'errore'>;

/** Il solo disegno, per chi ha già chiesto le previsioni (la scheda da telefono): una richiesta sola al backend. */
export function ChiusuraMeseVista({ tipo, risposta, errore }: { tipo: Tipo } & Previsioni) {
  if (risposta) return <PrevisioniFineMese tipo={tipo} arancio fineMese={risposta.fineMese} />;
  if (errore) return <Riquadro arancio icona={CalendarClock} titolo="Chiusura del mese"><NonDisponibile motivo={errore} /></Riquadro>;
  return <CaricamentoWally className="py-12" />;
}

/** Mese in corso: lo stesso grafico di Previsioni → Questo mese (spesa cumulata, stima di chiusura, soglia). */
export default function UsciteChiusuraMese({ tipo }: { tipo: Tipo }) {
  const { risposta, errore } = usePrevisioni();
  return <ChiusuraMeseVista tipo={tipo} risposta={risposta} errore={errore} />;
}
