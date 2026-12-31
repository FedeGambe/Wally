import { expect, test } from 'vitest';
import type { Transaction } from '../data/mockData';
import { spesaEccezionale } from './spesaEccezionale';

const u = (importo: number) => ({ importo }) as Transaction;

test('una spesa sola oltre un quarto del totale: variazione senza contarla', () => {
  const r = spesaEccezionale([u(200), u(600), u(200)], 420)!;
  expect(r.spesa.importo).toBe(600);
  expect(r.variazione).toBeCloseTo(5);
});

test('nessuna spesa domina, niente dati, o resterebbe zero: nessun avviso', () => {
  expect(spesaEccezionale([u(25), u(25), u(25), u(25)], 100)).toBeNull();
  expect(spesaEccezionale([], 100)).toBeNull();
  expect(spesaEccezionale([u(100)], 100)).toBeNull();
});
