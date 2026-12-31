/**
 * Utility per gestire mesi e anni delle transazioni/date del foglio Google Sheet.
 * Usato da App.tsx, Header.tsx e dagli hook di pagina (useEntrateData, useUsciteData,
 * usePatrimonioData, usePanoramicaData, useInvestimentiData) per popolare i filtri
 * anno/mese e per interpretare le date scritte nel foglio (che possono arrivare in
 * formati diversi: nome mese esteso, abbreviato, italiano o inglese).
 */

/**
 * Nomi dei mesi in italiano, in ordine calendario. Era duplicato alla lettera
 * in 6 file (App, Header, Entrate, Investimenti, Panoramica, Patrimonio).
 */
export const MESI_ITALIANI = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
];

/**
 * Riconosce il mese da una stringa libera (nome completo, abbreviato, IT o EN:
 * "Gennaio", "Gen", "Gen 26", "Jan"...). Ritorna -1 se non riconosciuto.
 * Versione unificata: prima esisteva anche una variante a match esatto che
 * falliva silenziosamente su abbreviazioni, con comportamento diverso da qui a lì.
 */
export function getMonthIndex(mese: string): number {
  const clean = String(mese || '').toLowerCase().trim();
  if (clean.includes('gen') || clean.includes('jan')) return 0;
  if (clean.includes('feb')) return 1;
  if (clean.includes('mar')) return 2;
  if (clean.includes('apr')) return 3;
  if (clean.includes('mag') || clean.includes('may')) return 4;
  if (clean.includes('giu') || clean.includes('jun')) return 5;
  if (clean.includes('lug') || clean.includes('jul')) return 6;
  if (clean.includes('ago') || clean.includes('aug')) return 7;
  if (clean.includes('set') || clean.includes('sep')) return 8;
  if (clean.includes('ott') || clean.includes('oct')) return 9;
  if (clean.includes('nov')) return 10;
  if (clean.includes('dic') || clean.includes('dec')) return 11;
  return -1;
}

export const MESI_ABBREVIATI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

/**
 * True se mese/anno sono successivi al mese corrente reale. Usata per non
 * mostrare in grafici/tabelle righe "future" (es. transazioni ricorrenti
 * pre-scritte sul foglio per mesi non ancora arrivati).
 */
export function isMeseAnnoFuturo(mese: string, anno: number): boolean {
  const meseIdx = getMonthIndex(mese);
  if (meseIdx === -1 || !anno) return false;
  const oggi = new Date();
  return anno * 12 + meseIdx > oggi.getFullYear() * 12 + oggi.getMonth();
}

/**
 * Comprime un valore "mese" (es. "Giugno 2026" o "Giu 26") nel formato compatto
 * "Giu 26", usato su mobile per recuperare spazio orizzontale.
 */
export function toMeseCompatto(mese: string): string {
  const idx = getMonthIndex(mese);
  if (idx === -1) return mese;
  const yearMatch = String(mese).match(/(\d{4}|\d{2})/);
  const yearShort = yearMatch ? yearMatch[1].slice(-2) : '';
  return yearShort ? `${MESI_ABBREVIATI[idx]} ${yearShort}` : MESI_ABBREVIATI[idx];
}

/**
 * Estrae l'anno da una data transazione in formato gg/mm/aaaa o simili,
 * con fallback su pattern "20xx" nella stringa o anno corrente.
 */
export function getTransactionYear(t: { data?: string }): number {
  if (!t.data) return new Date().getFullYear();
  // Divide la stringa su "/" o "-": ci aspettiamo gg/mm/aaaa oppure aaaa-mm-gg.
  const parts = t.data.split(/[\/\-]/);
  if (parts.length === 3) {
    // L'anno può stare in ultima posizione (gg/mm/aaaa) o in prima (aaaa-mm-gg):
    // capiamo quale dei due pezzi è l'anno guardando quale ha 4 cifre.
    const yearPart = parts[2].length === 4 ? parts[2] : parts[0].length === 4 ? parts[0] : parts[2];
    const parsedYear = parseInt(yearPart, 10);
    if (!isNaN(parsedYear)) {
      // Anno a 2 cifre (es. "24") -> assumiamo 20xx (non gestiamo il 1900).
      if (parsedYear < 100) return 2000 + parsedYear;
      return parsedYear;
    }
  }
  // Fallback 1: cerca un anno a 4 cifre tipo "20xx" ovunque nella stringa.
  const match = t.data.match(/\b(20\d{2})\b/);
  if (match) return parseInt(match[1], 10);

  // Fallback 2: cerca "/aa" finale (es. "12/24") e assume 20aa.
  const match2 = t.data.match(/\/(\d{2})$/);
  if (match2) return 2000 + parseInt(match2[1], 10);

  // Fallback finale: se proprio non si riesce a interpretare, usa l'anno corrente.
  return new Date().getFullYear();
}

/**
 * Data di una transazione ("gg/mm/aaaa" o "aaaa-mm-gg") in millisecondi, per
 * ordinare per data. Data non leggibile → 0 (finisce in fondo nell'ordine decrescente).
 */
export function dataTransazioneMs(data: string | undefined): number {
  const parti = String(data || '').trim().split(/[\/\-.]/).map(p => parseInt(p, 10));
  if (parti.length !== 3 || parti.some(isNaN)) return 0;
  let [g, m, a] = parti;
  if (String(data).trim().split(/[\/\-.]/)[0].length === 4) [a, m, g] = parti;
  if (a < 100) a += 2000;
  return new Date(a, m - 1, g).getTime();
}

/** "a dicembre", "ad agosto": con la d eufonica davanti alla a. */
export const aMese = (mese: string) => `${/^a/i.test(mese) ? 'ad' : 'a'} ${mese.toLowerCase()}`;
