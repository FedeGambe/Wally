import { expect, it } from 'vitest';
import { chiudiSulSaldoVero, fondoPensionePerMese } from './andamentoPatrimonio';

const dicembre = { mese: 'Dicembre', anno: 2026, risparmioCumulativo: 100, accantonato: 10, andamentoNetto: 300 };
const gennaio = { mese: 'Gennaio', anno: 2027, risparmioCumulativo: 90, accantonato: 20, andamentoNetto: undefined,
  andamentoNettoStimaOttimistica: 320, andamentoNettoStimaPessimistica: 280 };
const conti = { disponibile: 120, accantonato: 25, totale: 350 };
const eGennaio = (mese: string) => mese === 'Gennaio';

it('il mese in corso finisce sul saldo dei conti, anche la stima', () => {
  expect(chiudiSulSaldoVero([dicembre, gennaio], conti, eGennaio)).toEqual([dicembre, {
    ...gennaio, risparmioCumulativo: 120, accantonato: 25, andamentoNetto: 350, andamentoNettoStimaOttimistica: 350, andamentoNettoStimaPessimistica: 350,
  }]);
});

it('non tocca niente se manca il mese in corso o i conti non sono ancora caricati', () => {
  expect(chiudiSulSaldoVero([dicembre], conti, eGennaio)).toEqual([dicembre]);
  expect(chiudiSulSaldoVero([dicembre, gennaio], { disponibile: 0, accantonato: 0, totale: 0 }, eGennaio)).toEqual([dicembre, gennaio]);
  expect(chiudiSulSaldoVero([], conti, eGennaio)).toEqual([]);
});

it("fondo pensione: l'anno si ricava a ritroso e un mese ripetuto conta una volta", () => {
  const righe = ['Percentuale', 'novembre', 'dicembre', 'gennaio', 'gennaio'].map((mese, i) => ({ mese, totAccumulato: i * 100 }));
  const k = (anno: number, mese: number) => anno * 12 + mese;
  expect([...fondoPensionePerMese(righe, new Date(2027, 1, 3))]).toEqual([[k(2027, 0), 400], [k(2026, 11), 200], [k(2026, 10), 100]]);
  expect(fondoPensionePerMese([{ mese: 'Gen 26', totCumulativo: 50 }], new Date(2027, 1, 3)).get(k(2026, 0))).toBe(50);
});
