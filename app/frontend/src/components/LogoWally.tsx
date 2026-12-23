/**
 * Il simbolo di Wally (le cinque barre) in SVG, senza il fondo dell'icona.
 * Prende il colore del testo (`currentColor`), oppure i cinque colori di marca con `aColori`.
 * Le animazioni sono in index.css (sezione "Logo animato") e muovono solo le barre in verticale;
 * il disegno e i tempi vengono dalla guida di marca, brand/.
 */
import { useId, type CSSProperties } from 'react';

// `y` = bordo in alto, `taglio` = dove finisce la parte chiara, `fondo` = bordo in basso.
const BARRE = [
  { x: 268, y: 320, taglio: 423, fondo: 625, pieno: '#15b4b6', chiaro: '#8bcdce' },
  { x: 423, y: 383, taglio: 567, fondo: 895, pieno: '#00a19a', chiaro: '#7fbfbb' },
  { x: 586, y: 228, taglio: 403, fondo: 989, pieno: '#00a063', chiaro: '#83bf96' },
  { x: 748, y: 320, taglio: 567, fondo: 895, pieno: '#009340', chiaro: '#83b975' },
  { x: 910, y: 253, taglio: 360, fondo: 692, pieno: '#209a38', chiaro: '#83b873' },
];

// Parallelogramma largo 102 col lato destro più basso di 63, come nel logo.
const barra = (x: number, alto: number, basso: number) =>
  `${x},${alto} ${x + 102},${alto + 63} ${x + 102},${basso + 63} ${x},${basso}`;

interface LogoWallyProps {
  className?: string;
  /** I cinque colori di marca al posto del colore del testo. */
  aColori?: boolean;
  /** caricamento: i livelli salgono e scendono, in ciclo. risparmio: le parti chiare cadono in
   *  quelle piene, una volta. onda: al passaggio del mouse sul logo o sul pulsante che lo contiene. */
  animazione?: 'caricamento' | 'risparmio' | 'onda';
}

export default function LogoWally({ className = '', aColori = false, animazione }: LogoWallyProps) {
  const id = useId().replace(/\W/g, '');
  return (
    <svg
      viewBox="268 228 744 824"
      aria-hidden="true"
      fill="currentColor"
      className={`overflow-visible ${animazione ? `wally-${animazione}` : ''} ${className}`}
    >
      {BARRE.map((b, i) => (
        <g
          key={b.x}
          className="barra"
          style={{ '--i': i, '--chiara': `${b.taglio - b.y}px`, '--piena': `${b.fondo - b.taglio}px` } as CSSProperties}
        >
          <clipPath id={`${id}${i}`}><polygon points={barra(b.x, b.y, b.fondo)} /></clipPath>
          {/* Nel risparmio la parte chiara è una banconota staccata; negli altri casi fa da fondo alla barra. */}
          <polygon
            className="chiara"
            points={barra(b.x, b.y, animazione === 'risparmio' ? b.taglio + 12 : b.fondo)}
            fill={aColori ? b.chiaro : undefined}
            fillOpacity={aColori ? undefined : 0.7}
          />
          {/* La parte piena scorre dentro la sagoma della barra: più lunga del dovuto, così salendo non lascia vuoti. */}
          <g clipPath={`url(#${id}${i})`}>
            <polygon className="piena" points={barra(b.x, b.taglio, b.fondo + 300)} fill={aColori ? b.pieno : undefined} />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Attesa di una pagina o di un riquadro: il logo che si riempie, bianco (scuro nel tema chiaro). */
export function CaricamentoWally({ className = 'py-24' }: { className?: string }) {
  return (
    <div role="status" className={`wally-attesa flex items-center justify-center w-full ${className}`}>
      <LogoWally animazione="caricamento" className="h-14 w-auto text-ink" />
      <span className="sr-only">Caricamento in corso</span>
    </div>
  );
}
