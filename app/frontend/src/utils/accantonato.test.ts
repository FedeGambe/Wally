import { expect, it } from 'vitest';
import { movimentiAccantonato } from './accantonato';

const mese = (m: string, categorie: Record<string, number>) => ({ mese: m, anno: 2026, categorie });

it('divide i cambi di saldo in messi da parte e usati', () => {
  const [a, b] = movimentiAccantonato([
    mese('Ottobre', { Assicurazione: 480, Bollo: 100.1 }),
    mese('Novembre', { Assicurazione: 40, Bollo: 120.3 }),
    mese('Dicembre', { Assicurazione: 80, Bollo: 120.3 }),
  ]);
  expect(a).toEqual({ nome: 'Bollo', saldo: 120.3, ultimoMese: 0, messi: 20.2, usati: 0, ultimoUso: null });
  expect(b).toEqual({ nome: 'Assicurazione', saldo: 80, ultimoMese: 40, messi: 40, usati: 440, ultimoUso: 'Novembre 2026' });
});

it('conta solo gli ultimi 12 cambi, ma ricorda anche un uso più vecchio', () => {
  const saldi = [100, 0, ...Array.from({ length: 12 }, (_, i) => (i + 1) * 10)];
  const [c] = movimentiAccantonato(saldi.map((v, i) => mese(`M${i}`, { Gomme: v })));
  expect(c).toMatchObject({ messi: 120, usati: 0, ultimoUso: 'M1 2026' });
});

it('tiene una categoria svuotata, scarta quelle mai usate e regge un mese solo', () => {
  expect(movimentiAccantonato([mese('Novembre', { Bici: 150, Altro: 0 }), mese('Dicembre', { Altro: 0 })]))
    .toEqual([{ nome: 'Bici', saldo: 0, ultimoMese: -150, messi: 0, usati: 150, ultimoUso: 'Dicembre 2026' }]);
  expect(movimentiAccantonato([mese('Dicembre', { Bollo: 20 })])[0].ultimoMese).toBeNull();
  expect(movimentiAccantonato([])).toEqual([]);
});
