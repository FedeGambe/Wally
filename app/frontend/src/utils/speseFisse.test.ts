import { describe, expect, it } from 'vitest';
import { speseFisseDelMese } from './speseFisse';

const p = (nome: string, importo: number, giornoDelMese: number) =>
  ({ id: nome, nome, macroCategoria: 'x', categoria: 'x', conto: 'x', importo, giornoDelMese, primaria: true });

describe('speseFisseDelMese', () => {
  it('separa pagate e mancanti, ordina per giorno e somma il mancante', () => {
    const r = speseFisseDelMese([p('Affitto', 700, 5), p('Palestra', 40, 1), p('Internet', 30, 20)], [{ descrizione: 'Affitto', importo: 700 }]);
    expect(r.righe.map(x => x.preset.nome)).toEqual(['Palestra', 'Affitto', 'Internet']);
    expect(r.righe.find(x => x.preset.nome === 'Affitto')?.pagata).toBe(700);
    expect(r.mancanti.length).toBe(2);
    expect(r.totaleMancante).toBe(70);
  });
});
