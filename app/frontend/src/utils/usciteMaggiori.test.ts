import { expect, test } from 'vitest';
import type { Transaction } from '../data/mockData';
import { usciteMaggiori } from './usciteMaggiori';

const u = (macroCategoria: string, importo: number, mese = 'Giugno', data = '10/06/2026') =>
  ({ macroCategoria, importo, mese, data }) as Transaction;

test('le più grandi, il resto in altre, solo il mese chiesto', () => {
  const uscite = [u('A', 10), u('B', 50), u('A', 30), u('C', 20), u('D', 5), u('E', 3), u('F', 2),
    u('B', 999, 'Maggio', '10/05/2026'), u('B', 999, 'Giugno', '10/06/2025')];
  expect(usciteMaggiori(uscite, 'giugno', 2026)).toEqual({
    totale: 120,
    maggiori: [{ nome: 'B', valore: 50 }, { nome: 'A', valore: 40 }, { nome: 'C', valore: 20 }, { nome: 'D', valore: 5 }, { nome: 'E', valore: 3 }],
    altre: 2
  });
});

test('i rimborsi contano solo nel totale', () => {
  const r = usciteMaggiori([u('A', 5), u('B', -2)], 'Giugno', 2026);
  expect(r).toEqual({ totale: 3, maggiori: [{ nome: 'A', valore: 5 }], altre: 0 });
});
