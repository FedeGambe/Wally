/**
 * Calcoli delle schede "Approfondimenti" dell'Analisi periodo di Entrate.
 * Funzioni pure: lavorano su righe `{ k, categoria, importo }` dove `k` è il mese
 * come numero progressivo (anno * 12 + mese, 0 = gennaio, come usePeriodoAnalisi).
 */

export interface RigaEntrata { k: number; categoria: string; importo: number }

const somma = (xs: number[]) => xs.reduce((s, v) => s + v, 0);

/** Totale per mese, solo i mesi con almeno una riga. */
function totaliPerMese(righe: RigaEntrata[]) {
  const m = new Map<number, number>();
  righe.forEach(r => m.set(r.k, (m.get(r.k) ?? 0) + r.importo));
  return m;
}

/**
 * Entrate contro spese, mese per mese. `spesePerMese`: i mesi senza riga nel foglio
 * Risparmio mancano dalla mappa e restano `null` (non sono "zero spese"). Il tasso di
 * risparmio e le spese medie si calcolano solo sui mesi di cui si conoscono le spese.
 */
export function entrateVsSpese(righe: RigaEntrata[], spesePerMese: Map<number, number>, inizio: number, fine: number) {
  const entrate = totaliPerMese(righe);
  const punti: { k: number; entrate: number; spese: number | null; tasso: number | null }[] = [];
  for (let k = inizio; k <= fine; k++) {
    const e = entrate.get(k) ?? 0;
    const sp = spesePerMese.get(k) ?? null;
    // Tasso di risparmio del mese: serve la spesa nota e un'entrata.
    punti.push({ k, entrate: e, spese: sp, tasso: sp !== null && e > 0 ? ((e - sp) / e) * 100 : null });
  }
  const noti = punti.filter(p => p.spese !== null);
  const totEntrate = somma(noti.map(p => p.entrate));
  const totSpese = somma(noti.map(p => p.spese as number));
  return {
    punti,
    mesiConSpese: noti.length,
    tasso: totEntrate > 0 ? ((totEntrate - totSpese) / totEntrate) * 100 : null,
    speseMedie: noti.length ? totSpese / noti.length : null,
    mesiInRosso: noti.filter(p => (p.spese as number) > p.entrate).length,
  };
}

/**
 * La fonte principale (categoria con più entrate nel periodo): quanto pesa, la sua
 * cifra mese per mese e quanto varia (coefficiente di variazione = scarto tipico /
 * media sui mesi con entrate; un mese in mezzo senza entrata di quella fonte conta zero).
 */
export function fontePrincipale(righe: RigaEntrata[], inizio: number, fine: number) {
  const perCategoria = new Map<string, number>();
  righe.forEach(r => perCategoria.set(r.categoria, (perCategoria.get(r.categoria) ?? 0) + r.importo));
  const totale = somma([...perCategoria.values()]);
  const top = [...perCategoria.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!top || totale <= 0) return null;
  const mensili = totaliPerMese(righe.filter(r => r.categoria === top[0]));
  // Solo i mesi tra la prima e l'ultima entrata (di qualsiasi categoria): i mesi ancora
  // vuoti in fondo al periodo (es. il mese in corso) non sono "mesi senza stipendio".
  const ks = righe.map(r => r.k).filter(k => k >= inizio && k <= fine);
  const primoMese = Math.min(...ks);
  const ultimoMese = Math.max(...ks);
  const serie: { k: number; valore: number }[] = [];
  for (let k = primoMese; k <= ultimoMese; k++) serie.push({ k, valore: mensili.get(k) ?? 0 });
  const media = somma(serie.map(s => s.valore)) / serie.length;
  const varianza = somma(serie.map(s => (s.valore - media) ** 2)) / serie.length;
  const conValore = serie.filter(s => s.valore > 0);
  return {
    categoria: top[0],
    quota: (top[1] / totale) * 100,
    serie,
    media,
    cv: media > 0 ? Math.sqrt(varianza) / media : 0,
    primo: conValore[0]?.valore ?? null,
    ultimo: conValore[conValore.length - 1]?.valore ?? null,
  };
}

/**
 * Ogni mese del periodo contro lo stesso mese 12 mesi prima; `haPrima` se l'anno prima ha dati.
 * Si ferma all'ultimo mese con entrate: i mesi ancora vuoti in fondo (il periodo include il
 * resto dell'anno, il mese in corso non ha ancora lo stipendio) non vanno confrontati.
 */
export function annoSuAnno(righe: RigaEntrata[], inizio: number, fine: number) {
  const m = totaliPerMese(righe);
  const conDati = [...m.keys()].filter(k => k >= inizio && k <= fine);
  const ultimo = conDati.length ? Math.max(...conDati) : fine;
  const punti: { k: number; corrente: number; prima: number }[] = [];
  for (let k = inizio; k <= ultimo; k++) punti.push({ k, corrente: m.get(k) ?? 0, prima: m.get(k - 12) ?? 0 });
  const corrente = somma(punti.map(p => p.corrente));
  const prima = somma(punti.map(p => p.prima));
  return {
    punti, corrente, prima,
    haPrima: prima > 0,
    differenza: corrente - prima,
    percentuale: prima > 0 ? ((corrente - prima) / prima) * 100 : null,
  };
}

const MESI_MINIMI = 3;
const MAX_UNA_TANTUM = 6;
const MAX_GRANDI = 5;

/**
 * Entrate fuori dal normale: una categoria è "ricorrente" se ha entrate in almeno metà
 * dei mesi che hanno entrate nel periodo (con meno di 3 mesi non si distingue, `valido`
 * è false). Le una tantum sono le righe delle altre categorie, dalla più grande.
 */
export function entrateFuoriNorma<T extends RigaEntrata>(righe: T[]) {
  const mesi = new Set(righe.map(r => r.k));
  const perCategoria = new Map<string, Set<number>>();
  righe.forEach(r => perCategoria.set(r.categoria, (perCategoria.get(r.categoria) ?? new Set()).add(r.k)));
  const valido = mesi.size >= MESI_MINIMI;
  const soglia = Math.ceil(mesi.size / 2);
  const dalla = (a: T, b: T) => b.importo - a.importo;
  return {
    valido,
    unaTantum: valido ? righe.filter(r => (perCategoria.get(r.categoria)?.size ?? 0) < soglia).sort(dalla).slice(0, MAX_UNA_TANTUM) : [],
    grandi: [...righe].sort(dalla).slice(0, MAX_GRANDI),
  };
}
