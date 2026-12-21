import EuroAmount from '../EuroAmount';
import { formatEuro, formatPercent } from '../../utils/format';
import { isMeseAnnoFuturo } from '../../utils/date';
import { parseMeseStringToMonthYear } from '../../hooks/useInvestimentiData';

/**
 * Resoconto della scheda Conti (Investimenti): Scalable e Trade Republic a
 * confronto, dalle righe mensili dei due fogli broker. Saldo, investito e
 * plusvalenza sono quelli dell'ultimo mese con un saldo; le righe "nell'anno"
 * seguono l'anno scelto nella pagina. Gli interessi sulla liquidità sono in
 * Patrimonio.
 */

const somma = (righe: any[], campo: string) => righe.reduce((s, r) => s + Number(r[campo] || 0), 0);
const dividendi = (righe: any[]) => somma(righe, 'dividendiIbonds') + somma(righe, 'dividendiAmundi') + somma(righe, 'dividendi');

function riassunto(mensile: any[], anno: number) {
  const righe = mensile
    .map(r => ({ r, p: parseMeseStringToMonthYear(r.mese) }))
    .filter(({ r, p }) => p && !isMeseAnnoFuturo(r.mese, p.year))
    .sort((a, b) => a.p!.year - b.p!.year || a.p!.month - b.p!.month);
  const tutte = righe.map(x => x.r);
  const dellAnno = righe.filter(x => x.p!.year === anno).map(x => x.r);
  const ultima = [...tutte].reverse().find(r => Number(r.saldoConto || 0) !== 0) ?? {};
  return {
    saldo: Number(ultima.saldoConto || 0),
    investito: Number(ultima.totaleInvestito || 0),
    plusvalenza: Number(ultima.rendimentoCumulativoEuro || 0),
    rendimentoPerc: Number(ultima.rendimentoCumulativoPerc || 0),
    investitoAnno: somma(dellAnno, 'importoMensileInvestitoe'),
    rendimentoAnno: somma(dellAnno, 'rendimentoMensileEuro'),
    dividendiAnno: dividendi(dellAnno),
    dividendiTotali: dividendi(tutte),
    commissioni: somma(tutte, 'commissioniMensili'),
    saveback: somma(tutte, 'savebacks'),
  };
}

interface Props {
  scalableMensile: any[];
  tradeMensile: any[];
  anno: string;
}

export default function InvestimentiResoconto({ scalableMensile, tradeMensile, anno }: Props) {
  const s = riassunto(scalableMensile, Number(anno));
  const t = riassunto(tradeMensile, Number(anno));
  const tot = (k: keyof typeof s) => s[k] + t[k];
  const peso = (saldo: number) => (tot('saldo') > 0 ? formatPercent((saldo / tot('saldo')) * 100) : '—');

  const card = 'bg-white dark:bg-[#0c1425]/45 p-5 rounded-3xl border border-hairline dark:border-slate-800/80 shadow-sm';
  const cifre = [
    { titolo: 'Valore dei due conti', valore: tot('saldo') },
    { titolo: 'Capitale investito', valore: tot('investito') },
    { titolo: 'Plusvalenza', valore: tot('plusvalenza') },
    { titolo: 'Dividendi da sempre', valore: tot('dividendiTotali') },
  ];
  const voci: [string, keyof typeof s][] = [
    ['Saldo conto', 'saldo'],
    ['Totale investito', 'investito'],
    ['Plusvalenza', 'plusvalenza'],
    [`Investito nel ${anno}`, 'investitoAnno'],
    [`Rendimento nel ${anno}`, 'rendimentoAnno'],
    [`Dividendi nel ${anno}`, 'dividendiAnno'],
    ['Dividendi da sempre', 'dividendiTotali'],
    ['Commissioni da sempre', 'commissioni'],
    ['Saveback da sempre', 'saveback'],
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cifre.map(c => (
          <div key={c.titolo} className={card}>
            <span className="text-3xs text-ink-soft font-bold uppercase tracking-wider block">{c.titolo}</span>
            <span className="text-2xl font-black font-display text-ink block mt-2"><EuroAmount value={c.valore} /></span>
          </div>
        ))}
      </div>

      <section className={`${card} p-6`}>
        <h2 className="font-bold text-ink font-display text-base mb-4">Scalable e Trade Republic a confronto</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left whitespace-nowrap border-collapse">
            <thead>
              <tr className="border-b border-hairline dark:border-slate-800/60 text-2xs font-bold text-ink-soft uppercase tracking-wider">
                <th scope="col" className="py-3 px-3"><span className="sr-only">Voce</span></th>
                <th scope="col" className="py-3 px-3 text-right">Scalable</th>
                <th scope="col" className="py-3 px-3 text-right">Trade Republic</th>
                <th scope="col" className="py-3 px-3 text-right">Totale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50 text-xs font-mono">
              {voci.map(([etichetta, k]) => (
                <tr key={k}>
                  <th scope="row" className="py-3 px-3 font-sans font-semibold text-ink">{etichetta}</th>
                  <td className="py-3 px-3 text-right">{formatEuro(s[k])}</td>
                  <td className="py-3 px-3 text-right">{formatEuro(t[k])}</td>
                  <td className="py-3 px-3 text-right font-bold text-ink">{formatEuro(tot(k))}</td>
                </tr>
              ))}
              <tr>
                <th scope="row" className="py-3 px-3 font-sans font-semibold text-ink">Rendimento cumulativo %</th>
                <td className="py-3 px-3 text-right">{formatPercent(s.rendimentoPerc)}</td>
                <td className="py-3 px-3 text-right">{formatPercent(t.rendimentoPerc)}</td>
                <td className="py-3 px-3 text-right">—</td>
              </tr>
              <tr>
                <th scope="row" className="py-3 px-3 font-sans font-semibold text-ink">Peso sul valore totale</th>
                <td className="py-3 px-3 text-right">{peso(s.saldo)}</td>
                <td className="py-3 px-3 text-right">{peso(t.saldo)}</td>
                <td className="py-3 px-3 text-right">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
