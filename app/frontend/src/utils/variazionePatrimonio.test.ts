import { describe, expect, it } from 'vitest';
import type { RendimentoInvestimenti } from '../data/mockData';
import { variazionePatrimonio } from './variazionePatrimonio';

const r = (mese: string, versato: number, valore: number) =>
  ({ mese, importoMensileInvestito: versato, valoreAttualePortafoglio: valore }) as RendimentoInvestimenti;
const m = (mese: string, anno: number, risparmioNetto: number, investito: number) => ({ mese, anno, risparmioNetto, investito });
const mesi = [m('Novembre', 2026, 500, 300), m('Dicembre', 2026, 1000, 400)];

describe('variazionePatrimonio', () => {
  it('con la verifica fatta conta anche il mercato', () => {
    expect(variazionePatrimonio(mesi, [r('Nov 26', 300, 10000), r('Dic 26', 400, 10350)]))
      .toEqual({ mese: 'Dicembre', importo: 1350, stima: false });
  });

  it('senza verifica conta il versato e segna la stima', () => {
    expect(variazionePatrimonio(mesi, [r('Nov 26', 300, 10000), r('Dic 26', 400, 0)]))
      .toEqual({ mese: 'Dicembre', importo: 1400, stima: true });
  });

  it('a gennaio, con dicembre non ancora verificato, conta solo gennaio', () => {
    const conGennaio = [...mesi, m('Gennaio', 2027, 200, 100)];
    expect(variazionePatrimonio(conGennaio, [r('Nov 26', 300, 10000), r('Dic 26', 400, 0)]))
      .toEqual({ mese: 'Gennaio', importo: 300, stima: true });
  });

  it('con lo stipendio non ancora arrivato conta quello atteso, ed è una stima', () => {
    expect(variazionePatrimonio(mesi, [r('Nov 26', 300, 10000), r('Dic 26', 400, 10350)], 2000))
      .toEqual({ mese: 'Dicembre', importo: 3350, stima: true });
  });

  it('senza un mese prima non c\'è confronto', () => {
    expect(variazionePatrimonio(mesi.slice(1), [])).toBeNull();
  });
});
