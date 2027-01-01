import React from 'react';
import RigheTelefono from '../RigheTelefono';

// Estratto da CruscottoGenerale.tsx: tabella "Distribuzione Asset Class per Anno".
interface CruscottoAssetClassTableProps {
  cruscottoRows: any[];
  formatEuro: (val: any) => string;
}

// Valore assente nel foglio (formatEuro lo mostrerebbe come "***").
const mancante = (v: any) => v === undefined || v === null || v === '' || isNaN(Number(v));

// Nome della colonna e inizio dei campi della riga (…InvestitoCum, …InvestitoAnno).
const CLASSI = [['Azioni', 'azioni'], ['Obbligazioni', 'obbligazioni'], ['Monetari', 'monetari']] as const;

export default function CruscottoAssetClassTable({ cruscottoRows, formatEuro }: CruscottoAssetClassTableProps) {
  // Importo dell'anno col segno: "+" solo se il dato c'è ed è positivo, niente "+***".
  const conSegno = (v: any) => mancante(v) ? formatEuro(v) : `${Number(v) > 0 ? '+' : ''}${formatEuro(v)}`;

  return (
    // Su computer l'altezza della riga la decide l'Inspector accanto: la tabella la riempie e scorre dentro.
    <div className="lg:col-span-2 lg:relative">
    <div className="bg-white p-6 rounded-3xl border border-hairline shadow-sm transition-all duration-300 hover:shadow-md flex flex-col lg:absolute lg:inset-0">
      <h2 className="font-bold text-ink font-display text-base shrink-0">Distribuzione Asset Class per Anno</h2>
      <p className="text-xs text-ink-soft mt-1 mb-3 shrink-0">Il totale investito a fine anno<span className="hidden md:inline"> e, sotto, quanto è cambiato nell'anno</span></p>
      {/* Telefono: un anno per riga, valutazione accanto all'anno, asset class in griglia */}
      <RigheTelefono
        righe={cruscottoRows.map((row: any) => {
          const parti = [row.azioniInvestitoCum, row.obbligazioniInvestitoCum, row.monetariInvestitoCum, row.rendimentoCumulativoEuro];
          const valutazione = parti.some(mancante) ? undefined : parti.reduce((s: number, v: any) => s + Number(v), 0);
          return {
            chiave: row.anno,
            titolo: row.anno,
            destra: formatEuro(valutazione),
            cifre: [
              { etichetta: 'Azioni', valore: formatEuro(row.azioniInvestitoCum) },
              { etichetta: 'Obbligazioni', valore: formatEuro(row.obbligazioniInvestitoCum) },
              { etichetta: 'Monetari', valore: formatEuro(row.monetariInvestitoCum) },
              { etichetta: 'Azioni anno', valore: conSegno(row.azioniInvestitoAnno) },
              { etichetta: 'Obblig. anno', valore: conSegno(row.obbligazioniInvestitoAnno) },
              { etichetta: 'Monet. anno', valore: conSegno(row.monetariInvestitoAnno) }
            ]
          };
        })}
      />
      <div
        className="hidden md:block overflow-x-auto lg:overflow-y-auto lg:min-h-0"
      >
        <table className="w-full text-xs text-left whitespace-nowrap border-collapse">
          <thead>
            <tr className="border-b border-hairline dark:border-white/10 text-2xs font-bold text-ink-soft">
              <th scope="col" className="py-3 px-3">Anno</th>
              {CLASSI.map(([nome]) => <th key={nome} scope="col" className="py-3 px-3 text-right">{nome}</th>)}
              <th scope="col" className="py-3 px-3 text-right">Valutazione</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline dark:divide-white/10">
            {cruscottoRows.map((row: any) => {
              // Stessa formula del box "Portafoglio Attuale": capitale cumulato investito
              // nelle 3 asset class + plusvalenza cumulata a fine anno. Le commissioni NON
              // si sommano qui: il rendimento (foglio Rendimenti) è già calcolato al netto
              // di quelle, sommarle di nuovo sarebbe doppio conteggio.
              // Se manca una delle quattro parti la somma sarebbe sbagliata (prima
              // contava 0): la valutazione resta vuota invece di sottostimare.
              const parti = [row.azioniInvestitoCum, row.obbligazioniInvestitoCum, row.monetariInvestitoCum, row.rendimentoCumulativoEuro];
              const valuationSum = parti.some(mancante) ? undefined : parti.reduce((s: number, v: any) => s + Number(v), 0);
              return (
                <tr key={row.anno} className="hover:bg-canvas/60 dark:hover:bg-white/5">
                  <th scope="row" className="py-3 px-3 text-left font-semibold text-ink">{row.anno}</th>
                  {CLASSI.map(([nome, campo]) => (
                    <td key={nome} className="py-3 px-3 text-right font-mono text-ink">
                      {formatEuro(row[`${campo}InvestitoCum`])}
                      <span className="block text-2xs text-ink-soft">{conSegno(row[`${campo}InvestitoAnno`])}</span>
                    </td>
                  ))}
                  <td className="py-3 px-3 text-right font-bold font-mono text-ink">{formatEuro(valuationSum)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
    </div>
  );
}
