import { useState } from 'react';
import { Building2, CalendarCheck, PiggyBank, User } from 'lucide-react';
import { Area, Bar, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import KpiInvestimenti from './KpiInvestimenti';
import { Riquadro } from './InvestimentiResoconto';
import Segmentato from '../Segmentato';
import SelettorePeriodo from '../SelettorePeriodo';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Legenda, Suggerimento } from '../grafici/struttura';
import { euroAsse } from '../previsioni/comune';
import { etichettaMese, usePeriodoAnalisi } from '../../hooks/usePeriodoAnalisi';
import { formatEuro } from '../../utils/format';

/** Un versamento: `k` è la chiave del mese (anno*12 + mese, 0 = gennaio). */
export interface Versamento {
  k: number; mese: string;
  tfr: number; contrBase: number; contrVolont: number; contrAzienda: number;
  totMensile: number; totCumulativo: number;
}

const TOTALE = '#38bdf8';
const FONTI = [
  { id: 'tfr', nome: 'TFR', nota: 'La liquidazione, versata nel fondo', colore: '#38bdf8' },
  { id: 'tu', nome: 'Tu', nota: 'Quota base e volontaria, dalla busta paga', colore: '#f59e0b' },
  { id: 'azienda', nome: 'Azienda', nota: 'Il contributo in più del datore di lavoro', colore: '#8b5cf6' },
] as const;

const th = 'py-3 px-3 text-right';
const td = 'py-3 px-3 text-right font-mono';
const somma = (righe: Versamento[], campo: Exclude<keyof Versamento, 'mese'>) => righe.reduce((s, r) => s + r[campo], 0);
const perFonte = (righe: Versamento[]) => ({
  tfr: somma(righe, 'tfr'), tu: somma(righe, 'contrBase') + somma(righe, 'contrVolont'), azienda: somma(righe, 'contrAzienda'),
});

/**
 * Fondo pensione da computer. Il foglio ha solo i versamenti, non il rendimento del fondo: per
 * questo qui si parla di "versato" e mai di valore. `righe` dalla più vecchia. Le cifre in alto e
 * "Da dove arriva" sono di sempre; il periodo vale per grafico e registro.
 */
export default function DettaglioFondoPensione({ righe }: { righe: Versamento[] }) {
  const [vista, setVista] = useState<'totale' | 'mese'>('totale');
  const p = usePeriodoAnalisi(righe.map(r => r.k));
  const ultimo = righe[righe.length - 1];
  const sempre = perFonte(righe);
  const totale = sempre.tfr + sempre.tu + sempre.azienda;
  const quota = (v: number) => (totale > 0 ? (v / totale) * 100 : 0);

  const periodo = righe.filter(r => r.k >= p.inizio && r.k <= p.fine);
  // Un punto per mese, anche se nel foglio un mese ha due versamenti.
  const punti = [...new Set(periodo.map(r => r.k))].map(k => {
    const delMese = periodo.filter(r => r.k === k);
    return { k, ...perFonte(delMese), totale: delMese[delMese.length - 1].totCumulativo };
  });

  return (
    <div className="space-y-6 text-left animate-fadeIn">
      <KpiInvestimenti voci={[
        { titolo: 'Versato nel fondo', icona: PiggyBank, valore: ultimo.totCumulativo,
          sotto: `Da ${righe[0].mese}`, sottoValore: righe.length === 1 ? '1 versamento' : `${righe.length} versamenti` },
        { titolo: `Ultimo versamento, ${ultimo.mese}`, icona: CalendarCheck, valore: ultimo.totMensile,
          sotto: 'In media', sottoValore: formatEuro(somma(righe, 'totMensile') / righe.length) },
        { titolo: 'Messo da te', icona: User, valore: sempre.tu,
          sotto: 'Di cui volontario', sottoValore: formatEuro(somma(righe, 'contrVolont')) },
        { titolo: "Messo dall'azienda", icona: Building2, valore: sempre.azienda,
          sotto: `Ultimo, ${ultimo.mese}`, sottoValore: formatEuro(ultimo.contrAzienda) },
      ]} />

      <div className="flex flex-wrap items-center gap-2">
        <SelettorePeriodo p={p} accent="sky" />
        <span className="text-xs text-ink-soft font-medium ml-1">{p.etichettaPeriodo}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Riquadro titolo="Versamenti nel tempo"
          nota={vista === 'totale' ? 'Il totale versato a fine mese, senza il rendimento del fondo' : 'Quanto è entrato ogni mese e da chi'}
          comando={<Segmentato etichetta="Cosa mostrare" accento="sky" attiva={vista} onChange={setVista}
            voci={[['totale', 'Totale'], ['mese', 'Mese per mese']] as const} />}>
          <Legenda className="mb-2" voci={vista === 'totale' ? [{ nome: 'Versato in tutto', colore: TOTALE }] : FONTI.map(f => ({ nome: f.nome, colore: f.colore }))} />
          {punti.length === 0 ? <p className="py-16 text-center text-sm text-ink-soft">In questo periodo non ci sono versamenti.</p> : (
            <Grafico className="h-64" data={punti}>
              <CartesianGrid {...GRIGLIA} />
              <XAxis dataKey="k" tickFormatter={etichettaMese} {...ASSE_X} minTickGap={16} />
              <YAxis tickFormatter={euroAsse} {...ASSE_Y} width={56} />
              <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)', stroke: '#94a3b8', strokeOpacity: 0.4 }} content={({ active, payload }: any) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return <Suggerimento titolo={etichettaMese(d.k)} righe={vista === 'totale'
                  ? [{ nome: 'Versato in tutto', valore: formatEuro(d.totale), colore: TOTALE }]
                  : FONTI.map(f => ({ nome: f.nome, valore: formatEuro(d[f.id]), colore: f.colore }))} />;
              }} />
              {vista === 'totale'
                ? <Area type="monotone" dataKey="totale" stroke={TOTALE} strokeWidth={2.5} fill={TOTALE} fillOpacity={0.12} dot={false} />
                : FONTI.map((f, i) => <Bar key={f.id} dataKey={f.id} stackId="mese" fill={f.colore} maxBarSize={32} radius={i === FONTI.length - 1 ? [8, 8, 0, 0] : 0} />)}
            </Grafico>
          )}
        </Riquadro>

        <Riquadro titolo="Da dove arriva" nota="Tutti i versamenti, dal primo a oggi" className="flex flex-col">
          <div aria-hidden className="flex h-3 rounded-full overflow-hidden gap-0.5 mt-2">
            {FONTI.map(f => <span key={f.id} style={{ width: `${quota(sempre[f.id])}%`, backgroundColor: f.colore }} />)}
          </div>
          <ul className="mt-3 flex-1 flex flex-col justify-around divide-y divide-hairline dark:divide-white/10">
            {FONTI.map(f => (
              <li key={f.id} className="flex flex-1 items-center gap-3 py-3">
                <span aria-hidden className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: f.colore }} />
                <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{f.nome}<span className="block text-xs font-normal text-ink-soft">{f.nota}</span></span>
                <span className="shrink-0 text-right text-sm font-mono font-semibold text-ink">{formatEuro(sempre[f.id])}
                  <span className="block text-xs font-normal text-ink-soft">{Math.round(quota(sempre[f.id]))}%</span></span>
              </li>
            ))}
          </ul>
        </Riquadro>
      </div>

      <Riquadro titolo="Registro dei versamenti" nota="Dal più recente">
        <div className="overflow-x-auto">
          <table className="w-full text-xs whitespace-nowrap border-collapse">
            <thead>
              <tr className="border-b border-hairline dark:border-white/10 text-2xs font-bold text-ink-soft">
                <th scope="col" className="py-3 px-3 text-left">Mese</th>
                <th scope="col" className={th}>TFR</th>
                <th scope="col" className={th}>Tu, quota base</th>
                <th scope="col" className={th}>Tu, volontario</th>
                <th scope="col" className={th}>Azienda</th>
                <th scope="col" className={th}>Totale del mese</th>
                <th scope="col" className={th}>Versato in tutto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline dark:divide-white/10">
              {[...periodo].reverse().map((r, i) => (
                <tr key={`${r.k}-${i}`} className="hover:bg-canvas/60 dark:hover:bg-white/5">
                  <th scope="row" className="py-3 px-3 text-left font-semibold text-ink capitalize">{r.mese}</th>
                  <td className={td}>{formatEuro(r.tfr)}</td>
                  <td className={td}>{formatEuro(r.contrBase)}</td>
                  <td className={td}>{formatEuro(r.contrVolont)}</td>
                  <td className={td}>{formatEuro(r.contrAzienda)}</td>
                  <td className={`${td} font-bold text-ink`}>{formatEuro(r.totMensile)}</td>
                  <td className={td}>{formatEuro(r.totCumulativo)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-hairline dark:border-white/20 font-bold text-ink">
                <th scope="row" className="py-3 px-3 text-left">Nel periodo</th>
                <td className={td}>{formatEuro(somma(periodo, 'tfr'))}</td>
                <td className={td}>{formatEuro(somma(periodo, 'contrBase'))}</td>
                <td className={td}>{formatEuro(somma(periodo, 'contrVolont'))}</td>
                <td className={td}>{formatEuro(somma(periodo, 'contrAzienda'))}</td>
                <td className={td}>{formatEuro(somma(periodo, 'totMensile'))}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </Riquadro>
    </div>
  );
}
