/** Schiarisce un colore hex verso il bianco in base a `amount` (0 = colore originale, 1 = bianco). */
export function shadeHex(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (channel: number) => Math.round(channel + (255 - channel) * amount);
  return `rgb(${mix((n >> 16) & 255)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
}

/** Colore di ogni conto nei grafici degli interessi sulla liquidità. */
export const COLORI_CONTO: Record<string, string> = {
  'Trade Republic': '#3b82f6',
  BBVA: '#38bdf8',
  Scalable: '#14b8a6',
  Santander: '#ef4444',
  Unicredit: '#8b5cf6',
};
export const ALTRI_COLORI = ['#ec4899', '#84cc16', '#6366f1', '#f97316', '#94a3b8'];
