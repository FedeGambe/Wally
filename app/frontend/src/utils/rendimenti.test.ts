import { describe, expect, it } from 'vitest';
import { mediaMobile12, riepilogoRendimenti } from './rendimenti';

const mesi = Array.from({ length: 13 }, (_, i) => ({ mese: `m${i}`, rendimentoMensileEuro: i === 3 ? -50 : i * 10, rendimentoMensilePerc: i === 3 ? -1 : 1 }));

describe('rendimenti', () => {
  it('riepilogo: medie, mese migliore, peggiore e mesi in guadagno (lo zero non conta)', () => {
    const r = riepilogoRendimenti(mesi);
    expect(r.mediaEuro).toBeCloseTo(700 / 13);
    expect(r.mediaPerc).toBeCloseTo(11 / 13);
    expect([r.migliore.mese, r.peggiore.mese, r.positivi]).toEqual(['m12', 'm3', 11]);
  });
  it('media a 12 mesi: niente prima del dodicesimo', () => {
    const m = mediaMobile12(mesi, 'rendimentoMensileEuro');
    expect(m.slice(0, 11).every(v => v === null)).toBe(true);
    expect(m[11]).toBeCloseTo(580 / 12);
    expect(m[12]).toBeCloseTo(700 / 12);
  });
});
