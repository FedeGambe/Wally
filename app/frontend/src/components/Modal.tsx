import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useIsMobile } from '../hooks/useIsMobile';
import { useIndietroChiude } from '../hooks/useCronologia';

/**
 * Popup centrato (o a tutto schermo, vedi fullScreen/fullScreenOnMobile) — usato dai form di
 * inserimento manuale (Aggiungi Uscita/Entrata/...). A differenza di
 * SlideOverPanel (che scorre da destra, per pannelli di dettaglio/lettura),
 * questo è pensato per form brevi e azioni puntuali.
 */
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** Popup a tutto schermo invece che centrato in una card piccola — per
   * editor più ampi (es. Impostazioni → Dati Base) dove il form breve non basta. */
  fullScreen?: boolean;
  /** Larghezza massima della card centrata (ignorata se fullScreen). Default 'max-w-md'. */
  maxWidthClass?: string;
  /** Sfocatura più forte del contenuto sotto l'overlay (di base è già sfocato). */
  blurBackdrop?: boolean;
  /** Se presente, mostra un pulsante "indietro" prima del titolo (es. per tornare
   * al selettore di AggiungiDatoModal senza chiudere il popup). */
  onBack?: () => void;
  /** Toglie i bordi della card, dell'header e dei bottoni indietro/chiudi,
   * lasciando solo lo sfondo/ombra a delimitare il popup. Default false: non
   * tocca l'aspetto degli altri popup che usano questo componente. */
  borderless?: boolean;
  /** A tutto schermo solo su telefono (sotto md), centrato da md in su: per i form
   * di inserimento, che in una card piccola su telefono restano stretti. Su
   * telefono il pannello sale dal basso e rispetta le aree sicure (notch, barra home). */
  fullScreenOnMobile?: boolean;
  /** Popup di sola consultazione: filtri e ricerca non sono dati da salvare, si
   * chiude senza chiedere conferma. */
  consultazione?: boolean;
}

export default function Modal({ isOpen, onClose, title, children, fullScreen: fullScreenProp = false, maxWidthClass = 'max-w-md', blurBackdrop = false, onBack, borderless = false, fullScreenOnMobile = false, consultazione = false }: ModalProps) {
  const isPhone = useIsMobile(768);
  const mobileFull = fullScreenOnMobile && isPhone && !fullScreenProp;
  const fullScreen = fullScreenProp || mobileFull;
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // Form a tutto schermo su telefono: se dopo il primo tocco qualcosa è cambiato,
  // chiudere (X, indietro, Esc) chiede prima conferma. Il salvataggio non passa da
  // qui: i form chiamano direttamente l'onClose della pagina.
  const [conferma, setConferma] = useState(false);
  const inizio = useRef<string | null>(null);
  const ultimo = useRef({ onClose, conferma });
  ultimo.current = { onClose, conferma };
  // Null se non ci sono ancora campi (es. una scelta prima del modulo): si riparte dal tocco dopo.
  const valori = () => {
    const campi = Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>('input, textarea, select, [aria-haspopup="listbox"], [aria-checked]') ?? []
    );
    return campi.length === 0 ? null : campi.map(el => {
      if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) return el.checked;
      return 'value' in el && el.tagName !== 'BUTTON' ? el.value : el.getAttribute('aria-checked') ?? el.textContent;
    }).join('|');
  };
  const segnaInizio = () => { if (mobileFull && !consultazione && inizio.current === null) inizio.current = valori(); };
  const chiudiConControllo = useCallback(() => {
    if (ultimo.current.conferma) setConferma(false);
    else if (inizio.current !== null && inizio.current !== valori()) setConferma(true);
    else ultimo.current.onClose();
  }, []);
  const chiudi = mobileFull ? chiudiConControllo : onClose;
  useEffect(() => {
    inizio.current = null;
    setConferma(false);
  }, [isOpen]);

  useFocusTrap(isOpen, chiudi, panelRef);
  useIndietroChiude(isOpen, chiudi);

  // Reso in portal su document.body (come DropdownMenu): se non lo facessimo,
  // aprendo il popup da dentro una card "bg-white" (es. Impostazioni) il tema
  // scuro applica una regola CSS pensata per box ANNIDATI dentro altri box
  // bianchi (.glass-theme .bg-white .bg-white — sfumatura gialla, quasi
  // trasparente): il popup risultava piccolo e giallastro invece che a schermo
  // intero. Il fullscreen usa in più colori "arbitrari" (bg-[#...]) invece dei
  // nomi semantici bg-white/bg-canvas, che quelle regole CSS globali
  // (index.css, tutte con !important) intercettano per nome di classe.
  // Nel tema scuro pannello e testata prendono il vetro della sidebar
  // (.fondo-popup / .testata-popup in index.css, legate a html.dark perché il
  // portal sta fuori dal contenitore .glass-theme).
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Velo sotto il popup: sempre sfocato, altrimenti cifre e card della
              pagina si leggono attraverso il vetro del popup e fanno confusione.
              L'opacità animata è quella del velo intero (colore già al 60%),
              non solo del colore, così la sfocatura entra ed esce insieme. */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className={`fixed inset-0 bg-slate-900/60 dark:bg-slate-950/60 z-[70] ${blurBackdrop ? 'backdrop-blur-lg' : 'backdrop-blur-md'}`}
          />
          <div
            className={`fixed inset-0 z-[71] ${fullScreen ? '' : 'flex items-center justify-center p-4'}`}
            onClick={onClose}
          >
            <motion.div
              ref={panelRef}
              onPointerDownCapture={segnaInizio}
              onKeyDownCapture={segnaInizio}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              initial={mobileFull ? { opacity: 0, y: 40 } : fullScreen ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 10 }}
              animate={mobileFull ? { opacity: 1, y: 0 } : fullScreen ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={mobileFull ? { opacity: 0, y: 40 } : fullScreen ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className={
                fullScreen
                  ? 'fondo-popup w-full h-full bg-[#ffffff] dark:bg-[#0b0f19] flex flex-col outline-hidden'
                  : `fondo-popup w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0b0f19] rounded-3xl shadow-2xl outline-hidden ${borderless ? '' : 'border border-hairline dark:border-white/10'}`
              }
            >
              <div className={`p-5 flex items-center gap-2.5 shrink-0 sticky top-0 z-10 testata-popup bg-[#ffffff] dark:bg-[#0b0f19] ${fullScreen ? '' : 'rounded-t-3xl'} ${mobileFull ? 'pt-[max(1.25rem,env(safe-area-inset-top))]' : ''} ${borderless ? '' : 'border-b border-hairline dark:border-white/10'}`}>
                {onBack && (
                  <button
                    onClick={onBack}
                    aria-label="Indietro"
                    className={`w-9 h-9 rounded-xl bg-canvas dark:bg-white/5 hover:bg-hairline/60 dark:hover:bg-white/10 flex items-center justify-center text-ink dark:text-slate-200 transition-colors cursor-pointer shrink-0 ${borderless ? '' : 'border border-hairline dark:border-white/10'}`}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}
                <h3 id={titleId} className="text-base font-bold text-ink dark:text-slate-100 font-display flex-1">{title}</h3>
                <button
                  onClick={chiudi}
                  aria-label="Chiudi"
                  className={`w-9 h-9 rounded-xl bg-down/15 hover:bg-down/25 flex items-center justify-center text-rose-600 dark:text-rose-400 transition-colors cursor-pointer shrink-0 ${borderless ? '' : 'border border-down/30'}`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className={`p-5 ${fullScreen ? 'flex-1 overflow-y-auto' : ''} ${mobileFull ? 'pb-[max(1.25rem,env(safe-area-inset-bottom))]' : ''}`}>{children}</div>
              {conferma && (
                <div className="fixed inset-0 z-20 flex flex-col justify-end bg-slate-950/60 animate-fadeIn">
                  <div role="alertdialog" aria-label="Dati non salvati" className="dropdown-menu-panel dropdown-menu-foglio rounded-t-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3">
                    <p className="text-sm font-bold text-ink dark:text-slate-100">Hai dati non salvati. Vuoi scartarli?</p>
                    <button type="button" autoFocus onClick={() => setConferma(false)}
                      className="w-full py-3 rounded-xl bg-accent-strong text-white text-sm font-bold cursor-pointer">
                      Continua a compilare
                    </button>
                    <button type="button" onClick={onClose}
                      className="w-full py-3 rounded-xl border border-down/40 text-down text-sm font-bold cursor-pointer">
                      Scarta
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
