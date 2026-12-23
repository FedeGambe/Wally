import { expect, test, vi } from 'vitest';

test('un salvataggio parziale non cancella lo storico accantonato', async () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  const { saveToLocalStorage, STORICO_ACCANTONATO } = await import('./mockData');
  const mese = { mese: 'Ottobre', anno: 2026, categorie: { Bollo: 20 } };

  saveToLocalStorage({ risparmioHeaders: [], storicoAccantonato: [mese] });
  saveToLocalStorage({ conti: ['Unicredit'] });
  expect(STORICO_ACCANTONATO).toEqual([mese]);

  saveToLocalStorage({ risparmioHeaders: [] }); // foglio senza la scheda
  expect(STORICO_ACCANTONATO).toEqual([]);
});
