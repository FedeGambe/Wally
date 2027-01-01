import React from 'react';
import EuroAmount from './EuroAmount';

/**
 * Card riassuntiva per un singolo indicatore finanziario (KPI), es. "Disponibile",
 * "Investito", "Impegnato", "Totale". Mostra un titolo, un valore in euro (grande),
 * un'icona e una riga di dettaglio libera (`detail`, passata da chi usa il componente,
 * es. un confronto col mese precedente). Il colore della card cambia in base a `type`
 * (vedi `typeConfigs` sotto) per dare un colpo d'occhio immediato sul tipo di dato.
 * Componente puramente di presentazione: non calcola nulla, riceve già tutto pronto.
 */
export type FinanceKpiCardType = 'disponibile' | 'investito' | 'impegnato' | 'totale';

interface FinanceKpiCardProps {
    type: FinanceKpiCardType;
    title: string;
    value: number;
    detail: React.ReactNode;
    icon: React.ComponentType<{ className?: string }>;
    id?: string;
    /** Classi aggiunte alla card (es. "lg:h-full" per allungarla quando sta in una griglia più alta). */
    className?: string;
    /** Taglia della cifra; default "text-2xl". La Home la ingrandisce da lg, dove le card sono più alte. */
    valoreClassName?: string;
    /** Se presente la card diventa cliccabile (anche da tastiera con Invio/Spazio). */
    onClick?: () => void;
    /** Card scelta: anello del suo colore attorno (solo per le card cliccabili). */
    selected?: boolean;
}

export default function FinanceKpiCard({
    type,
    title,
    value,
    detail,
    icon: Icon,
    id,
    className = '',
    valoreClassName = 'text-2xl',
    onClick,
    selected = false
}: FinanceKpiCardProps) {
    // In chiaro la card è bianca e il colore sta nel titolo e nell'icona piena; in scuro è tinta.
    // Dynamic classes per card type (stile a riquadro chiaro/scuro, coerente con i widget del Cruscotto Investimenti)
    const typeConfigs = {
        disponibile: {
            ring: 'ring-emerald-600 dark:ring-emerald-500',
            cardClass: 'light:bg-white dark:bg-emerald-950/65 border-hairline dark:border-emerald-900/50',
            titleColor: 'text-up',
            iconWrapper: 'light:bg-emerald-700 light:text-white dark:bg-emerald-950/60 dark:text-up',
            borderT: 'border-hairline dark:border-emerald-900/50',
            textColor: 'text-ink-soft dark:text-slate-400',
            bgIconColor: 'text-emerald-500/5 dark:text-emerald-400/5'
        },
        investito: {
            ring: 'ring-sky-600 dark:ring-sky-500',
            cardClass: 'light:bg-white dark:bg-sky-950/65 border-hairline dark:border-sky-900/50',
            titleColor: 'text-sky-600 dark:text-sky-400',
            iconWrapper: 'light:bg-sky-700 light:text-white dark:bg-sky-950/60 dark:text-sky-400',
            borderT: 'border-hairline dark:border-sky-900/50',
            textColor: 'text-ink-soft dark:text-slate-400',
            bgIconColor: 'text-sky-500/5 dark:text-sky-400/5'
        },
        impegnato: {
            ring: 'ring-amber-500 dark:ring-amber-500',
            cardClass: 'light:bg-white dark:bg-amber-950/65 border-hairline dark:border-amber-900/50',
            titleColor: 'text-amber-600 dark:text-amber-400',
            iconWrapper: 'light:bg-amber-600 light:text-white dark:bg-amber-950/60 dark:text-amber-400',
            borderT: 'border-hairline dark:border-amber-900/50',
            textColor: 'text-ink-soft dark:text-slate-400',
            bgIconColor: 'text-amber-500/5 dark:text-amber-400/5'
        },
        totale: {
            ring: 'ring-slate-400 dark:ring-slate-500',
            cardClass: 'bg-transparent light:bg-white border-hairline dark:border-slate-800/60',
            titleColor: 'text-ink-soft dark:text-slate-500',
            iconWrapper: 'bg-canvas dark:bg-slate-800/60 text-ink-soft dark:text-slate-300',
            borderT: 'border-hairline dark:border-slate-800/60',
            textColor: 'text-ink-soft dark:text-slate-400',
            bgIconColor: 'text-ink-soft/5 dark:text-slate-300/3'
        }
    };

    // Se `type` non corrisponde a nessuna chiave nota (non dovrebbe succedere, ma
    // TypeScript non lo garantisce a runtime), si usa lo stile "totale" come fallback
    // neutro invece di far crashare il rendering.
    const config = typeConfigs[type] || typeConfigs.totale;

    // Cliccabile: si comporta come un pulsante a due stati (aria-pressed)
    const cliccabile = onClick ? {
        role: 'button',
        tabIndex: 0,
        'aria-pressed': selected,
        onClick,
        onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); }
        },
    } : {};
    const statoClick = onClick
        ? `cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${config.ring} ${selected ? 'ring-2 ring-offset-2 ring-offset-canvas dark:ring-offset-slate-950' : ''}`
        : '';

    return (
        <div
            id={id}
            {...cliccabile}
            className={`${config.cardClass} ${statoClick} rounded-3xl p-4 sm:p-6 flex flex-col justify-between shadow-xs relative overflow-hidden h-24 sm:h-40 border transition-all duration-300 hover:shadow-md hover:scale-[1.01] ${className}`}
        >
            {/* Top row with Title and small Icon Container */}
            <div className="flex justify-between items-start z-10">
                <span className={`text-3xs sm:text-xs ${config.titleColor} font-extrabold uppercase tracking-wider block`}>
                    {title}
                </span>
                <div className={`${config.iconWrapper} p-1.5 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 hover:scale-105`}>
                    <Icon className="w-4 h-4" />
                </div>
            </div>

            {/* Value */}
            <div className="z-10 mt-1">
                <div className={`${valoreClassName} font-black font-display text-ink dark:text-slate-100 block leading-none`}>
                    <EuroAmount value={value} />
                </div>
            </div>

            {/* Separator line + Detail description below: nascosto su mobile per
                risparmiare spazio (solo l'importo resta visibile) */}
            <div className={`hidden sm:block border-t ${config.borderT} pt-2 mt-2 z-10`}>
                <div className={`text-2xs sm:text-xs ${config.textColor} flex items-center gap-2 font-bold`}>
                    {detail}
                </div>
            </div>

            {/* Faded large background icon */}
            <div className={`light:hidden absolute -right-4 -bottom-4 ${config.bgIconColor} pointer-events-none transition-transform duration-500 group-hover:scale-110`}>
                <Icon className="w-32 h-32" />
            </div>
        </div>
    );
}
