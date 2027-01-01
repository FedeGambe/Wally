import { expect, it } from 'vitest';
import { formattaIban, ibanDelConto } from './iban';

const collegamenti = [
  { iban: 'IT60 X054 2811 1010 0000 0123 456', contoWally: 'Unicredit' },
  { iban: 'IT60X0542811101000000123456', contoWally: 'unicredit ' },
  { iban: '', contoWally: 'Trade Republic' },
];

it("trova l'IBAN dal nome del conto, una volta sola", () => {
  expect(ibanDelConto(collegamenti, 'Unicredit')).toEqual(['IT60X0542811101000000123456']);
});

it('niente IBAN per un conto non collegato, senza IBAN o dal nome solo simile', () => {
  expect(ibanDelConto(collegamenti, 'Santander')).toEqual([]);
  expect(ibanDelConto(collegamenti, 'Trade Republic')).toEqual([]);
  expect(ibanDelConto(collegamenti, 'Unicredit prepagata')).toEqual([]);
});

it('scrive a gruppi di quattro', () => {
  expect(formattaIban('IT60X0542811101000000123456')).toBe('IT60 X054 2811 1010 0000 0123 456');
});

it('riconosce i nomi usati in Patrimonio', () => {
  const veri = [
    { iban: 'IT1', contoWally: 'Unicredit prepagata' },
    { iban: 'IT2', contoWally: 'Unicredit' },
    { iban: 'IT3', contoWally: 'Trade Republic' },
  ];
  const trovati = [' Contanti', ' Conto Unicredit', ' Carta prepagata', ' Conto Trade Republic', ' Scalable', ' Santander ', ' Fondo Unicredit']
    .map(nome => ibanDelConto(veri, nome));
  expect(trovati).toEqual([[], ['IT2'], ['IT1'], ['IT3'], [], [], []]);
});
