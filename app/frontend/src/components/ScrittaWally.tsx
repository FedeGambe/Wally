/**
 * La scritta WALLY della barra laterale: a riposo è l'accento bold, col mouse sopra diventa il lettering.
 * Tracciati copiati da brand/animazioni/accento-lettering-colore.svg (generato da brand/genera.py):
 * se cambia la guida di marca vanno ricopiati. Il movimento è in index.css (.wally-scritta).
 */
import { useId, type CSSProperties } from 'react';
import { BARRE } from './LogoWally';

// `da` e `giu`: spostamenti dal lettering alla posizione di riposo (accento bold).
// `punta` e `resto`: le due L dell'accento, con la cima colorata.
const LETTERE: { x: number; da: number; giu: number; sagoma: string; chiara: string; piena: string; punta?: string; colorePunta?: string; resto?: string }[] = [
  {
    x: 338.5, da: -338.5, giu: -420,
    sagoma: 'M226.8 700 0 0H204.2L394.5 605.9H292.1L492.4 0H675L864.6 605.9H766.2L963.2 0H1151.6L924.8 700H712.7L550.6 185H607.4L439.1 700Z',
    chiara: '-9,-900 1160.6,-900 1160.6,271.8 1151.6,271.8 811.8,62.0 811.8,390.8 575.8,245.0 575.8,244.8 339.7,99.0 339.7,391.8 0.0,182.0 -9,182.0',
    piena: '0.0,170 339.7,379.8 339.7,87 575.8,232.8 575.8,233 811.8,378.8 811.8,50 1151.6,259.8 1160.6,1700 -9,1700',
  },
  {
    x: 1504.1, da: -133.6, giu: -652,
    sagoma: 'M0 700 309.1 0H504.2L813.6 700H608.1L366.2 96.8H444L202.1 700ZM169 563.7 220 417.9H561.8L613.1 563.7Z',
    chiara: '-9,-900 822.6,-900 822.6,624.5 813.6,624.5 0.0,122.0 -9,122.0',
    piena: '0.0,110 813.6,612.5 822.6,1700 -9,1700',
  },
  {
    x: 2405.7, da: 29.8, giu: -354,
    sagoma: 'M0 700V0H198.1V543.1H531.8V700Z',
    chiara: '-9,-900 540.8,-900 540.8,325.5 540.8,325.5 200.0,325.5 0.0,202.0 -9,202.0',
    piena: '0.0,190 200.0,313.5 540.8,313.5 540.8,1700 -9,1700',
    punta: 'M-2.0 -100.0l112.0 69.2v184.0l-112.0 -69.2z', colorePunta: '#15b4b6', resto: 'M-2.0 102l112 69.2h500V400H-2.0z',
  },
  {
    x: 3025.5, da: 147.9, giu: -424,
    sagoma: 'M0 700V0H198.1V543.1H531.8V700Z',
    chiara: '-9,-900 540.8,-900 540.8,395.5 540.8,395.5 200.0,395.5 0.0,272.0 -9,272.0',
    piena: '0.0,260 200.0,383.5 540.8,383.5 540.8,1700 -9,1700',
    punta: 'M-2.0 -100.0l112.0 69.2v228.0l-112.0 -69.2z', colorePunta: '#209a38', resto: 'M-2.0 146l112 69.2h500V400H-2.0z',
  },
  {
    x: 3563.3, da: 257.0, giu: -563,
    sagoma: 'M267.7 700V403.9L313 522.8L0 0H209.6L435.1 379.3H314L541.3 0H733.6L421.9 522.8L465.9 403.9V700Z',
    chiara: '-9,-900 742.6,-900 742.6,535.1 733.6,535.1 0.0,82.0 -9,82.0',
    piena: '0.0,70 733.6,523.1 742.6,1700 -9,1700',
  },
];

/** Firma in fondo a una pagina: l'accento bold, fermo anche col mouse sopra. */
export function FirmaWally({ className = '' }: { className?: string }) {
  return (
    <div className={`flex justify-center pointer-events-none ${className}`}>
      <ScrittaWally className="h-5 text-ink" />
    </div>
  );
}

export default function ScrittaWally({ className = '' }: { className?: string }) {
  const id = useId().replace(/\W/g, '');
  return (
    <span role="img" aria-label="Wally" className={`wally-scritta block ${className}`}>
      <svg viewBox="0 0 4635.43 700" aria-hidden="true" fill="currentColor" className="block h-full w-auto">
        {LETTERE.map((l, i) => (
          <g key={i} transform={`translate(${l.x})`}>
            <g className="lett" style={{ '--i': i, '--da': `${l.da}px`, '--giu': `${l.giu}px` } as CSSProperties}>
              <clipPath id={`${id}${i}`}><path d={l.sagoma} /></clipPath>
              <g clipPath={`url(#${id}${i})`}>
                <g className="prima">
                  {l.punta ? (
                    <g transform="scale(1.85294 2.05882)">
                      <path d={l.punta} fill={l.colorePunta} />
                      <path d={l.resto} />
                    </g>
                  ) : <rect x="-9" y="-9" width="1180" height="718" />}
                </g>
                <polygon className="chiara" points={l.chiara} fill={BARRE[i].chiaro} />
                <polygon className="piena" points={l.piena} fill={BARRE[i].pieno} />
              </g>
            </g>
          </g>
        ))}
      </svg>
    </span>
  );
}
