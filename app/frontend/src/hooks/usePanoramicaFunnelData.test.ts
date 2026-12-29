import { describe, it, expect } from 'vitest';
import { calcolaFlussoMese, type FunnelData } from './usePanoramicaFunnelData';

const dati = (entrate: number, investito: number, venduto = 0) => ({
  entrate: [{ mese: 'Dicembre', anno: 2026, importo: entrate }],
  uscite: [
    { mese: 'Dicembre', data: '05/12/2026', primaria: true, macroCategoria: 'Casa', importo: 600 },
    { mese: 'Dicembre', data: '06/12/2026', primaria: false, macroCategoria: 'Svago', importo: 200 }
  ],
  scalable: [{ mese: 'Dic 26', etf: investito, bond: -venduto }],
  scalableColumnCategories: { etf: 'azioni', bond: 'obbligazioni' }
});

// Come Recharts: il valore del nodo è il maggiore fra ingressi e uscite.
const valore = ({ nodes, links }: FunnelData, nome: string) => {
  const i = nodes.findIndex(n => n.name === nome);
  const somma = (lato: 'source' | 'target') => links.filter(l => l[lato] === i).reduce((s, l) => s + l.value, 0);
  return i === -1 ? null : Math.max(somma('source'), somma('target'));
};

describe('calcolaFlussoMese', () => {
  it('se si usa più di quanto entra, Entrate resta quella vera e il resto viene da esterno', () => {
    const f = calcolaFlussoMese(dati(1000, 500), 'Dicembre', 2026)!;
    expect(valore(f, 'Entrate')).toBe(1000);
    expect(valore(f, 'Da esterno')).toBe(300);
    expect(valore(f, 'Totale del mese')).toBe(1300);
    expect(valore(f, 'Investimenti')).toBe(500);
    expect(valore(f, 'Risparmiato')).toBeNull();
  });
  it('se avanza qualcosa, va in Risparmiato senza nodi in più', () => {
    const f = calcolaFlussoMese(dati(2000, 500), 'Dicembre', 2026)!;
    expect(valore(f, 'Entrate')).toBe(2000);
    expect(valore(f, 'Risparmiato')).toBe(700);
    expect(valore(f, 'Da esterno')).toBeNull();
  });
  it('un ribilanciamento è coperto dalla vendita, non da esterno', () => {
    const f = calcolaFlussoMese(dati(1000, 2200, 2000), 'Dicembre', 2026)!;
    expect(valore(f, 'Entrate')).toBe(1000);
    expect(valore(f, 'Vendite investimenti')).toBe(2000);
    expect(valore(f, 'Investimenti')).toBe(2200);
    expect(valore(f, 'Totale del mese')).toBe(3000);
    expect(valore(f, 'Da esterno')).toBeNull();
  });
  it('vendita che non basta: tre fonti; vendita che avanza: resta liquido', () => {
    const manca = calcolaFlussoMese(dati(1000, 2500, 2000), 'Dicembre', 2026)!;
    expect(valore(manca, 'Da esterno')).toBe(300);
    expect(valore(manca, 'Totale del mese')).toBe(3300);
    const avanza = calcolaFlussoMese(dati(1000, 0, 2000), 'Dicembre', 2026)!;
    expect(valore(avanza, 'Rimasto liquido')).toBe(2200);
    expect(valore(avanza, 'Risparmiato')).toBeNull();
  });
  it('mese con solo una vendita: nessun nodo Entrate', () => {
    const f = calcolaFlussoMese(dati(0, 0, 2000), 'Dicembre', 2026)!;
    expect(valore(f, 'Entrate')).toBeNull();
    expect(valore(f, 'Vendite investimenti')).toBe(2000);
  });
  it('se entrate e uscite pareggiano, nessuno dei due', () => {
    const f = calcolaFlussoMese(dati(1300, 500), 'Dicembre', 2026)!;
    expect(valore(f, 'Entrate')).toBe(1300);
    expect(valore(f, 'Risparmiato')).toBeNull();
    expect(valore(f, 'Da esterno')).toBeNull();
  });
});
