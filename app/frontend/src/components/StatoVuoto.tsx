import type { ReactNode } from 'react';
import { CimeWally } from './LogoWally';

/** Niente da mostrare: le cime del logo a colori tenui, una frase e, se serve, il pulsante per aggiungere il primo dato. */
export default function StatoVuoto({ children, className = 'py-8', azione }: {
  children: ReactNode; className?: string; azione?: { testo: string; onClick: () => void };
}) {
  return (
    <div className={`w-full flex flex-col items-center justify-center gap-3 text-center text-ink-soft ${className}`}>
      <CimeWally className="h-9 w-auto opacity-65 dark:opacity-75" />
      <p className="text-xs">{children}</p>
      {azione && (
        <button type="button" onClick={azione.onClick}
          className="px-3.5 py-2 rounded-xl bg-accent-strong hover:brightness-110 text-white text-xs font-bold transition cursor-pointer">
          {azione.testo}
        </button>
      )}
    </div>
  );
}
