import { expect, test } from 'vitest';
import type { Transaction } from '../data/mockData';
import { usciteMaggiori } from './usciteMaggiori';

const u = (macroCategoria: string, importo: number, mese = 'Giugno', data = '10/06/2026') =>
  ({ macroCategoria, importo, mese, data }) as Transaction;
const GIUGNO = 2026 * 12 + 5;

test('le più grandi, il resto in altre, solo il mese chiesto', () => {
  const uscite = [u('A', 10), u('B', 50), u('A', 30), u('C', 20), u('D', 5), u('E', 3), u('F', 2),
    u('B', 999, 'Luglio', '10/07/2026'), u('B', 999, 'Maggio', '10/05/2025')];
  const r = usciteMaggiori(uscite, GIUGNO);
  expect(r.totale).toBe(120);
  expect(r.altre).toBe(2);
  expect(r.maggiori.map(v => [v.nome, v.valore])).toEqual([['B', 50], ['A', 40], ['C', 20], ['D', 5], ['E', 3]]);
});

test('i rimborsi contano solo nel totale', () => {
  const r = usciteMaggiori([u('A', 5), u('B', -2)], GIUGNO);
  expect(r).toEqual({ totale: 3, maggiori: [{ nome: 'A', valore: 5, solito: null }], altre: 0 });
});

test('il solito è la mediana dei mesi prima, contando quelli a zero', () => {
  const uscite = [u('A', 80), u('B', 10),
    u('A', 40, 'Maggio', '10/05/2026'), u('A', 60, 'Aprile', '10/04/2026'), u('A', 500, 'Marzo', '10/03/2026'),
    u('B', 30, 'Marzo', '10/03/2026')];
  expect(usciteMaggiori(uscite, GIUGNO).maggiori).toEqual([{ nome: 'A', valore: 80, solito: 60 }, { nome: 'B', valore: 10, solito: 0 }]);
  // due soli mesi prima: troppo pochi
  expect(usciteMaggiori(uscite.slice(0, 4), GIUGNO).maggiori[0].solito).toBeNull();
});
