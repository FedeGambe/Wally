import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  ArrowUpRight,
  ArrowDownLeft,
  Coins,
  TrendingUp,
  Gauge,
  Ellipsis,
  Fuel,
  Percent,
  Sparkles,
  Landmark,
  PiggyBank
} from 'lucide-react';
import type { InvestimentiTab } from '../pages/Investimenti';
import { useBolleAperte, setBolleAperte } from '../hooks/useBolleAperte';
import { useIndietroChiude } from '../hooks/useCronologia';

/**
 * Barra di navigazione in basso, solo su telefono (sotto md). Quattro voci:
 * Home, Transazioni, Investimenti, Altro, con al centro il posto per il "+", più
 * grande e sporgente sopra la barra (FloatingAddButton / AggiungiDatoBubbles, in
 * portal). Impostazioni è nell'Header.
 * Tutte tranne Home non aprono subito una pagina: fanno uscire con un'animazione dei
 * pallini sopra la barra (Entrate/Uscite; Cruscotto, Rendimenti, Conti, Fondo pensione;
 * Patrimonio, Previsioni, Analisi consumi), che si chiudono toccando fuori o con Esc.
 * Per questo su telefono la pagina Investimenti non mostra la sua barra delle schede in alto.
 */

interface MobileBottomNavProps {
  activeView: string;
  setActiveView: (view: string) => void;
  investimentiTab: InvestimentiTab;
  setInvestimentiTab: (tab: InvestimentiTab) => void;
}

type Gruppo = 'transazioni' | 'investimenti' | 'altro';

interface Pallino {
  id: string;
  label: string;
  icon: React.ElementType;
  colorClass: string;
  /** Spostamento finale rispetto al centro della voce, in px: escono a ventaglio verso l'alto,
   *  abbastanza da stare tutti (etichetta compresa) sopra la barra e sopra il "+" che sporge. */
  x: number;
  y: number;
}

const PALLINI: Record<Gruppo, Pallino[]> = {
  transazioni: [
    { id: 'entrate', label: 'Entrate', icon: ArrowUpRight, colorClass: 'bg-emerald-400 text-slate-950!', x: -40, y: -124 },
    { id: 'uscite', label: 'Uscite', icon: ArrowDownLeft, colorClass: 'bg-orange-600', x: 40, y: -124 }
  ],
  // Investimenti e Altro stanno a destra: l'arco è spostato a sinistra per non far
  // uscire dallo schermo il pallino più a destra, anche a 320px di larghezza.
  investimenti: [
    { id: 'cruscotto', label: 'Cruscotto', icon: Gauge, colorClass: 'bg-sky-500', x: -92, y: -132 },
    { id: 'rendimenti', label: 'Rendimenti', icon: Percent, colorClass: 'bg-sky-500', x: -54, y: -210 },
    { id: 'conti', label: 'Conti', icon: Landmark, colorClass: 'bg-sky-500', x: 24, y: -210 },
    { id: 'pensione', label: 'Fondo pensione', icon: PiggyBank, colorClass: 'bg-sky-500', x: 58, y: -126 }
  ],
  altro: [
    { id: 'patrimonio', label: 'Patrimonio', icon: Coins, colorClass: 'bg-yellow-400 text-slate-950!', x: -116, y: -124 },
    { id: 'previsioni', label: 'Previsioni', icon: Sparkles, colorClass: 'bg-violet-600', x: -58, y: -204 },
    { id: 'consumi', label: 'Analisi consumi', icon: Fuel, colorClass: 'bg-rose-600', x: 0, y: -124 }
  ]
};

const VOCI: { id: string; label: string; icon: React.ElementType; gruppo?: Gruppo }[] = [
  { id: 'panoramica', label: 'Home', icon: LayoutDashboard },
  { id: 'transazioni', label: 'Transazioni', icon: ArrowLeftRight, gruppo: 'transazioni' },
  { id: 'investimenti', label: 'Investimenti', icon: TrendingUp, gruppo: 'investimenti' },
  { id: 'altro', label: 'Altro', icon: Ellipsis, gruppo: 'altro' }
];

// Colore dell'icona della voce attiva, per pagina.
const COLORE_ATTIVO: Record<string, string> = {
  panoramica: 'text-accent',
  entrate: 'text-up',
  uscite: 'text-orange-600',
  patrimonio: 'text-amber-500',
  investimenti: 'text-sky-500',
  previsioni: 'text-violet-500',
  consumi: 'text-down'
};

// Bordo superiore della barra: dritto, poi una gobba che gira attorno al "+" a 6px di
// distanza (raggio 34 = 28 del bottone + 6) con due raccordi da 12px. Origine: metà del
// bordo alto; il centro del "+" sta 14,5px sotto. Larghissimo, così copre ogni schermo:
// quello che avanza esce dai lati. Se cambiano misure o altezza del "+" (FloatingAddButton,
// AggiungiDatoBubbles) o della barra, va ricalcolato.
const SAGOMA = 'M-2000 0 H-37.6 A12 12 0 0 0 -27.8 -5.1 A34 34 0 0 1 27.8 -5.1 A12 12 0 0 0 37.6 0 H2000 V400 H-2000 Z';

export default function MobileBottomNav({ activeView, setActiveView, investimentiTab, setInvestimentiTab }: MobileBottomNavProps) {
  // Stato condiviso con il "+" della Home: aprire un menu a pallini chiude l'altro.
  const menu = useBolleAperte();
  const aperto: Gruppo | null = menu === 'aggiungi' ? null : menu;
  const setAperto = (g: Gruppo | null) => setBolleAperte(g);

  useEffect(() => {
    if (!aperto) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setAperto(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aperto]);

  useIndietroChiude(aperto !== null, () => setAperto(null));

  const vai = (view: string) => {
    setAperto(null);
    setActiveView(view);
  };

  const scegliPallino = (gruppo: Gruppo, id: string) => {
    if (gruppo === 'investimenti') {
      setInvestimentiTab(id as InvestimentiTab);
      vai('investimenti');
    } else {
      vai(id);
    }
  };

  // Pagina che la voce rappresenta in questo momento: Transazioni e Altro valgono per
  // le pagine dei loro pallini.
  const paginaDellaVoce = (id: string) =>
    activeView === id || ((id === 'transazioni' || id === 'altro') && PALLINI[id].some(p => p.id === activeView)) ? activeView : null;

  const isPallinoAttivo = (gruppo: Gruppo, id: string) =>
    gruppo === 'investimenti' ? activeView === 'investimenti' && investimentiTab === id : activeView === id;

  return (
    <>
      {/* Velo per chiudere i pallini toccando fuori: sta fuori dalla barra perché il
          backdrop-filter della barra renderebbe il `fixed` relativo a lei. */}
      <AnimatePresence>
        {aperto && (
          <motion.div
            key="velo"
            className="md:hidden fixed inset-0 z-40 bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setAperto(null)}
          />
        )}
      </AnimatePresence>

      <nav
        aria-label="Navigazione principale"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex justify-around items-center pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] px-2 select-none"
      >
        <svg aria-hidden="true" className="absolute left-1/2 top-0 w-px h-px overflow-visible pointer-events-none">
          <path className="sfondo-barra" d={SAGOMA} />
        </svg>
        {VOCI.map((item, i) => {
          const Icon = item.icon;
          const gruppo = item.gruppo;
          const isOpen = gruppo !== undefined && aperto === gruppo;
          const pagina = paginaDellaVoce(item.id);
          const isActive = pagina !== null;
          const iconClass = isOpen ? 'text-ink' : isActive ? COLORE_ATTIVO[pagina] : 'text-ink-soft';

          return (
            <React.Fragment key={item.id}>
            {/* Posto del "+" */}
            {i === 2 && <div className="flex-1" aria-hidden="true" />}
            <div className="relative flex-1 flex justify-center">
              {gruppo && (
                <AnimatePresence>
                  {isOpen && PALLINI[gruppo].map((p, i) => {
                    const PIcon = p.icon;
                    const attivo = isPallinoAttivo(gruppo, p.id);
                    return (
                      <motion.button
                        key={p.id}
                        type="button"
                        onClick={() => scegliPallino(gruppo, p.id)}
                        aria-label={p.label}
                        aria-current={attivo ? 'page' : undefined}
                        className="pallino-nav absolute left-1/2 top-0 -ml-10 w-20 flex flex-col items-center cursor-pointer"
                        initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                        animate={{ x: p.x, y: p.y, scale: 1, opacity: 1 }}
                        exit={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 26, delay: i * 0.04 }}
                      >
                        <span className={`w-14 h-14 rounded-full ${p.colorClass} text-white flex items-center justify-center shadow-lg ring-4 ${attivo ? 'pallino-attivo ring-white' : 'ring-white/50 dark:ring-slate-900/60'}`}>
                          <PIcon className="w-6 h-6" />
                        </span>
                        <span className="mt-1 text-2xs font-bold text-white text-center leading-tight drop-shadow">{p.label}</span>
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              )}

              <button
                type="button"
                onClick={() => (gruppo ? setAperto(aperto === gruppo ? null : gruppo) : vai(item.id))}
                aria-current={!gruppo && isActive ? 'page' : undefined}
                aria-expanded={gruppo ? isOpen : undefined}
                className="flex flex-col items-center justify-center w-full py-1 cursor-pointer transition-all"
              >
                <motion.span
                  animate={gruppo ? { rotate: isOpen ? 90 : 0 } : undefined}
                  transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                  className="flex"
                >
                  <Icon className={`w-5 h-5 ${iconClass}`} />
                </motion.span>
                <span className={`text-3xs mt-0.5 tracking-tighter ${isActive ? 'text-ink font-extrabold' : 'text-ink-soft'}`}>
                  {item.label}
                </span>
              </button>
            </div>
            </React.Fragment>
          );
        })}
      </nav>
    </>
  );
}
