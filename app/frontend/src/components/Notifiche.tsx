import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import Modal from './Modal';
import { ContenutoBanca, collegamentiInScadenza } from './banca/MovimentiBancaCard';
import { useMovimentiBanca } from '../hooks/useMovimentiBanca';

/**
 * Notifiche su telefono: campanella nell'Header con il numero di cose da guardare
 * (movimenti da confermare, consensi in scadenza, errori) e popup con "Dalla banca",
 * che su computer sta invece nella Home. L'hook sta qui e non nel popup: la
 * registrazione automatica dei movimenti deve partire anche a popup chiuso.
 */
export default function Notifiche({ theme }: { theme: 'dark' | 'light' }) {
  const banca = useMovimentiBanca();
  // Di ritorno dal consenso della banca (?banca=...) si apre da solo per mostrare l'esito.
  const [aperto, setAperto] = useState(() => new URLSearchParams(window.location.search).has('banca'));
  const numero = banca.attivo
    ? banca.daConfermare.length + collegamentiInScadenza(banca.collegamenti).length + (banca.errore ? 1 : 0)
    : 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setAperto(true)}
        aria-label={numero > 0 ? `Notifiche, ${numero} da vedere` : 'Notifiche'}
        aria-haspopup="dialog"
        className="relative flex items-center justify-center w-10 h-10 rounded-lg text-ink-soft hover:bg-canvas cursor-pointer shrink-0"
      >
        <Bell className="w-5 h-5" />
        {numero > 0 && (
          <span aria-hidden="true" className="absolute top-0.5 right-0.5 min-w-4.5 h-4.5 px-1 rounded-full bg-accent-strong text-white text-3xs font-bold flex items-center justify-center">
            {numero > 99 ? '99+' : numero}
          </span>
        )}
      </button>
      <Modal isOpen={aperto} onClose={() => setAperto(false)} title="Notifiche" fullScreenOnMobile consultazione>
        {/* Il popup è in un portal fuori dal contenitore dell'app: senza glass-theme
            i testi perdono i colori del tema scuro. */}
        <div className={theme === 'dark' ? 'glass-theme' : undefined}>
          <ContenutoBanca banca={banca} inPopup />
        </div>
      </Modal>
    </>
  );
}
