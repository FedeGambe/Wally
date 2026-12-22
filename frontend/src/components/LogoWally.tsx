/**
 * Il simbolo di Wally (le cinque barre) in SVG, senza il fondo verde dell'icona.
 * Prende il colore del testo (`currentColor`): bianco sullo scuro, inchiostro sul chiaro.
 */
import { motion } from 'motion/react';

// Le cinque barre del logo (stesse coordinate di public/icon/app-icon-solo.png).
// `y` = bordo in alto, `taglio` = dove finisce la parte chiara, `fondo` = bordo in basso.
const BARRE = [
  { x: 268, y: 320, taglio: 423, fondo: 625 },
  { x: 423, y: 383, taglio: 567, fondo: 895 },
  { x: 586, y: 228, taglio: 403, fondo: 989 },
  { x: 748, y: 320, taglio: 567, fondo: 895 },
  { x: 910, y: 253, taglio: 360, fondo: 692 },
];

// Parallelogramma largo 102 col lato destro più basso di 63, come nel logo.
const barra = (x: number, alto: number, basso: number) =>
  `${x},${alto} ${x + 102},${alto + 63} ${x + 102},${basso + 63} ${x},${basso}`;

interface LogoWallyProps {
  className?: string;
  /** Le barre entrano scorrendo (schermata di login). */
  animato?: boolean;
}

export default function LogoWally({ className, animato = false }: LogoWallyProps) {
  return (
    <svg viewBox="268 228 744 824" aria-hidden="true" fill="currentColor" className={className}>
      {BARRE.map((b, i) => (
        <motion.g
          key={b.x}
          initial={animato ? { opacity: 0, y: i % 2 ? -120 : 120 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
        >
          <polygon points={barra(b.x, b.y, b.fondo)} fillOpacity={0.7} />
          <polygon points={barra(b.x, b.taglio, b.fondo)} />
        </motion.g>
      ))}
    </svg>
  );
}
