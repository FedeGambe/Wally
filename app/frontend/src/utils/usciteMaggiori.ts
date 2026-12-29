import type { Transaction } from '../data/mockData';
import { MESI_STORIA, chiaveMeseTransazione, mediana } from './speseFuoriNorma';

/** Con meno mesi di storia un "di solito" direbbe poco. */
const MESI_MINIMI = 3;

export interface UscitaMaggiore {
  nome: string;
  valore: number;
  /** Spesa tipica in un mese: mediana dei 12 mesi prima, mesi a zero compresi. null se la storia è troppo corta. */
  solito: number | null;
}

/** Uscite del mese `chiave` (anno * 12 + mese, 0-11) per macro categoria: le `quante` più grandi,
 *  la somma del resto e il totale. Una categoria in negativo (rimborsi) conta nel totale ma non ha una barra sua. */
export function usciteMaggiori(uscite: Transaction[], chiave: number, quante = 5) {
  const perMacro = new Map<string, Map<number, number>>();
  let primoMese = chiave;
  for (const t of uscite) {
    const k = chiaveMeseTransazione(t);
    if (k === null || k > chiave || k < chiave - MESI_STORIA) continue;
    primoMese = Math.min(primoMese, k);
    const macro = t.macroCategoria || 'Altro';
    let mesi = perMacro.get(macro);
    if (!mesi) perMacro.set(macro, mesi = new Map());
    mesi.set(k, (mesi.get(k) ?? 0) + (Number(t.importo) || 0));
  }
  const storia = Array.from({ length: chiave - primoMese }, (_, i) => primoMese + i);
  const voci = [...perMacro].map(([nome, mesi]) => ({ nome, valore: mesi.get(chiave) ?? 0, mesi }));
  const ordinate = voci.filter(v => v.valore > 0).sort((a, b) => b.valore - a.valore);
  const maggiori: UscitaMaggiore[] = ordinate.slice(0, quante).map(({ nome, valore, mesi }) => ({
    nome,
    valore,
    solito: storia.length >= MESI_MINIMI ? mediana(storia.map(k => mesi.get(k) ?? 0)) : null
  }));
  return {
    totale: voci.reduce((s, v) => s + v.valore, 0),
    maggiori,
    altre: ordinate.slice(quante).reduce((s, v) => s + v.valore, 0)
  };
}
