import { useMemo, type ReactNode } from 'react';
import { Area, Bar, CartesianGrid, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import EuroAmount from '../EuroAmount';
import SelettorePeriodo from '../SelettorePeriodo';
import { formatEuro, formatPercent } from '../../utils/format';
import { isMeseAnnoFuturo } from '../../utils/date';
import { COLORI_ASSET, computeRealAssetAllocation } from '../../utils/cruscottoInvestimenti';
import { useFinanceData } from '../../context/FinanceDataContext';
import { parseMeseStringToMonthYear } from '../../hooks/useInvestimentiData';
import { chiaveMese, etichettaMese, usePeriodoAnalisi } from '../../hooks/usePeriodoAnalisi';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Legenda, Suggerimento, pallino } from '../grafici/struttura';
import { euroAsse } from '../previsioni/comune';

/**
 * Resoconto della scheda Conti (Investimenti): Scalable e Trade Republic a
 * confronto, quasi tutto in grafici, dalle righe mensili dei due fogli broker.
 * La composizione per tipo mostra quanto ciascun conto è azionario o
 * obbligazionario. Gli interessi sulla liquidità sono in Patrimonio.
 */

// Il colore di ogni conto è quello dell'asset class che pesa di più nel suo portafoglio;
// `colore` qui vale solo finché mancano le righe per strumento.
const BROKER = [
  { id: 's', nome: 'Scalable', colore: COLORI_ASSET.Azioni },
  { id: 't', nome: 'Trade Republic', colore: COLORI_ASSET.Obbligazioni },
] as const;
type Id = typeof BROKER[number]['id'];
type Broker = { id: Id; nome: string; colore: string };

export const TIPI = [
  { tipo: 'Azioni', colore: COLORI_ASSET.Azioni },
  { tipo: 'Obbligazioni', colore: COLORI_ASSET.Obbligazioni },
  { tipo: 'Monetari', colore: COLORI_ASSET.Monetari },
];

export const somma = (righe: any[], campo: string) => righe.reduce((s, r) => s + Number(r[campo] || 0), 0);
export const dividendi = (righe: any[]) => somma(righe, 'dividendiIbonds') + somma(righe, 'dividendiAmundi') + somma(righe, 'dividendi');

/** Righe mensili non future, ciascuna con la sua chiave mese. */
export const conChiave = (mensile: any[]) => mensile.flatMap(r => {
  const p = parseMeseStringToMonthYear(r.mese);
  return p && !isMeseAnnoFuturo(r.mese, p.year) ? [{ r, k: chiaveMese(p.year, p.month - 1) }] : [];
}).sort((a, b) => a.k - b.k);

const card = 'bg-white dark:bg-[#0c1425]/45 p-5 rounded-3xl border border-hairline dark:border-slate-800/80 shadow-sm';

function Riquadro({ titolo, nota, className = '', children }: { titolo: string; nota: string; className?: string; children: ReactNode }) {
  return (
    <section className={`${card} ${className}`}>
      <h2 className="font-bold text-ink font-display text-base">{titolo}</h2>
      <p className="text-xs text-ink-soft mt-1 mb-3">{nota}</p>
      {children}
    </section>
  );
}

/** Ciambella Scalable / Trade Republic, con cifre e quote sotto. */
function Torta({ fette }: { fette: { nome: string; colore: string; valore: number }[] }) {
  const totale = fette.reduce((s, f) => s + f.valore, 0);
  // Una torta non sa disegnare una perdita: restano le cifre.
  const disegnabile = totale > 0 && fette.every(f => f.valore >= 0);
  return (
    <>
      {disegnabile ? (
        <div className="h-36 relative">
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-3xs text-ink-soft font-bold uppercase">Totale</span>
            <span className="text-xs font-black font-mono text-ink">{formatEuro(totale)}</span>
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={fette} dataKey="valore" nameKey="nome" innerRadius="68%" outerRadius="95%" stroke="none">
                {fette.map(f => <Cell key={f.nome} fill={f.colore} />)}
              </Pie>
              <Tooltip content={({ active, payload }: any) => active && payload?.length
                ? <Suggerimento titolo={payload[0].name} righe={[{ nome: `${Math.round((payload[0].value / totale) * 100)}%`, valore: formatEuro(payload[0].value), colore: payload[0].payload.colore }]} />
                : null} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="h-36 flex items-center justify-center text-center text-xs text-ink-soft">Niente torta: un conto è in perdita o mancano i dati.</p>
      )}
      <ul className="mt-3 space-y-1.5">
        {fette.map(f => (
          <li key={f.nome} className="flex flex-wrap items-center justify-between gap-x-2 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-ink">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: f.colore }} />
              {f.nome}{disegnabile && ` ${Math.round((f.valore / totale) * 100)}%`}
            </span>
            <span className="font-mono text-ink-soft">{formatEuro(f.valore)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

// Sotto zero il rosso tiene la tinta del conto, così i due restano distinguibili.
const ROSSI: Record<string, string> = {
  [COLORI_ASSET.Azioni]: '#a3249a',       // rosso tendente al blu
  [COLORI_ASSET.Obbligazioni]: '#e5340f', // rosso tendente all'arancio
  [COLORI_ASSET.Monetari]: '#9f4a1c',     // rosso tendente al verde
};

/**
 * Linea con sfumatura fino allo zero: del colore del conto sopra, rossa sotto.
 * Funzione e non componente: Recharts cerca <Area> tra i figli diretti del grafico.
 */
function lineaSfumata(dati: any[], chiave: string, colore: string) {
  const rosso = ROSSI[colore];
  const valori: number[] = dati.map(d => d[chiave]).filter(v => v != null);
  const min = Math.min(...valori), max = Math.max(...valori);
  // Punto dello zero nel gradiente (0 = cima, 1 = fondo) di un disegno alto da `basso` ad `alto`.
  const zero = (basso: number, alto: number) => (alto <= 0 ? 0 : basso >= 0 ? 1 : alto / (alto - basso));
  const riempi = zero(Math.min(0, min), Math.max(0, max));
  // La linea cambia colore solo se attraversa lo zero: un gradiente su una linea piatta sparirebbe.
  const attraversa = min < 0 && max > 0;
  return [
    <defs key={`defs-${chiave}`}>
      <linearGradient id={`area-${chiave}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset={0} stopColor={colore} stopOpacity={0.3} />
        <stop offset={riempi} stopColor={colore} stopOpacity={0.02} />
        <stop offset={riempi} stopColor={rosso} stopOpacity={0.02} />
        <stop offset={1} stopColor={rosso} stopOpacity={0.3} />
      </linearGradient>
      {attraversa && (
        <linearGradient id={`linea-${chiave}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset={zero(min, max)} stopColor={colore} />
          <stop offset={zero(min, max)} stopColor={rosso} />
        </linearGradient>
      )}
    </defs>,
    <Area key={chiave} type="monotone" dataKey={chiave} strokeWidth={2} connectNulls fillOpacity={1} fill={`url(#area-${chiave})`}
      stroke={attraversa ? `url(#linea-${chiave})` : max <= 0 && min < 0 ? rosso : colore}
      activeDot={{ r: 5, fill: colore }}
      // Pallini solo con meno di 12 mesi: oltre affollano la linea.
      dot={dati.length < 12 ? ({ key, cx, cy, value }: any) => cy == null ? <g key={key} />
        : <circle key={key} cx={cx} cy={cy} {...pallino((Array.isArray(value) ? value[1] : value) < 0 ? rosso : colore)} /> : false} />,
  ];
}

/** Un grafico con le due serie dei broker per lo stesso dato. */
function Confronto({ broker, dati, campo, tipo, formato, asse, etichetta }: {
  broker: Broker[]; dati: any[]; campo: string; tipo: 'linee' | 'barre';
  formato: (v: number) => string; asse: (v: number) => string; etichetta: (k: number) => string;
}) {
  return (
    <>
      <Legenda voci={broker.map(b => ({ nome: b.nome, colore: b.colore }))} className="mb-2" />
      <Grafico className="h-56" data={dati} barGap={2}>
        <CartesianGrid {...GRIGLIA} />
        <XAxis dataKey="k" tickFormatter={etichetta} {...ASSE_X} minTickGap={16} />
        <YAxis tickFormatter={asse} {...ASSE_Y} width={56} />
        <ReferenceLine y={0} stroke="#cbd5e1" />
        <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)', stroke: '#94a3b8', strokeOpacity: 0.4 }} content={({ active, payload }: any) => {
          if (!active || !payload?.length) return null;
          const d = payload[0].payload;
          return <Suggerimento titolo={etichetta(d.k)} righe={broker.filter(b => d[`${campo}_${b.id}`] != null)
            .map(b => ({ nome: b.nome, colore: b.colore, valore: formato(d[`${campo}_${b.id}`]) }))} />;
        }} />
        {broker.map(b => tipo === 'linee'
          ? lineaSfumata(dati, `${campo}_${b.id}`, b.colore)
          : <Bar key={b.id} dataKey={`${campo}_${b.id}`} fill={b.colore} radius={[8, 8, 0, 0]} maxBarSize={18} />)}
      </Grafico>
    </>
  );
}

interface Props {
  scalableMensile: any[];
  tradeMensile: any[];
}

export default function InvestimentiResoconto({ scalableMensile, tradeMensile }: Props) {
  const { data } = useFinanceData();
  const righe = useMemo(() => ({ s: conChiave(scalableMensile), t: conChiave(tradeMensile) }), [scalableMensile, tradeMensile]);

  const p = usePeriodoAnalisi(useMemo(
    () => [...righe.s, ...righe.t].filter(x => Number(x.r.saldoConto || 0) || Number(x.r.totaleInvestito || 0)).map(x => x.k),
    [righe]));
  const { inizio, fine } = p;

  // Un punto per mese del periodo. Senza saldo il conto non ha un valore: buco, non zero.
  const serie = useMemo(() => {
    const punti = new Map<number, any>();
    for (let k = inizio; k <= fine; k++) punti.set(k, { k });
    BROKER.forEach(({ id }) => righe[id].forEach(({ r, k }) => {
      const q = punti.get(k);
      if (!q) return;
      const saldo = Number(r.saldoConto || 0);
      q[`versato_${id}`] = Number(r.importoMensileInvestitoe || 0);
      if (!saldo) return;
      q[`saldo_${id}`] = saldo;
      q[`perc_${id}`] = Number(r.rendimentoCumulativoPerc || 0);
      q[`rend_${id}`] = Number(r.rendimentoMensileEuro || 0);
    }));
    return [...punti.values()];
  }, [righe, inizio, fine]);

  const perAnno = useMemo(() => {
    const anni = new Map<number, any>();
    BROKER.forEach(({ id }) => righe[id].forEach(({ r, k }) => {
      const anno = Math.floor(k / 12);
      const a = anni.get(anno) ?? { k: anno };
      a[`div_${id}`] = (a[`div_${id}`] || 0) + dividendi([r]);
      anni.set(anno, a);
    }));
    return [...anni.values()].sort((a, b) => a.k - b.k);
  }, [righe]);

  // Versato netto per tipo di strumento, un broker alla volta
  const composizione = BROKER.map(b => {
    const solo = { ...data, scalable: b.id === 's' ? scalableMensile : [], tradeRepublic: b.id === 't' ? tradeMensile : [] };
    const dettaglio = computeRealAssetAllocation(solo).detailData;
    const tipi = TIPI.map(t => ({ ...t, valore: dettaglio.filter(d => d.tipo === t.tipo).reduce((s, d) => s + d.importoInvestito, 0) }));
    return { ...b, tipi, totale: tipi.reduce((s, t) => s + t.valore, 0) };
  });
  const broker: Broker[] = composizione.map(b => ({
    id: b.id,
    nome: b.nome,
    colore: b.totale > 0 ? b.tipi.reduce((max, t) => (t.valore > max.valore ? t : max)).colore : b.colore,
  }));

  // Ultimo mese con un saldo, per le cifre in alto
  const ultimo = (id: Id) => [...righe[id]].reverse().find(x => Number(x.r.saldoConto || 0) !== 0)?.r ?? {};
  const tutte = [...righe.s, ...righe.t].map(x => x.r);
  const oggi = broker.map(b => ({ ...b, saldo: Number(ultimo(b.id).saldoConto || 0) }));
  const valore = oggi.reduce((s, b) => s + b.saldo, 0);
  const totale = (campo: string) => Number(ultimo('s')[campo] || 0) + Number(ultimo('t')[campo] || 0);

  const fette = (campo: string) => broker.map(b => ({ nome: b.nome, colore: b.colore, valore: Number(ultimo(b.id)[campo] || 0) }));
  const conTipi = composizione.some(b => b.totale > 0);
  const lato = conTipi ? '' : 'lg:col-span-2';

  const cifre = [
    { titolo: 'Valore dei due conti', valore, nota: oggi.map(b => `${b.nome} ${valore > 0 ? Math.round((b.saldo / valore) * 100) : 0}%`).join(' · ') },
    { titolo: 'Capitale investito', valore: totale('totaleInvestito'), nota: 'Versato netto' },
    { titolo: 'Plusvalenza', valore: totale('rendimentoCumulativoEuro'), nota: `Commissioni da sempre ${formatEuro(somma(tutte, 'commissioniMensili'))}` },
    { titolo: 'Dividendi da sempre', valore: dividendi(tutte), nota: `Saveback da sempre ${formatEuro(somma(tutte, 'savebacks'))}` },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cifre.map(c => (
          <div key={c.titolo} className={card}>
            <span className="text-3xs text-ink-soft font-bold uppercase tracking-wider block">{c.titolo}</span>
            <span className="text-2xl font-black font-display text-ink block mt-2"><EuroAmount value={c.valore} /></span>
            <p className="text-3xs text-ink-soft mt-1.5">{c.nota}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {conTipi && (
      <Riquadro titolo="Composizione per tipo" nota="Versato netto per tipo di strumento, da sempre" className="sm:col-span-2">
        <Legenda voci={TIPI.map(t => ({ nome: t.tipo, colore: t.colore }))} className="mb-3" />
        <div className="space-y-3">
          {composizione.map(b => (
            <div key={b.id}>
              <div className="flex justify-between text-xs font-semibold text-ink mb-1">
                <span>{b.nome}</span><span className="font-mono">{formatEuro(b.totale)}</span>
              </div>
              <div className="flex gap-0.5 h-6 rounded-lg overflow-hidden bg-canvas">
                {b.tipi.filter(t => t.valore > 0).map(t => {
                  const quota = Math.round((t.valore / b.totale) * 100);
                  return (
                    <div key={t.tipo} title={`${t.tipo}: ${formatEuro(t.valore)} (${quota}%)`}
                      className="flex items-center justify-center text-3xs font-bold text-white"
                      style={{ width: `${(t.valore / b.totale) * 100}%`, backgroundColor: t.colore }}>
                      {quota >= 8 && `${quota}%`}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Riquadro>
      )}
        <Riquadro titolo="Capitale" nota="Investito in ciascun conto" className={lato}>
          <Torta fette={fette('totaleInvestito')} />
        </Riquadro>
        <Riquadro titolo="Rendimenti" nota="Plusvalenza di ciascun conto" className={lato}>
          <Torta fette={fette('rendimentoCumulativoEuro')} />
        </Riquadro>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SelettorePeriodo p={p} accent="sky" />
        <span className="text-xs text-ink-soft font-medium ml-1">{p.etichettaPeriodo}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Riquadro titolo="Valore dei conti" nota="Saldo a fine mese">
          <Confronto broker={broker} dati={serie} campo="saldo" tipo="linee" formato={formatEuro} asse={euroAsse} etichetta={etichettaMese} />
        </Riquadro>
        <Riquadro titolo="Rendimento cumulativo" nota="In percentuale, a parità di capitale">
          <Confronto broker={broker} dati={serie} campo="perc" tipo="linee" formato={v => formatPercent(v, { signed: true })} asse={v => `${v}%`} etichetta={etichettaMese} />
        </Riquadro>
        <Riquadro titolo="Versato mese per mese" nota="Sotto zero: vendite">
          <Confronto broker={broker} dati={serie} campo="versato" tipo="barre" formato={formatEuro} asse={euroAsse} etichetta={etichettaMese} />
        </Riquadro>
        <Riquadro titolo="Rendimento mese per mese" nota="Guadagno o perdita del mese in euro">
          <Confronto broker={broker} dati={serie} campo="rend" tipo="linee" formato={formatEuro} asse={euroAsse} etichetta={etichettaMese} />
        </Riquadro>
      </div>

      <Riquadro titolo="Dividendi e cedole per anno" nota="Su tutti i dati">
        <Confronto broker={broker} dati={perAnno} campo="div" tipo="barre" formato={formatEuro} asse={euroAsse} etichetta={String} />
      </Riquadro>
    </div>
  );
}
