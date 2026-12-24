import { BARRE, barra } from '../components/LogoWally';
import { formatPercent } from './format';

/**
 * Immagine quadrata del mese chiuso da condividere: simbolo, motivo a barre e sole percentuali.
 * Mai importi: l'immagine esce dall'app e può finire a chiunque.
 */
async function disegna(mese: string, anno: number, quota: number, obiettivo: number): Promise<File> {
  const L = 1080;
  const tela = document.createElement('canvas');
  tela.width = tela.height = L;
  const c = tela.getContext('2d')!;
  await Promise.all(['700 250px "Space Grotesk"', '600 44px Montserrat', '400 44px Inter', '600 44px Inter'].map(f => document.fonts.load(f)));

  const poligono = (punti: string, colore: string, trasparenza = 1) => {
    c.globalAlpha = trasparenza;
    c.fillStyle = colore;
    c.fill(new Path2D(`M${punti}Z`));
    c.globalAlpha = 1;
  };
  const testo = (t: string, y: number, font: string, colore: string, x = 84) => {
    c.font = font;
    c.fillStyle = colore;
    c.fillText(t, x, y);
  };

  c.fillStyle = '#060a13';
  c.fillRect(0, 0, L, L);

  // Le barre del logo ingrandite in basso, con la stessa pendenza (63 ogni 102).
  const passo = L / 5;
  const calo = passo * 63 / 102;
  [[900, 1000], [790, 900], [850, 960], [700, 850], [610, 740]].forEach(([y, livello], i) => {
    const fascia = (alto: number) => `${i * passo},${alto} ${(i + 1) * passo},${alto + calo} ${(i + 1) * passo},${L} ${i * passo},${L}`;
    poligono(fascia(y), BARRE[i].chiaro);
    poligono(fascia(livello), BARRE[i].pieno);
  });

  c.save();
  c.translate(84, 80);
  c.scale(84 / 824, 84 / 824);
  c.translate(-268, -228);
  BARRE.forEach(b => {
    poligono(barra(b.x, b.y, b.taglio), '#ffffff', 0.7);
    poligono(barra(b.x, b.taglio, b.fondo), '#ffffff');
  });
  c.restore();
  c.letterSpacing = '5px';
  testo('WALLY', 138, '600 44px Montserrat', '#ffffff', 184);
  c.letterSpacing = '0px';

  testo(`${mese} ${anno}`, 288, '600 44px Inter', '#cbd5e1');
  c.letterSpacing = '-8px';
  testo(formatPercent(quota), 510, '700 250px "Space Grotesk"', '#ffffff', 72);
  c.letterSpacing = '0px';
  testo('delle entrate messo da parte', 592, '400 44px Inter', '#ffffff');
  testo(`Obiettivo ${formatPercent(obiettivo, { minDecimals: 0 })}${quota >= obiettivo ? ', raggiunto' : ''}`, 660, '600 36px Inter', '#15b4b7');

  const blob = await new Promise<Blob | null>(fatto => tela.toBlob(fatto, 'image/png'));
  if (!blob) throw new Error('Immagine non creata');
  return new File([blob], `wally-${mese.toLowerCase()}-${anno}.png`, { type: 'image/png' });
}

/** Apre il foglio di condivisione del dispositivo; dove non c'è, scarica l'immagine. */
export async function condividiMese(mese: string, anno: number, quota: number, obiettivo: number): Promise<void> {
  const file = await disegna(mese, anno, quota, obiettivo);
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // chiuso senza condividere
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
