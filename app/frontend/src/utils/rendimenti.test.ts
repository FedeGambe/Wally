import { describe, expect, it } from 'vitest';
import { mediaMobile12, notaFette, riepilogoRendimenti, versatoFinoA } from './rendimenti';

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

describe('versatoFinoA', () => {
  const riga = (cumulato: number, mensile: number, valore: number) =>
    ({ importoInvestitoCumulato: cumulato, importoMensileInvestito: mensile, valoreAttualePortafoglio: valore });
  const righe = [riga(9000, 1000, 9900), riga(0, 657, 0), riga(4000, 600, 0)];
  it('mese verificato: il totale del foglio', () => expect(versatoFinoA(righe, 0)).toBe(9000));
  it('mese non verificato col totale vuoto o a metà: ultimo verificato più i versamenti dopo', () => {
    expect(versatoFinoA(righe, 1)).toBe(9657);
    expect(versatoFinoA(righe, 2)).toBe(10257);
  });
  it('nessun mese verificato o nessuna riga', () => {
    expect(versatoFinoA([riga(500, 500, 0)], 0)).toBe(500);
    expect(versatoFinoA([], -1)).toBe(0);
  });
});

it('notaFette: spiega la differenza solo se supera 1 €', () => {
  expect(notaFette(20619.95, 20620)).toBeNull();
  expect(notaFette(10189.34, 9742.42)).toContain('più del versato');
  expect(notaFette(80, 90)).toContain('commissioni');
});
