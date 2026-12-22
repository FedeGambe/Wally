import type {
  Transaction,
  RisparmioMese,
  ContoPatrimonio,
  MeseAccantonato,
  RendimentoInvestimenti,
  ConsumoAutoWeek,
  EntrataRecord,
  InstrumentDetail,
  PensionRecord,
  Trasferimento,
} from './mockData';
import type { PresetUscita, PresetTrasferimento, PresetInvestimento } from '../config/datiBaseSeed';
import { MACRO_CATEGORIE_USCITE_SEED } from '../config/datiBaseSeed';
import { MESI_ITALIANI } from '../utils/date';

// ----------------------------------------------------
// DATI DIMOSTRATIVI (MODALITA' INCOGNITO)
// Interamente fittizi: nessun collegamento con conti, importi o
// movimenti reali. Sono generati: 36 mesi che finiscono nel mese di
// oggi, e tutte le serie (uscite, entrate, risparmio, conti, broker,
// fondo pensione, auto) escono dallo stesso giro, così i totali
// tornano fra una pagina e l'altra. Il "caso" ha un seme fisso per
// mese: gli stessi mesi danno sempre gli stessi numeri.
// ----------------------------------------------------

// La demo pubblicata e le sue previsioni precalcolate fissano la data
// impostando globalThis.WALLY_OGGI_DEMO prima di caricare questo file.
const fissata = (globalThis as { WALLY_OGGI_DEMO?: string }).WALLY_OGGI_DEMO;
const OGGI = fissata ? new Date(`${fissata}T12:00:00`) : new Date();
const MESI_STORICO = 36;

const caso = (seme: number) => () => {
  seme = (seme + 0x6d2b79f5) | 0;
  let t = Math.imul(seme ^ (seme >>> 15), 1 | seme);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const euro = (n: number) => Math.round(n * 100) / 100;
const due = (n: number) => String(n).padStart(2, '0');
const breve = (anno: number, mese: number) => `${MESI_ITALIANI[mese].slice(0, 3)} ${anno % 100}`;

export const DEMO_TRANSACTIONS: Transaction[] = [];
export const DEMO_ENTRATE_LIST: EntrataRecord[] = [];
export const DEMO_RISPARMIO_DATA: RisparmioMese[] = [];
export const DEMO_RENDIMENTI_MENSILI: RendimentoInvestimenti[] = [];
export const DEMO_HISTORICAL_CAR_MEASUREMENTS: ConsumoAutoWeek[] = [];
export const DEMO_FONDO_PENSIONE_DATA: PensionRecord[] = [];
export const DEMO_TRASFERIMENTI: Trasferimento[] = [];
export const DEMO_SCALABLE_MONTHLY: any[] = [];
export const DEMO_TRADE_REPUBLIC_MONTHLY: any[] = [];
export const DEMO_CRUSCOTTO_DATA: any[] = [];

export const DEMO_QUOTA_FONDO_PENSIONE = 110;

export const DEMO_PRESET_USCITE: PresetUscita[] = [
  { id: 'demo-pu1', nome: 'Rata Assicurazione', macroCategoria: 'Automobile', categoria: 'Assicurazione', conto: 'Santander', importo: 55, giornoDelMese: 3, primaria: true },
  { id: 'demo-pu2', nome: 'Rata Bollo', macroCategoria: 'Tasse', categoria: 'Bollo Auto', conto: 'Santander', importo: 18, giornoDelMese: 3, primaria: true },
  { id: 'demo-pu3', nome: 'Spotify', macroCategoria: 'Abbonamenti', categoria: 'Spotify', conto: 'Unicredit prepagata', importo: 11.99, giornoDelMese: 5, primaria: false },
  { id: 'demo-pu4', nome: 'iCloud', macroCategoria: 'Abbonamenti', categoria: 'iCloud', conto: 'Unicredit prepagata', importo: 2.99, giornoDelMese: 8, primaria: false },
];
export const DEMO_PRESET_TRASFERIMENTI: PresetTrasferimento[] = [
  { id: 'demo-pt1', categoria: 'Rata Assicurazione', contoOrdinante: 'Unicredit', contoBeneficiario: 'Santander', importo: 55 },
  { id: 'demo-pt2', categoria: 'Rata Bollo', contoOrdinante: 'Unicredit', contoBeneficiario: 'Santander', importo: 18 },
];
export const DEMO_PRESET_INVESTIMENTI: PresetInvestimento[] = [
  { id: 'demo-pi1', broker: 'Scalable', strumento: 'Indice Azionario Europa Demo', importo: 100 },
  { id: 'demo-pi2', broker: 'Trade Republic', strumento: 'Indice Mondiale Sostenibile Demo', importo: 150 },
];

// Spese variabili: [macro, categoria, descrizione, importo medio, primaria, probabilità nel mese, volte, conto]
type Voce = [string, string, string, number, boolean, number, number, string];
const VARIABILI: Voce[] = [
  ['Cibo', 'Spesa', 'Spesa supermercato', 48, true, 1, 4, 'Unicredit'],
  ['Cibo', 'Ristorante', 'Cena fuori', 28, false, 0.9, 2, 'Unicredit prepagata'],
  ['Cibo', 'Bar', 'Colazione al bar', 6, false, 1, 3, 'Contanti'],
  ['Trasporti', 'Parcheggio', 'Parcheggio in centro', 5, true, 0.7, 2, 'Contanti'],
  ['Trasporti', 'Treni', 'Biglietto del treno', 22, false, 0.35, 1, 'Unicredit prepagata'],
  ['Trasporti', 'Autostrada', 'Pedaggio autostrada', 14, false, 0.4, 1, 'Unicredit'],
  ['Shopping', 'Vestiti', 'Maglione e jeans', 65, false, 0.4, 1, 'Unicredit prepagata'],
  ['Shopping', 'Scarpe', 'Scarpe nuove', 75, false, 0.12, 1, 'Unicredit prepagata'],
  ['Shopping', 'Beni Personali', 'Articoli per la casa', 30, false, 0.45, 1, 'Unicredit'],
  ['Sport', 'Running', 'Iscrizione gara', 25, false, 0.25, 1, 'Unicredit prepagata'],
  ['Sport', 'Bici', 'Manutenzione bici', 35, false, 0.2, 1, 'Contanti'],
  ['Svago', 'Cinema', 'Cinema', 10, false, 0.6, 1, 'Contanti'],
  ['Svago', 'Eventi', 'Concerto', 45, false, 0.2, 1, 'Unicredit prepagata'],
  ['Svago', 'Bowling', 'Serata bowling', 18, false, 0.2, 1, 'Contanti'],
  ['Salute', 'Medicine', 'Farmacia', 18, true, 0.55, 1, 'Unicredit'],
  ['Salute', 'Visita Medica', 'Visita medica', 70, true, 0.2, 1, 'Unicredit'],
  ['Tecnologia', 'Telefono', 'Ricarica telefono', 9.99, true, 1, 1, 'Unicredit prepagata'],
  ['Tecnologia', 'Giochi', 'Videogioco', 40, false, 0.12, 1, 'Unicredit prepagata'],
  ['Regalo', 'Regalo', 'Regalo di compleanno', 35, false, 0.3, 1, 'Unicredit'],
  ['Istruzione', 'Istruzione', 'Corso di lingua', 60, false, 0.15, 1, 'Unicredit'],
  ['Automobile', 'Manutenzione', 'Tagliando e controlli', 140, true, 0.12, 1, 'Unicredit'],
  ['Automobile', 'Varie', 'Autolavaggio', 12, false, 0.4, 1, 'Contanti'],
];

const icona = (macro: string) => MACRO_CATEGORIE_USCITE_SEED.find(m => m.nome === macro)?.icon || '💸';

let liquidita = 3500;      // soldi sui conti prima del primo mese
let accantonato = 900;     // parte della liquidità su Santander (rate di assicurazione, bollo, gomme)
let valore = 6500;         // portafoglio titoli
let investitoCum = 6200;
let guadagno = valore - investitoCum;
let fondoCum = 2400;
let contachilometri = 32000;
let ultimoPieno = -1;
const broker = [
  { serie: DEMO_SCALABLE_MONTHLY, quota: 0.45, commissioni: 2.99, commCum: 0, intCum: 0 },
  { serie: DEMO_TRADE_REPUBLIC_MONTHLY, quota: 0.55, commissioni: 1, commCum: 0, intCum: 0 },
];

for (let i = MESI_STORICO - 1; i >= 0; i--) {
  const d = new Date(OGGI.getFullYear(), OGGI.getMonth() - i, 1);
  const anno = d.getFullYear(), mese = d.getMonth();
  const nome = MESI_ITALIANI[mese];
  const rnd = caso(anno * 12 + mese);
  const fino = i === 0 ? OGGI.getDate() : 28; // nel mese in corso solo fino a oggi
  const data = (g: number) => `${due(g)}/${due(mese + 1)}/${anno}`;
  const varia = (n: number) => euro(n * (0.7 + 0.6 * rnd()));

  // --- Uscite -----------------------------------------------------------
  let primarie = 0, secondarie = 0, n = 0;
  const spesa = (g: number, macroCategoria: string, categoria: string, descrizione: string, importo: number, primaria: boolean, conto: string) => {
    if (g > fino) return;
    if (primaria) primarie += importo; else secondarie += importo;
    DEMO_TRANSACTIONS.push({ id: `demo-t-${anno}-${mese + 1}-${n++}`, data: data(g), mese: nome.toLowerCase(), descrizione, macroCategoria, categoria, icon: icona(macroCategoria), conto, importo, primaria });
  };
  for (const p of DEMO_PRESET_USCITE) spesa(p.giornoDelMese, p.macroCategoria, p.categoria, p.nome, p.importo, p.primaria, p.conto);
  for (const [macro, categoria, descrizione, medio, primaria, prob, volte, conto] of VARIABILI) {
    for (let v = 0; v < volte; v++) {
      const g = 1 + Math.floor(rnd() * 28), importo = varia(medio);
      if (rnd() < prob) spesa(g, macro, categoria, descrizione, importo, primaria, conto);
    }
  }
  if (mese === 7) {
    spesa(2, 'Vacanze', 'Alloggio', 'Vacanze estive: alloggio', varia(420), false, 'Unicredit');
    spesa(9, 'Vacanze', 'Ristorante', 'Vacanze estive: cene', varia(130), false, 'Unicredit prepagata');
    spesa(12, 'Vacanze', 'Viaggio', 'Vacanze estive: traghetto', varia(150), false, 'Unicredit');
  }
  if (mese === 11) spesa(14, 'Regalo', 'Regalo', 'Regali di Natale', varia(160), false, 'Unicredit');
  if (mese === 2) spesa(15, 'Tasse', 'Tasse', 'Saldo tasse', varia(90), true, 'Unicredit');
  // Una spesa una tantum, da mostrare fra le voci straordinarie di Previsioni.
  if (i === 16) spesa(11, 'Automobile', 'Automobile', 'Acquisto auto usata', 12500, true, 'Unicredit');

  // --- Carburante (un pieno ogni due settimane) --------------------------
  for (const g of [6, 21]) {
    if (g > fino) continue;
    const oggiGiorno = Date.UTC(anno, mese, g) / 86_400_000;
    const km = Math.round((ultimoPieno < 0 ? 15 : oggiGiorno - ultimoPieno) * (19 + 12 * rnd()));
    ultimoPieno = oggiGiorno;
    contachilometri += km;
    const kmAlLitro = euro(17 + 4.5 * rnd());
    const litri = euro(km / kmAlLitro);
    const prezzo = Math.round((1.70 + 0.08 * Math.sin((anno * 12 + mese) / 5) + 0.04 * rnd()) * 1000) / 1000;
    const costo = euro(litri * prezzo);
    const eff = euro(kmAlLitro / 21.5);
    DEMO_HISTORICAL_CAR_MEASUREMENTS.push({
      settimana: `${g < 15 ? 1 : 3} ${breve(anno, mese)}`, data: data(g), mese: nome.toLowerCase(),
      costo, quantitaLitri: litri, prezzoAlLitro: prezzo, kmFinali: contachilometri, kmEffettuati: km,
      kmAlLitro, kmAlLitroAuto: euro(kmAlLitro - 0.3), euroPer100Km: euro(costo / km * 100),
      kmPersi: eff < 0.85 ? euro((0.85 - eff) * 40) : 0, efficienzaPercentuale: eff,
      esitoSettimana: eff > 0.93 ? 'Ottima' : eff > 0.87 ? 'Buona' : eff > 0.83 ? 'Nella media' : 'Sopra media',
      costoExtra: eff < 0.85 ? euro((0.85 - eff) * 10) : 0,
    });
    spesa(g, 'Automobile', 'Rifornimento', 'Rifornimento carburante', costo, true, 'Unicredit');
  }

  // --- Entrate -----------------------------------------------------------
  let entrate = 0, e = 0;
  const entrata = (g: number, categoria: string, descrizione: string, importo: number, conto = 'Unicredit') => {
    if (g > fino) return;
    entrate += importo;
    DEMO_ENTRATE_LIST.push({ id: `demo-e-${anno}-${mese + 1}-${e++}`, data: data(g), mese: nome, anno, descrizione, categoria, conto, importo });
  };
  const stipendio = 1900 + 100 * (anno - OGGI.getFullYear() + 2);
  entrata(10, 'Stipendio', `Stipendio ${nome}`, mese === 11 ? stipendio * 2 : mese === 5 ? Math.round(stipendio * 1.8) : stipendio);
  if (mese % 3 === 2) entrata(15, 'Dividendi', 'Dividendi trimestrali', varia(32), 'Scalable');
  entrata(1, 'Interessi', 'Interessi sul conto', varia(9), 'Trade Republic');
  // Senza rnd(), per non spostare le altre cifre della demo.
  entrata(2, 'Interessi', 'Interessi sul conto', 4 + (mese % 4), 'Santander');
  entrata(3, 'Interessi', 'Interessi sulla liquidità', 3 + (mese % 3), 'Scalable');
  if (mese === 11) entrata(13, 'Nonna Anna', 'Regalo di Natale', 100, 'Contanti');
  if (mese === 3) entrata(8, 'Nonno Ago', 'Regalo di compleanno', 150, 'Contanti');

  // --- Trasferimenti -----------------------------------------------------
  let tr = 0;
  const sposta = (g: number, categoria: string, contoOrdinante: string, contoBeneficiario: string, importo: number) => {
    if (g > fino) return false;
    DEMO_TRASFERIMENTI.push({ id: `demo-tr-${anno}-${mese + 1}-${tr++}`, mese: nome, anno, categoria, contoOrdinante, contoBeneficiario, importo });
    return true;
  };
  for (const p of DEMO_PRESET_TRASFERIMENTI) if (sposta(3, p.categoria, p.contoOrdinante, p.contoBeneficiario, p.importo)) accantonato += p.importo;
  if (sposta(4, 'Accantonamento', 'Unicredit', 'Santander', 40)) accantonato += 40;
  if (i === 16) accantonato = Math.max(0, accantonato - 1200);
  sposta(12, 'Ricarica', 'Unicredit', 'Unicredit prepagata', 150);
  sposta(12, 'Prelievo', 'Unicredit', 'Contanti', 80);

  // --- Investimenti ------------------------------------------------------
  const investito = fino >= 11 ? Math.round((350 + 100 * rnd()) / 10) * 10 : 0;
  sposta(11, 'PAC', 'Unicredit', 'Scalable', Math.round(investito * 0.45));
  sposta(11, 'PAC', 'Unicredit', 'Trade Republic', investito - Math.round(investito * 0.45));
  const perc = euro((rnd() - 0.36) * 4.2);
  const rendimento = euro(valore * perc / 100);
  investitoCum += investito;
  guadagno = euro(guadagno + rendimento);
  valore = euro(investitoCum + guadagno);
  DEMO_RENDIMENTI_MENSILI.push({
    mese: breve(anno, mese), rendimentoMensileEuro: rendimento, rendimentoMensilePerc: perc,
    importoMensileInvestito: investito, rendimentoCumulativoEuro: guadagno,
    rendimentoCumulativoPerc: euro(guadagno / investitoCum * 100),
    importoInvestitoCumulato: investitoCum, valoreAttualePortafoglio: valore,
  });
  for (const b of broker) {
    const interessi = b.quota > 0.5 ? varia(9) : 0;
    b.commCum = euro(b.commCum + b.commissioni);
    b.intCum = euro(b.intCum + interessi);
    b.serie.push({
      mese: breve(anno, mese), anno,
      rendimentoMensileEuro: euro(rendimento * b.quota), rendimentoMensilePerc: perc,
      importoMensileInvestitoe: euro(investito * b.quota),
      rendimentoCumulativoEuro: euro(guadagno * b.quota), rendimentoCumulativoPerc: euro(guadagno / investitoCum * 100),
      totaleInvestito: euro(investitoCum * b.quota), saldoConto: euro(valore * b.quota), saldoContoCompleto: euro(valore * b.quota),
      interessiConto: interessi, interessiContoComulativo: b.intCum,
      commissioniMensili: b.commissioni, commissioniomulative: b.commCum,
      dividendi: mese % 3 === 2 ? varia(32 * b.quota) : 0,
    });
  }

  // --- Fondo pensione ----------------------------------------------------
  const tfr = DEMO_QUOTA_FONDO_PENSIONE + (anno - OGGI.getFullYear() + 2);
  const totMensile = fino >= 10 ? tfr + 40 + 20 + 40 : 0;
  if (totMensile) {
    fondoCum += totMensile;
    DEMO_FONDO_PENSIONE_DATA.push({ mese: breve(anno, mese), tfr, contrBase: 40, contrVolont: 20, contrAzienda: 40, totMensile, totCumulativo: fondoCum });
  }

  // --- Riga di Risparmio del mese ----------------------------------------
  const speseTotali = euro(primarie + secondarie);
  const risparmioNetto = euro(entrate - speseTotali - investito);
  liquidita = euro(liquidita + risparmioNetto);
  DEMO_RISPARMIO_DATA.push({
    mese: nome, anno, entrate: euro(entrate), speseTotali, spesePrimarie: euro(primarie), speseSecondarie: euro(secondarie),
    spendibile: euro(Math.max(0, entrate * 0.5 - speseTotali)), investito, risparmioNetto,
    andamentoRisparmio: liquidita, andamentoAccantonato: euro(accantonato),
  });
}
DEMO_TRANSACTIONS.reverse(); // le più recenti in cima

// --- Cruscotto per anno (stessa forma di backend/domain/cruscotto.py) ------
let annoPrima = { inv: 0, rend: 0 };
for (const anno of [...new Set(DEMO_TRADE_REPUBLIC_MONTHLY.map(r => r.anno))]) {
  const righe = DEMO_RENDIMENTI_MENSILI.filter(r => r.mese.endsWith(` ${anno % 100}`));
  const fine = righe[righe.length - 1];
  const inv = fine.importoInvestitoCumulato, investitoAnnuale = euro(inv - annoPrima.inv);
  const media = euro(righe.reduce((s, r) => s + r.rendimentoMensilePerc, 0) / righe.length);
  DEMO_CRUSCOTTO_DATA.unshift({
    anno,
    azioniInvestitoCum: euro(inv * 0.6), azioniInvestitoAnno: euro(investitoAnnuale * 0.6),
    obbligazioniInvestitoCum: euro(inv * 0.25), obbligazioniInvestitoAnno: euro(investitoAnnuale * 0.25),
    monetariInvestitoCum: euro(inv * 0.15), monetariInvestitoAnno: euro(investitoAnnuale * 0.15),
    investitoCumulativo: inv, investitoAnnuale,
    rendimentoCumulativoEuro: fine.rendimentoCumulativoEuro,
    rendimentoAnnualeEuro: euro(fine.rendimentoCumulativoEuro - annoPrima.rend),
    rendimentoMedioMensilePerc: media,
    rendimentoAnnuoStimatoPerc: euro(media * 12),
  });
  annoPrima = { inv, rend: fine.rendimentoCumulativoEuro };
}

// --- Conti e capitale impegnato: la fotografia di oggi ---------------------
const scalable = euro(valore * 0.45), tradeRepublic = euro(valore - scalable);
const conto = (id: number, categoria: string, disponibile: number, investito = 0, impegnato = 0): ContoPatrimonio => ({
  id: `demo-c${id}`, categoria,
  capitaleTotale: euro(disponibile + investito + impegnato), capitaleDisponibile: euro(disponibile),
  capitaleInvestito: investito, capitaleImpegnato: euro(impegnato), sogliaAllarme: 5000,
});
export const DEMO_CONTI_PATRIMONIO: ContoPatrimonio[] = [
  { ...conto(1, 'Unicredit', liquidita - accantonato - 3900, 0, 0), sogliaAllarme: 3000 },
  { ...conto(2, 'Santander', 600, 0, accantonato), allarmeSoglia: 60, rimanenteSoglia: 1200 },
  { ...conto(3, 'Santander Vincolato', 1500), sogliaAllarme: 1000 },
  conto(4, 'Trade Republic', 900, tradeRepublic),
  conto(5, 'Scalable', 400, scalable),
  { ...conto(6, 'Unicredit prepagata', 250), sogliaAllarme: 100 },
  { ...conto(7, 'Contanti', 250), sogliaAllarme: 100 },
];

// Saldo per categoria a fine mese, come la scheda "Capitale Accantonato".
export const DEMO_STORICO_ACCANTONATO: MeseAccantonato[] = DEMO_RISPARMIO_DATA.map(r => ({
  mese: r.mese, anno: r.anno,
  categorie: {
    'Assicurazione auto': euro((r.andamentoAccantonato ?? 0) * 0.55),
    'Bollo auto': euro((r.andamentoAccantonato ?? 0) * 0.15),
    'Gomme e manutenzione': euro((r.andamentoAccantonato ?? 0) * 0.3),
  },
}));

// Strumenti: quote del valore di ogni broker. La resa è quella "relativa" di ogni strumento;
// gli importi investiti sono poi riscalati perché la somma torni con il portafoglio.
type Quota = [string, InstrumentDetail['tipo'], number, number, number]; // nome, tipo, quota, resa %, mese %
const strumenti = (totale: number, quote: Quota[]): InstrumentDetail[] => {
  const k = (totale * investitoCum / valore) / quote.reduce((s, q) => s + totale * q[2] / (1 + q[3] / 100), 0);
  return quote.map(([nome, tipo, quota, resa, mensile]) => {
    const saldo = euro(totale * quota), importoInvestito = euro(k * saldo / (1 + resa / 100));
    return {
      nome, tipo, importoInvestito, saldoConto: saldo,
      rendimentoMensileEuro: euro(saldo * mensile / 100), rendimentoMensilePerc: mensile,
      rendimentoCumulativoEuro: euro(saldo - importoInvestito), rendimentoCumulativoPerc: euro((saldo / importoInvestito - 1) * 100),
    };
  });
};
export const DEMO_SCALABLE_INSTRUMENTS = strumenti(scalable, [
  ['Indice Azionario Europa Demo', 'ETF', 0.42, 21, 1.8],
  ['Indice Globale Value Demo', 'ETF', 0.45, 18, -0.5],
  ['Azienda Demo Alpha S.p.A.', 'Azioni', 0.09, 32, 4.2],
  ['Liquidità Broker Alpha Demo', 'Liquidita', 0.04, 2, 0.2],
]);
export const DEMO_TRADE_REPUBLIC_INSTRUMENTS = strumenti(tradeRepublic, [
  ['Indice Mondiale Sostenibile Demo', 'ETF', 0.2, 24, 2],
  ['Indice Tecnologico USA Demo', 'ETF', 0.18, 28, 2.3],
  ['Obbligazionario Governativo Demo', 'ETF', 0.56, 4, 0.7],
  ['Interessi Conto Broker Beta Demo', 'Liquidita', 0.06, 3.5, 0.3],
]);

// Versato di ogni mese per strumento, come le colonne dei fogli broker: serve alla
// ripartizione per asset class (andamento e Conti > Resoconto).
const colonnePerStrumento = (righe: any[], lista: InstrumentDetail[]): Record<string, string> => {
  const totale = lista.reduce((s, x) => s + x.importoInvestito, 0);
  // Il primo mese porta anche il capitale di partenza, così le somme tornano con l'investito.
  righe.forEach((r, i) => { for (const x of lista) r[x.nome] = euro((i ? r.importoMensileInvestitoe : r.totaleInvestito) * x.importoInvestito / totale); });
  return Object.fromEntries(lista.map(x => [x.nome,
    x.tipo === 'Liquidita' ? 'monetari' : x.nome.startsWith('Obbligazion') ? 'obbligazioni' : 'azioni']));
};
export const DEMO_SCALABLE_CATEGORIE = colonnePerStrumento(DEMO_SCALABLE_MONTHLY, DEMO_SCALABLE_INSTRUMENTS);
export const DEMO_TRADE_REPUBLIC_CATEGORIE = colonnePerStrumento(DEMO_TRADE_REPUBLIC_MONTHLY, DEMO_TRADE_REPUBLIC_INSTRUMENTS);

export const DEMO_RISPARMIO_HEADERS: string[] = [
  'Mese', 'Entrate', 'Spese Totali', 'Spese Primarie', '35%', 'Spese Secondarie', '15%',
  'Spendibile', 'Investiti', '15% Inv', 'Risparmio', '35% Risp', 'Netto Totale', 'Netto 50%'
];
