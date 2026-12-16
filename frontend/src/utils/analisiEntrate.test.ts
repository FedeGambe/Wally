import { describe, expect, it } from 'vitest';
import { annoSuAnno, entrateFuoriNorma, entrateVsSpese, fontePrincipale } from './analisiEntrate';

const r = (k: number, categoria: string, importo: number) => ({ k, categoria, importo });

describe('entrateVsSpese', () => {
  it('calcola il tasso solo sui mesi con spese note', () => {
    const x = entrateVsSpese([r(0, 'Stipendio', 2000), r(1, 'Stipendio', 2000), r(2, 'Stipendio', 2000)], new Map([[0, 1000], [1, 2500]]), 0, 2);
    expect(x.punti[2].spese).toBeNull();
    expect(x.punti[2].tasso).toBeNull();
    expect(x.punti[0].tasso).toBe(50); // (2000-1000)/2000
    expect(x.mesiConSpese).toBe(2);
    expect(x.tasso).toBeCloseTo(12.5); // (4000-3500)/4000
    expect(x.speseMedie).toBe(1750);
    expect(x.mesiInRosso).toBe(1);
  });
});

describe('fontePrincipale', () => {
  it('trova la fonte principale, la quota e la regolarità', () => {
    const x = fontePrincipale([r(0, 'Stipendio', 2000), r(1, 'Stipendio', 2000), r(1, 'Rimborso', 200)], 0, 1)!;
    expect(x.categoria).toBe('Stipendio');
    expect(x.quota).toBeCloseTo(95.2, 1);
    expect(x.cv).toBe(0);
    expect(x.primo).toBe(2000);
  });
  it('un mese senza la fonte conta zero e fa salire la variazione', () => {
    const x = fontePrincipale([r(0, 'Stipendio', 2000), r(2, 'Stipendio', 2000)], 0, 2)!;
    expect(x.serie.map(s => s.valore)).toEqual([2000, 0, 2000]);
    expect(x.cv).toBeGreaterThan(0.5);
  });
  it('i mesi vuoti in fondo al periodo non contano', () => {
    const x = fontePrincipale([r(0, 'Stipendio', 2000), r(1, 'Stipendio', 2000)], 0, 5)!;
    expect(x.serie.length).toBe(2);
    expect(x.cv).toBe(0);
  });
  it('senza entrate non c\'è fonte', () => {
    expect(fontePrincipale([], 0, 2)).toBeNull();
  });
});

describe('annoSuAnno', () => {
  it('confronta con lo stesso mese 12 mesi prima', () => {
    const x = annoSuAnno([r(12, 'S', 1000), r(13, 'S', 600), r(0, 'S', 800), r(1, 'S', 700)], 12, 13);
    expect(x.corrente).toBe(1600);
    expect(x.prima).toBe(1500); // 800 (gen 12 mesi prima) + 700 (feb)
    expect(x.percentuale).toBeCloseTo(6.7, 1);
  });
  it('si ferma all\'ultimo mese con entrate', () => {
    const x = annoSuAnno([r(12, 'S', 1000), r(0, 'S', 800), r(5, 'S', 900)], 12, 17);
    expect(x.punti.length).toBe(1);
    expect(x.prima).toBe(800);
  });
  it('senza l\'anno prima non c\'è confronto', () => {
    const x = annoSuAnno([r(12, 'S', 1000)], 12, 12);
    expect(x.haPrima).toBe(false);
    expect(x.percentuale).toBeNull();
  });
});

describe('entrateFuoriNorma', () => {
  it('le categorie non ricorrenti sono una tantum', () => {
    const righe = [r(0, 'Stipendio', 2000), r(1, 'Stipendio', 2000), r(2, 'Stipendio', 2000), r(1, 'Bonus', 900), r(2, 'Rimborso', 50)];
    const x = entrateFuoriNorma(righe);
    expect(x.valido).toBe(true);
    expect(x.unaTantum.map(u => u.categoria)).toEqual(['Bonus', 'Rimborso']);
    expect(x.grandi[0].importo).toBe(2000);
  });
  it('con meno di 3 mesi non distingue', () => {
    const x = entrateFuoriNorma([r(0, 'Stipendio', 2000), r(1, 'Bonus', 900)]);
    expect(x.valido).toBe(false);
    expect(x.unaTantum).toEqual([]);
  });
});
