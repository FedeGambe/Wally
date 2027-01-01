import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Coins, ShieldAlert, AlertTriangle, CreditCard, TrendingUp, Lock, CheckCircle2 } from 'lucide-react';
import { formatEuro, formatPercent } from '../../utils/format';
import type { ContoPatrimonio } from '../../data/mockData';
import IbanConto from './IbanConto';

// Estratto da Patrimonio.tsx: singola riga conto nell'elenco "Sintesi Situazione
// Conti", con pannello di dettaglio espandibile al click (saldo, quota
// investimenti/accantonamenti, soglia di allarme se configurata sul foglio).
// Capitale scelto con i pulsanti sopra l'elenco: con 'totale' a destra c'è il
// saldo, altrimenti la quota del conto in quel capitale.
export type FiltroCapitale = 'totale' | 'disponibile' | 'investito' | 'accantonato';

export const NOMI_FILTRO: Record<FiltroCapitale, string> = {
  totale: 'Totale',
  disponibile: 'Disponibile',
  investito: 'Investito',
  accantonato: 'Accantonato',
};

export function importoConto(conto: ContoPatrimonio, filtro: FiltroCapitale): number {
  if (filtro === 'disponibile') return conto.capitaleDisponibile;
  if (filtro === 'investito') return conto.capitaleInvestito;
  if (filtro === 'accantonato') return conto.capitaleImpegnato;
  return conto.capitaleTotale;
}

/** Di quanto il conto supera la soglia del foglio (allarme oltre il 100%); null se è nei limiti o senza soglia. */
export const eccessoSoglia = (conto: ContoPatrimonio): number | null =>
  Number(conto.allarmeSoglia) > 100 && Number.isFinite(conto.rimanenteSoglia) ? Math.abs(conto.rimanenteSoglia!) : null;

interface PatrimonioContoCardProps {
  conto: ContoPatrimonio;
  isSelected: boolean;
  onToggle: () => void;
  filtro?: FiltroCapitale;
  /** IBAN del conto, se è collegato alla banca */
  iban?: string[];
}

export default function PatrimonioContoCard({ conto, isSelected, onToggle, filtro = 'totale', iban = [] }: PatrimonioContoCardProps) {
  // Nel riepilogo sotto il nome, la quota del capitale scelto risalta
  const forte = (f: FiltroCapitale) => filtro === f ? 'text-ink' : 'text-ink-soft';
  const isUnderThreshold = conto.capitaleTotale < conto.sogliaAllarme;
  const limitRemaining = conto.sogliaAllarme - conto.capitaleTotale;

  // hasSoglia = true solo se il conto ha una soglia di allarme configurata sul
  // foglio Google Sheets (campi allarmeSoglia/rimanenteSoglia validi e non
  // entrambi a zero, che indica "soglia non impostata" più che "soglia
  // raggiunta a zero"). Se false, si usa il fallback isUnderThreshold
  // (confronto diretto capitaleTotale vs sogliaAllarme fissa).
  const hasSoglia =
    conto.allarmeSoglia !== undefined &&
    conto.allarmeSoglia !== null &&
    !isNaN(conto.allarmeSoglia) &&
    conto.rimanenteSoglia !== undefined &&
    conto.rimanenteSoglia !== null &&
    !isNaN(conto.rimanenteSoglia) &&
    !(Number(conto.allarmeSoglia) === 0 && Number(conto.rimanenteSoglia) === 0);

  // Icona del tipo di conto, a sinistra: contanti (monete), conto o carta (carta),
  // solo investimenti (grafico), solo vincolato (lucchetto). Trade Republic è sia
  // conto che investimenti: prevale il conto.
  const nome = (conto.categoria || '').toLowerCase();
  const IconaTipo = nome.includes('contant')
    ? Coins
    : (nome.includes('conto') || nome.includes('carta') || nome.includes('trade republic'))
      ? CreditCard
      : conto.capitaleInvestito > 0
        ? TrendingUp
        : conto.capitaleImpegnato > 0
          ? Lock
          : CreditCard;

  // Stato della soglia per il quadrato a destra (solo telefono): fuori soglia,
  // attenzione o ok; senza soglia sul foglio si usa il confronto col saldo.
  const stato: { classe: string; Icona: typeof AlertTriangle; testo: string } | null = hasSoglia
    ? conto.allarmeSoglia! > 100
      ? { classe: 'bg-down/15 text-down', Icona: AlertTriangle, testo: 'Fuori soglia' }
      : conto.allarmeSoglia! > 85
        ? { classe: 'bg-warn/15 text-warn', Icona: AlertTriangle, testo: 'Attenzione: vicino alla soglia' }
        : { classe: 'bg-up/15 text-up', Icona: CheckCircle2, testo: 'Nei limiti' }
    : isUnderThreshold
      ? { classe: 'bg-warn/15 text-warn', Icona: ShieldAlert, testo: `Sotto soglia: mancano ${formatEuro(limitRemaining)}` }
      : null;

  // Tipologie presenti nel conto, con i colori della torta
  const quote = [
    { nome: 'Disponibile', valore: conto.capitaleDisponibile, colore: '#10b981' },
    { nome: 'Investito', valore: conto.capitaleInvestito, colore: '#0ea5e9' },
    { nome: 'Accantonato', valore: conto.capitaleImpegnato, colore: '#f59e0b' },
  ].filter(q => q.valore > 0);
  const totaleQuote = quote.reduce((s, q) => s + q.valore, 0);
  const colori = quote.map(q => q.colore);

  return (
    <div
      id={`conto-row-${conto.id}`}
      className={`relative rounded-2xl border transition-all duration-200 ${isSelected
        ? 'border-slate-400 dark:border-slate-500'
        : 'border-slate-50 light:border-hairline dark:border-white/10 dark:hover:border-white/30'
        }`}
    >
      {/* Bordo sottile (e, nel tema scuro, alone esterno) col colore della tipologia, a destra: sfuma
          dal bordo grigio della card; con più tipologie si divide l'altezza. Il
          contenitore è 16px più largo, così la sfumatura non taglia l'alone. */}
      <span aria-hidden className="absolute -inset-[17px] z-10 pointer-events-none"
        style={{ maskImage: 'linear-gradient(to right, transparent 55%, black 90%)' }}>
        {colori.map((colore, i) => (
          <span key={colore} className="absolute inset-4 rounded-2xl border dark:shadow-[0_0_12px_var(--glow)]"
            style={{
              borderColor: `${colore}99`,
              ['--glow' as string]: `${colore}40`,
              clipPath: `inset(${i === 0 ? '-16px' : `${(i / colori.length) * 100}%`} -16px ${i === colori.length - 1 ? '-16px' : `${100 - ((i + 1) / colori.length) * 100}%`} 50%)`,
            }} />
        ))}
      </span>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isSelected}
        aria-controls={`conto-details-${conto.id}`}
        className="w-full text-left p-4 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-200"
      >
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-canvas dark:bg-white/10 text-ink-soft dark:text-slate-300">
            <IconaTipo className="w-5 h-5" />
          </div>
          <div className="text-left min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">{conto.categoria}</p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-2xs text-ink-soft font-medium">
              <span>Disponibile: <strong className={forte('disponibile')}>{formatEuro(conto.capitaleDisponibile)}</strong></span>
              {conto.capitaleInvestito > 0 && (
                <>
                  <span>•</span>
                  <span>Investito: <strong className={forte('investito')}>{formatEuro(conto.capitaleInvestito)}</strong></span>
                </>
              )}
              {conto.capitaleImpegnato > 0 && (
                <>
                  <span>•</span>
                  <span>Accantonato: <strong className={forte('accantonato')}>{formatEuro(conto.capitaleImpegnato)}</strong></span>
                </>
              )}
            </div>
          </div>
          {/* Telefono: stato della soglia come quadrato a destra, grande quanto l'icona */}
          {stato && (
            <div className={`sm:hidden w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stato.classe}`} title={stato.testo} role="img" aria-label={stato.testo}>
              <stato.Icona className="w-5 h-5" />
            </div>
          )}
        </div>

        <div className="hidden sm:flex items-center justify-end gap-4">
          {/* Threshold warnings alerts */}
          {hasSoglia ? (
            <div className="flex items-center shrink-0">
              {conto.allarmeSoglia! > 100 ? (
                <span className="inline-flex items-center gap-1.5 bg-down/15 text-down border border-down/30 text-3xs font-bold px-2.5 py-1 rounded-lg uppercase tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                  Fuori Soglia
                </span>
              ) : conto.allarmeSoglia! > 85 ? (
                <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-600 border border-amber-200 text-3xs font-bold px-2.5 py-1 rounded-lg uppercase tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                  Attenzione
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 bg-up/15 text-up border border-up/30 text-3xs font-bold px-2.5 py-1 rounded-lg uppercase tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Nei limiti
                </span>
              )}
            </div>
          ) : (
            isUnderThreshold && (
              <div className="text-right">
                <span className="inline-flex items-center gap-1 bg-amber-500/10 text-amber-600 text-3xs font-bold px-2 py-0.5 rounded-sm uppercase tracking-wide">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Sotto Soglia
                </span>
                <p className="text-3xs text-ink-soft font-mono mt-0.5">Mancano {formatEuro(limitRemaining)}</p>
              </div>
            )
          )}

          <div className="text-right shrink-0">
            <span className="text-ink-soft font-bold text-3xs uppercase block">{filtro === 'totale' ? 'Saldo' : NOMI_FILTRO[filtro]}</span>
            <span className="text-sm font-bold text-ink font-display block mt-0.5">
              {formatEuro(importoConto(conto, filtro))}
            </span>
          </div>
        </div>
      </button>

      {/* Expandable account details inline directly below */}
      <AnimatePresence initial={false}>
        {isSelected && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden rounded-b-2xl"
          >
            <div id={`conto-details-${conto.id}`} className="conto-panel-espanso px-5 pb-5 pt-4 border-t border-hairline dark:border-white/10 text-ink">
              {/* Le cifre sono già nella riga: qui come si divide il conto e quanto manca alla soglia */}
              <ul className="space-y-2.5 text-xs">
                {quote.map(q => (
                  <li key={q.nome}>
                    <span className="flex justify-between gap-3 font-medium text-ink-soft">{q.nome}
                      <span><strong className="font-bold text-ink">{formatEuro(q.valore)}</strong> · {formatPercent((q.valore / totaleQuote) * 100)}</span></span>
                    <span aria-hidden className="block mt-1.5 h-1.5 rounded-full bg-canvas dark:bg-white/10 overflow-hidden">
                      <span className="block h-full rounded-full" style={{ width: `${(q.valore / totaleQuote) * 100}%`, backgroundColor: q.colore }} />
                    </span>
                  </li>
                ))}
                {hasSoglia && (
                  <li className="flex justify-between gap-3 pt-1 font-medium text-ink-soft">Soglia usata
                    <span><strong className={`font-bold ${conto.allarmeSoglia! > 100 ? 'text-down' : conto.allarmeSoglia! > 85 ? 'text-warn' : 'text-up'}`}>{conto.allarmeSoglia}%</strong> · rimangono {formatEuro(conto.rimanenteSoglia!)}</span>
                  </li>
                )}
              </ul>

              <IbanConto iban={iban} className="mt-2" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
