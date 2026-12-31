import { describe, expect, it } from 'vitest';
import { speseFisseDelMese, speseInArrivo } from './speseFisse';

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

describe('speseInArrivo', () => {
  const nomi = (r: ReturnType<typeof speseInArrivo>) => r.map(x => `${x.preset.nome} ${x.data.getDate()}/${x.data.getMonth() + 1}`);
  const preset = [p('Affitto', 700, 5), p('Internet', 30, 20)];

  it('salta quelle registrate e passa al mese dopo, anche a cavallo d\'anno', () => {
    const uscite = [{ data: '05/12/2026', descrizione: 'Affitto', importo: 700 }];
    expect(nomi(speseInArrivo(preset, uscite, new Date(2026, 11, 16), 30))).toEqual(['Internet 20/12', 'Affitto 5/1']);
  });

  it('tiene quelle del mese con la data passata e non registrate', () => {
    expect(nomi(speseInArrivo(preset, [], new Date(2026, 11, 10), 5))).toEqual(['Affitto 5/12']);
  });

  it('il giorno 31 si ferma all\'ultimo del mese', () => {
    expect(nomi(speseInArrivo([p('Rata', 10, 31)], [{ data: '31/01/2027', descrizione: 'Rata', importo: 10 }], new Date(2027, 0, 31), 30))).toEqual(['Rata 28/2']);
  });
});
