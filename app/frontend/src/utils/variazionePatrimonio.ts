import type { RendimentoInvestimenti } from '../data/mockData';
import { toMeseCompatto } from './date';

interface MeseRisparmio { mese: string; anno: number; risparmioNetto: number; investito: number }

/**
 * Di quanto è cambiato il patrimonio nell'ultimo mese della lista: risparmio rimasto sui
 * conti più variazione di valore degli investimenti. Il valore vero si conosce solo con la
 * verifica di fine mese: senza, vale quello del mese prima più quanto versato (cioè il
 * rendimento cumulato resta l'ultimo noto, come "Portafoglio attuale" in Investimenti) e
 * `stima` è true.
 * Esempio: 1.000 € rimasti sui conti, 400 € investiti, verifica non ancora fatta: +1.400 €, stima.
 * `stipendioAtteso`: stipendio mediano da contare se quello del mese non è ancora arrivato
 * (come Entrate e Spendibile in Home); anche così è una stima.
 * `mesi` in ordine di tempo. Null se manca il mese prima con cui confrontare.
 */
export function variazionePatrimonio(mesi: MeseRisparmio[], rendimenti: RendimentoInvestimenti[], stipendioAtteso = 0): { mese: string; importo: number; stima: boolean } | null {
  if (mesi.length < 2) return null;
  const perMese = new Map(rendimenti.map(r => [toMeseCompatto(r.mese), r]));
  let valore = 0, prima = 0, stima = false;
  for (const m of mesi) {
    const riga = perMese.get(toMeseCompatto(`${m.mese} ${m.anno}`));
    const vero = Number(riga?.valoreAttualePortafoglio || 0);
    prima = valore;
    stima = !(vero > 0);
    valore = stima ? prima + Number(riga?.importoMensileInvestito || m.investito || 0) : vero;
  }
  const ultimo = mesi[mesi.length - 1];
  return { mese: ultimo.mese, importo: ultimo.risparmioNetto + stipendioAtteso + valore - prima, stima: stima || stipendioAtteso > 0 };
}
