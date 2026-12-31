import React, { useEffect, useMemo, useState } from 'react';
import { Bell, TriangleAlert } from 'lucide-react';
import Modal from './Modal';
import { ContenutoBanca, collegamentiInScadenza } from './banca/MovimentiBancaCard';
import SpeseFuoriNormaCard from './uscite/SpeseFuoriNormaCard';
import { useMovimentiBanca } from '../hooks/useMovimentiBanca';
import { useFinanceData } from '../context/FinanceDataContext';
import { speseFuoriNorma } from '../utils/speseFuoriNorma';
import { MESI_ITALIANI } from '../utils/date';

// Spese fuori dal normale già viste aprendo le notifiche ("chiave mese|macro|categoria"):
// restano nell'elenco per tutto il mese ma non contano più sulla campanella.
const CHIAVE_VISTE = 'sf_fuori_norma_viste';

// La Home apre le notifiche dalla riga "da confermare" (il popup sta nell'Header).
const EVENTO_APRI = 'wally-apri-notifiche';
export const apriNotifiche = () => window.dispatchEvent(new Event(EVENTO_APRI));

function leggiViste(): string[] {
  try {
    const viste = JSON.parse(localStorage.getItem(CHIAVE_VISTE) || '[]');
    return Array.isArray(viste) ? viste : [];
  } catch {
    return [];
  }
}

/**
 * Notifiche su telefono: campanella nell'Header con il numero di cose da guardare
 * (movimenti da confermare, consensi in scadenza, errori, spese fuori dal normale non
 * ancora viste). Nel popup ci sono "Dalla banca", che su computer sta nella Home, e le
 * spese fuori dal normale del mese in corso, che su computer stanno in Uscite. L'hook sta qui e non nel popup: la
 * registrazione automatica dei movimenti deve partire anche a popup chiuso.
 */
export default function Notifiche({ theme, onApriUscite }: { theme: 'dark' | 'light'; onApriUscite?: () => void }) {
  const banca = useMovimentiBanca();
  // Di ritorno dal consenso della banca (?banca=...) si apre da solo per mostrare l'esito.
  const [aperto, setAperto] = useState(() => new URLSearchParams(window.location.search).has('banca'));

  useEffect(() => {
    const apri = () => setAperto(true);
    window.addEventListener(EVENTO_APRI, apri);
    return () => window.removeEventListener(EVENTO_APRI, apri);
  }, []);

  const { data } = useFinanceData();
  const oggi = new Date();
  const chiaveMese = oggi.getFullYear() * 12 + oggi.getMonth();
  const fuoriNorma = useMemo(() => speseFuoriNorma(data.uscite, chiaveMese), [data.uscite, chiaveMese]);
  const [viste, setViste] = useState(leggiViste);
  const idFuoriNorma = fuoriNorma.map(s => `${chiaveMese}|${s.macroCategoria}|${s.categoria}`);
  const nuove = idFuoriNorma.filter(id => !viste.includes(id));
  useEffect(() => {
    if (!aperto || nuove.length === 0) return;
    // Quelle dei mesi passati non servono più.
    const aggiornate = [...viste.filter(id => id.startsWith(`${chiaveMese}|`)), ...nuove];
    setViste(aggiornate);
    try { localStorage.setItem(CHIAVE_VISTE, JSON.stringify(aggiornate)); } catch { /* si riproporranno alla prossima apertura */ }
  }, [aperto, nuove.length]);

  const numero = nuove.length + (banca.attivo
    ? banca.daConfermare.length + collegamentiInScadenza(banca.collegamenti).length + (banca.errore ? 1 : 0)
    : 0);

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
        <div className={`space-y-8 ${theme === 'dark' ? 'glass-theme' : ''}`}>
          <ContenutoBanca banca={banca} inPopup vuoto={fuoriNorma.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-soft">Nessuna notifica. Qui arrivano i movimenti delle banche collegate e le spese fuori dal normale.</p>
          )} />
          {fuoriNorma.length > 0 && (
            <section>
              <h2 className="flex items-center gap-2 mb-1 text-lg font-bold font-display text-ink">
                <TriangleAlert className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
                Fuori dal normale
              </h2>
              <p className="mb-3 text-xs text-ink-soft">Categorie con una spesa molto sopra i 12 mesi prima. Tocca per aprire Uscite.</p>
              <SpeseFuoriNormaCard incorporata spese={fuoriNorma} periodo={`${MESI_ITALIANI[oggi.getMonth()].toLowerCase()} ${oggi.getFullYear()}`}
                categoriaScelta="" onScegli={() => { setAperto(false); onApriUscite?.(); }} />
            </section>
          )}
        </div>
      </Modal>
    </>
  );
}
