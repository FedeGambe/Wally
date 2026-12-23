import EuroAmount from '../EuroAmount';
import { formatEuro, formatPercent } from '../../utils/format';
import { etichettaMese } from '../../hooks/usePeriodoAnalisi';
import { conChiave, dividendi, somma } from './InvestimentiResoconto';

/**
 * Pagine dei broker: saldo, versato, rendimento e dividendi degli ultimi 12
 * mesi, ognuno a confronto con i 12 mesi prima. La finestra finisce all'ultimo
 * mese con un saldo (quello in corso può non essere ancora compilato) e non
 * segue l'anno scelto nella pagina.
 */
export default function Ultimi12Mesi({ mensile }: { mensile: any[] }) {
  const righe = conChiave(mensile);
  const conSaldo = righe.filter(x => Number(x.r.saldoConto || 0) !== 0);
  if (!conSaldo.length) return null;
  const fine = conSaldo[conSaldo.length - 1].k;

  const tra = (a: number, b: number) => righe.filter(x => x.k > a && x.k <= b).map(x => x.r);
  const saldoA = (k: number) => {
    const riga = conSaldo.find(x => x.k === k);
    return riga ? Number(riga.r.saldoConto) : null;
  };
  const crescita = (k: number) => {
    const dopo = saldoA(k), prima = saldoA(k - 12);
    return dopo === null || prima === null ? null : dopo - prima;
  };
  const ora = tra(fine - 12, fine);
  const prima = tra(fine - 24, fine - 12);
  // Con meno di 12 mesi di storia prima, il confronto sarebbe falsato.
  const confrontabile = righe[0].k <= fine - 23;
  const voce = (titolo: string, calcola: (r: any[]) => number) =>
    ({ titolo, valore: calcola(ora), precedente: confrontabile ? calcola(prima) : null });

  const cifre = [
    { titolo: 'Crescita del saldo', valore: crescita(fine), precedente: crescita(fine - 12) },
    voce('Versato', r => somma(r, 'importoMensileInvestitoe')),
    voce('Rendimento', r => somma(r, 'rendimentoMensileEuro')),
    voce('Dividendi', dividendi),
  ];

  return (
    <section aria-label="Ultimi 12 mesi">
      <h2 className="font-bold text-ink dark:text-slate-100 font-display text-base mb-3">
        Ultimi 12 mesi <span className="text-xs font-medium text-ink-soft capitalize">· {etichettaMese(fine - 11)} – {etichettaMese(fine)}</span>
      </h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cifre.map(c => {
          const delta = c.valore !== null && c.precedente !== null ? c.valore - c.precedente : null;
          return (
            <div key={c.titolo} className="bg-white dark:bg-[#0c1425]/45 p-5 rounded-3xl border border-hairline dark:border-slate-800/80 shadow-sm">
              <span className="text-3xs text-ink-soft font-bold uppercase tracking-wider block">{c.titolo}</span>
              <span className="text-2xl font-black font-display text-ink block mt-2">
                {c.valore === null ? '—' : <EuroAmount value={c.valore} />}
              </span>
              <p className="text-3xs text-ink-soft mt-1.5">
                {c.precedente === null ? 'Nessun confronto: storia troppo corta' : (
                  <>
                    12 mesi prima: {formatEuro(c.precedente)}
                    {delta !== null && (
                      <span className={`block font-bold ${delta >= 0 ? 'text-up' : 'text-down'}`}>
                        {delta >= 0 ? '+' : ''}{formatEuro(delta)}
                        {c.precedente > 0 && ` (${formatPercent((delta / c.precedente) * 100, { signed: true })})`}
                      </span>
                    )}
                  </>
                )}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
