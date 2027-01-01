import { Coins, History, TrendingUp, Wallet } from 'lucide-react';
import { Area, CartesianGrid, Line, Tooltip, XAxis, YAxis } from 'recharts';
import KpiInvestimenti from './KpiInvestimenti';
import SelettorePeriodo from '../SelettorePeriodo';
import StatoVuoto from '../StatoVuoto';
import { Riquadro, TIPI, conChiave, dividendi, somma } from './InvestimentiResoconto';
import { coloreSegno, euroSegno, percSegno } from '../telefono/investimenti';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Legenda, Suggerimento } from '../grafici/struttura';
import { euroAsse } from '../previsioni/comune';
import { useFinanceData } from '../../context/FinanceDataContext';
import { etichettaMese, usePeriodoAnalisi } from '../../hooks/usePeriodoAnalisi';
import { computeRealAssetAllocation } from '../../utils/cruscottoInvestimenti';
import { formatEuro } from '../../utils/format';

const VALORE = '#38bdf8', VERSATO = '#94a3b8';
const num = (v: unknown) => Number(v) || 0;
const th = 'py-3 px-3 text-right';
const td = 'py-3 px-3 text-right font-mono';

/** Guadagno o perdita, con la percentuale sotto. */
const Esito = ({ euro, perc }: { euro: number; perc?: number }) => (
  <span className={`font-semibold ${coloreSegno(euro)}`}>
    {euroSegno(euro)}{perc !== undefined && <span className="block text-2xs font-medium">{percSegno(perc)}</span>}
  </span>
);

/**
 * Scheda di un solo conto (Scalable o Trade Republic): a che punto è, cosa c'è dentro, com'è
 * andato nel tempo e il registro dei mesi. Le cifre in alto sono dell'ultimo mese con un saldo:
 * quello in corso non è compilato fino alla verifica. Il periodo vale per grafico e registro.
 */
export default function DettaglioConto({ conto, mensile }: { conto: 'scalable' | 'trade'; mensile: any[] }) {
  const { data } = useFinanceData();
  const righe = conChiave(mensile);
  const conSaldo = righe.filter(x => num(x.r.saldoConto));
  const p = usePeriodoAnalisi(righe.filter(x => num(x.r.saldoConto) || num(x.r.totaleInvestito)).map(x => x.k));
  if (!conSaldo.length) return <StatoVuoto>In questo conto non c'è ancora nessun mese con un saldo.</StatoVuoto>;

  const { r: ultimo, k: fine } = conSaldo[conSaldo.length - 1];
  const tra = (dopo: number, fino: number) => righe.filter(x => x.k > dopo && x.k <= fino).map(x => x.r);
  const ora = tra(fine - 12, fine), prima = tra(fine - 24, fine - 12);
  // Con meno di 24 mesi di storia il confronto sarebbe falsato.
  const confrontabile = righe[0].k <= fine - 23;

  const strumenti = computeRealAssetAllocation({
    ...data, scalable: conto === 'scalable' ? mensile : [], tradeRepublic: conto === 'trade' ? mensile : [],
  }).detailData.sort((a, b) => b.importoInvestito - a.importoInvestito);
  const totaleStrumenti = strumenti.reduce((s, x) => s + x.importoInvestito, 0);
  const coloreTipo = (tipo: string) => TIPI.find(t => t.tipo === tipo)?.colore;

  const periodo = righe.filter(x => x.k >= p.inizio && x.k <= p.fine);
  const punti = periodo.filter(x => num(x.r.saldoConto)).map(({ r, k }) => ({ k, valore: num(r.saldoConto), versato: num(r.totaleInvestito) }));
  const registro = [...periodo].reverse();
  const mesi = periodo.map(x => x.r);
  const completo = conto === 'scalable';

  return (
    <div className="space-y-6">
      <KpiInvestimenti voci={[
        { titolo: `Valore a ${ultimo.mese}`, icona: Wallet, valore: num(ultimo.saldoConto),
          sotto: 'Versato in tutto', sottoValore: formatEuro(num(ultimo.totaleInvestito)) },
        { titolo: 'Guadagno totale', icona: TrendingUp, valore: num(ultimo.rendimentoCumulativoEuro), conSegno: true, percentuale: num(ultimo.rendimentoCumulativoPerc),
          sotto: `Ultimo mese, ${ultimo.mese}`, sottoValore: euroSegno(num(ultimo.rendimentoMensileEuro)) },
        { titolo: 'Guadagno ultimi 12 mesi', icona: History, valore: somma(ora, 'rendimentoMensileEuro'), conSegno: true,
          sotto: '12 mesi prima', sottoValore: confrontabile ? euroSegno(somma(prima, 'rendimentoMensileEuro')) : '—' },
        { titolo: 'Versato ultimi 12 mesi', icona: Coins, valore: somma(ora, 'importoMensileInvestitoe'),
          sotto: '12 mesi prima', sottoValore: confrontabile ? formatEuro(somma(prima, 'importoMensileInvestitoe')) : '—' },
      ]} />

      <div className="flex flex-wrap items-center gap-2">
        <SelettorePeriodo p={p} accent="sky" />
        <span className="text-xs text-ink-soft font-medium ml-1">{p.etichettaPeriodo}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Riquadro titolo="Valore e versato" nota="A fine mese: la distanza tra le due linee è il guadagno">
          <Legenda className="mb-2" voci={[{ nome: 'Valore', colore: VALORE }, { nome: 'Versato', colore: VERSATO, forma: 'tratteggio' }]} />
          <Grafico className="h-64" data={punti}>
            <CartesianGrid {...GRIGLIA} />
            <XAxis dataKey="k" tickFormatter={etichettaMese} {...ASSE_X} minTickGap={16} />
            <YAxis tickFormatter={euroAsse} {...ASSE_Y} width={56} domain={['auto', 'auto']} />
            <Tooltip content={({ active, payload }: any) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload;
              return <Suggerimento titolo={etichettaMese(d.k)} righe={[
                { nome: 'Valore', valore: formatEuro(d.valore), colore: VALORE },
                { nome: 'Versato', valore: formatEuro(d.versato), colore: VERSATO },
              ]} />;
            }} />
            <Area type="monotone" dataKey="valore" stroke={VALORE} strokeWidth={2.5} fill={VALORE} fillOpacity={0.12} dot={false} />
            <Line type="monotone" dataKey="versato" stroke={VERSATO} strokeWidth={2} strokeDasharray="5 5" dot={false} />
          </Grafico>
        </Riquadro>

        {/* L'altezza la decide il grafico accanto: con tanti strumenti l'elenco scorre */}
        <div className="lg:relative">
          <Riquadro titolo="Strumenti" nota="Quanto hai messo in ognuno, da sempre" className="flex flex-col lg:absolute lg:inset-0">
            <ul className="divide-y divide-hairline dark:divide-white/10 lg:overflow-y-auto lg:min-h-0 pr-1">
              {strumenti.map(s => (
                <li key={`${s.nome}-${s.tipo}`} className="flex items-center gap-3 py-2.5">
                  <span aria-hidden className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: coloreTipo(s.tipo) }} />
                  <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{s.nome}<span className="block text-xs font-normal text-ink-soft">{s.tipo}</span></span>
                  <span className="shrink-0 text-right text-sm font-mono font-semibold text-ink">{formatEuro(s.importoInvestito)}
                    <span className="block text-xs font-normal text-ink-soft">{Math.round((s.importoInvestito / totaleStrumenti) * 100)}%</span></span>
                </li>
              ))}
            </ul>
          </Riquadro>
        </div>
      </div>

      <Riquadro titolo="Registro dei mesi" nota="Dal più recente; il trattino è un mese non ancora verificato">
        <div className="overflow-x-auto">
          <table className="w-full text-xs whitespace-nowrap border-collapse">
            <thead>
              <tr className="border-b border-hairline dark:border-white/10 text-2xs font-bold text-ink-soft">
                <th scope="col" className="py-3 px-3 text-left">Mese</th>
                <th scope="col" className={th}>Guadagno del mese</th>
                <th scope="col" className={th}>Versato</th>
                <th scope="col" className={th}>Dividendi</th>
                <th scope="col" className={th}>Commissioni</th>
                <th scope="col" className={th}>Guadagno totale</th>
                <th scope="col" className={th}>Versato in tutto</th>
                <th scope="col" className={th}>Valore</th>
                {completo && <th scope="col" className={th}>Saldo completo</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline dark:divide-white/10">
              {registro.map(({ r, k }) => {
                const verificato = num(r.saldoConto) !== 0;
                return (
                  <tr key={k} className="hover:bg-canvas/60 dark:hover:bg-white/5">
                    <th scope="row" className="py-3 px-3 text-left font-semibold text-ink capitalize">{r.mese}</th>
                    <td className={td}>{verificato ? <Esito euro={num(r.rendimentoMensileEuro)} perc={num(r.rendimentoMensilePerc)} /> : '—'}</td>
                    <td className={td}>{formatEuro(num(r.importoMensileInvestitoe))}</td>
                    <td className={td}>{formatEuro(dividendi([r]))}</td>
                    <td className={td}>{formatEuro(num(r.commissioniMensili))}</td>
                    <td className={td}>{verificato ? <Esito euro={num(r.rendimentoCumulativoEuro)} perc={num(r.rendimentoCumulativoPerc)} /> : '—'}</td>
                    <td className={td}>{verificato ? formatEuro(num(r.totaleInvestito)) : '—'}</td>
                    <td className={`${td} font-bold text-ink`}>{verificato ? formatEuro(num(r.saldoConto)) : '—'}</td>
                    {completo && <td className={td}>{verificato ? formatEuro(num(r.saldoContoCompleto)) : '—'}</td>}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-hairline dark:border-white/20 font-bold text-ink">
                <th scope="row" className="py-3 px-3 text-left">Nel periodo</th>
                <td className={td}><Esito euro={somma(mesi, 'rendimentoMensileEuro')} /></td>
                <td className={td}>{formatEuro(somma(mesi, 'importoMensileInvestitoe'))}</td>
                <td className={td}>{formatEuro(dividendi(mesi))}</td>
                <td className={td}>{formatEuro(somma(mesi, 'commissioniMensili'))}</td>
                <td colSpan={completo ? 4 : 3} />
              </tr>
            </tfoot>
          </table>
        </div>
      </Riquadro>
    </div>
  );
}
