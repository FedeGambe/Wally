/**
 * Il simbolo di Wally (le cinque barre) in SVG, senza il fondo dell'icona.
 * Prende il colore del testo (`currentColor`), oppure i cinque colori di marca con `aColori`.
 * Le animazioni sono in index.css (sezione "Logo animato") e muovono solo le barre in verticale;
 * il disegno e i tempi vengono dalla guida di marca, brand/.
 */
import { useId, type CSSProperties } from 'react';

// `y` = bordo in alto, `taglio` = dove finisce la parte chiara, `fondo` = bordo in basso.
export const BARRE = [
  { x: 268, y: 320, taglio: 423, fondo: 625, pieno: '#15b4b6', chiaro: '#8bcdce' },
  { x: 423, y: 383, taglio: 567, fondo: 895, pieno: '#00a19a', chiaro: '#7fbfbb' },
  { x: 586, y: 228, taglio: 403, fondo: 989, pieno: '#00a063', chiaro: '#83bf96' },
  { x: 748, y: 320, taglio: 567, fondo: 895, pieno: '#009340', chiaro: '#83b975' },
  { x: 910, y: 253, taglio: 360, fondo: 692, pieno: '#209a38', chiaro: '#83b873' },
];

// Parallelogramma largo 102 col lato destro più basso di 63, come nel logo.
export const barra = (x: number, alto: number, basso: number) =>
  `${x},${alto} ${x + 102},${alto + 63} ${x + 102},${basso + 63} ${x},${basso}`;

interface LogoWallyProps {
  className?: string;
  /** I cinque colori di marca al posto del colore del testo. */
  aColori?: boolean;
  /** caricamento: i livelli salgono e scendono, in ciclo. risparmio: le parti chiare cadono in
   *  quelle piene, una volta. crescita: le barre salgono dal basso, una volta. onda: al passaggio del mouse sul logo o sul pulsante che lo contiene. */
  animazione?: 'caricamento' | 'risparmio' | 'onda' | 'crescita';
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
      {BARRE.map((b, i) => {
        // Nel risparmio la parte chiara è una banconota staccata; negli altri casi fa da fondo alla barra.
        const banconota = animazione === 'risparmio';
        const chiara = (
          <polygon
            className="chiara"
            points={barra(b.x, b.y, banconota ? b.taglio + 12 : b.fondo)}
            fill={aColori ? b.chiaro : undefined}
            fillOpacity={aColori ? undefined : 0.7}
          />
        );
        return (
        <g
          key={b.x}
          className="barra"
          style={{ '--i': i, '--chiara': `${b.taglio - b.y}px`, '--piena': `${b.fondo - b.taglio}px`, '--alta': `${b.fondo - b.y + 63}px` } as CSSProperties}
        >
          <clipPath id={`${id}${i}`}><polygon points={barra(b.x, b.y, b.fondo)} /></clipPath>
          {banconota && chiara}
          {/* La parte piena scorre dentro la sagoma della barra: più lunga del dovuto, così salendo non lascia vuoti. */}
          <g clipPath={`url(#${id}${i})`}>
            {!banconota && chiara}
            <polygon className="piena" points={barra(b.x, b.taglio, b.fondo + 300)} fill={aColori ? b.pieno : undefined} />
          </g>
        </g>
        );
      })}
    </svg>
  );
}

/** Le cime: solo le parti alte delle cinque barre, a colori. Decoro (stati vuoti), mai al posto del logo; larghe almeno 48 px. */
export function CimeWally({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="268 228 744 402" aria-hidden="true" className={className}>
      {BARRE.map(b => <polygon key={b.x} points={barra(b.x, b.y, b.taglio)} fill={b.pieno} />)}
    </svg>
  );
}

/**
 * Il motivo di marca (le barre ingrandite) come fondo di una card, scura o chiara: fermo, tenue, dietro ai contenuti.
 * Uno solo per pagina, mai sotto tabelle e grafici. La card deve essere `relative overflow-hidden isolate`.
 * Con `sfumato` le barre sono più accese in alto e quasi spariscono da metà in giù, dietro alle righe di cifre.
 */
export function MotivoWally({ sfumato = false }: { sfumato?: boolean }) {
  return (
    <svg viewBox="0 0 500 620" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"
      className={`absolute inset-0 -z-10 w-full h-full pointer-events-none ${sfumato ? 'light:opacity-60 mask-[linear-gradient(#000_34%,rgb(0_0_0/0.12)_50%)]' : 'light:opacity-50'}`}>
      {[[150, 290], [235, 330], [60, 210], [95, 300], [190, 290]].map(([y, livello], i) => (
        <g key={i} fill={BARRE[i].pieno}>
          <polygon points={`${i * 100},${y} ${i * 100 + 100},${y + 61.7} ${i * 100 + 100},620 ${i * 100},620`} fillOpacity={sfumato ? 0.17 : 0.1} />
          <polygon points={`${i * 100},${livello} ${i * 100 + 100},${livello + 61.7} ${i * 100 + 100},620 ${i * 100},620`} fillOpacity={sfumato ? 0.17 : 0.09} />
        </g>
      ))}
    </svg>
  );
}

/**
 * Passaggio dal login alla Panoramica: le cinque barre salgono, coprono tutto e proseguono.
 * Tra COPERTO_MS e 700 ms lo schermo è tutto coperto: la schermata si cambia lì.
 */
export const COPERTO_MS = 630;
export function TransizioneWally({ onFine }: { onFine: () => void }) {
  return (
    <div className="wally-transizione" aria-hidden="true">
      {BARRE.map((b, i) => (
        <i key={i} style={{ '--i': i, background: b.pieno } as CSSProperties} onAnimationEnd={i === BARRE.length - 1 ? onFine : undefined} />
      ))}
    </div>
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
