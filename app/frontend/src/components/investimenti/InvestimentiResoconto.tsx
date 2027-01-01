import { useMemo, useState, type ReactNode } from 'react';
import { Area, Bar, CartesianGrid, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import EuroAmount from '../EuroAmount';
import Segmentato from '../Segmentato';
import { coloreSegno, euroSegno, percSegno } from '../telefono/investimenti';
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
 * confronto, dalle righe mensili dei due fogli broker. Una card per conto (con la
 * composizione per tipo), due grafici con il selettore, dividendi, saveback e
 * commissioni. I totali dei due insieme stanno nel Cruscotto. Gli interessi sulla liquidità sono in Patrimonio.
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

export function Riquadro({ titolo, nota, comando, className = '', children }: { titolo: string; nota: string; comando?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`${card} ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h2 className="font-bold text-ink font-display text-base">{titolo}</h2>
          <p className="text-xs text-ink-soft mt-1">{nota}</p>
        </div>
        {comando}
      </div>
      {children}
    </section>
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
  const [andamento, setAndamento] = useState<'saldo' | 'perc'>('saldo');
  const [mensile, setMensile] = useState<'rend' | 'versato'>('rend');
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

  // Una card per conto: le cifre dell'ultimo mese con un saldo e i totali di sempre.
  const conti = broker.map(b => {
    const r = [...righe[b.id]].reverse().find(x => Number(x.r.saldoConto || 0) !== 0)?.r ?? {};
    const tutte = righe[b.id].map(x => x.r);
    return {
      ...b,
      ...composizione.find(c => c.id === b.id)!, colore: b.colore,
      mese: r.mese as string | undefined,
      saldo: Number(r.saldoConto || 0),
      versato: Number(r.totaleInvestito || 0),
      guadagno: Number(r.rendimentoCumulativoEuro || 0),
      perc: Number(r.rendimentoCumulativoPerc || 0),
      dividendi: dividendi(tutte),
      saveback: somma(tutte, 'savebacks'),
      commissioni: somma(tutte, 'commissioniMensili'),
    };
  });
  const valore = conti.reduce((s, c) => s + c.saldo, 0);

  const grafico = { broker, dati: serie, etichetta: etichettaMese };
  const percentuale = (v: number) => formatPercent(v, { signed: true });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {conti.map(c => (
          <section key={c.id} className={card}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-bold text-ink font-display text-base">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.colore }} />{c.nome}
              </h2>
              {valore > 0 && <span className="text-xs text-ink-soft">{Math.round((c.saldo / valore) * 100)}% del totale</span>}
            </div>
            <p className="text-3xl font-black font-display text-ink mt-3"><EuroAmount value={c.saldo} /></p>
            <p className="text-xs text-ink-soft mt-1">{c.mese ? `Valore a ${c.mese}` : 'Nessun saldo registrato'}</p>
            <dl className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-hairline dark:border-white/10">
              <div>
                <dt className="text-xs text-ink-soft">Guadagno</dt>
                <dd className={`mt-1 text-base font-bold font-display ${coloreSegno(c.guadagno)}`}>{euroSegno(c.guadagno)} <span className="text-xs font-mono">{percSegno(c.perc)}</span></dd>
              </div>
              <div>
                <dt className="text-xs text-ink-soft">Versato</dt>
                <dd className="mt-1 text-base font-bold font-display text-ink">{formatEuro(c.versato)}</dd>
              </div>
            </dl>
            {c.totale > 0 && (
              <div className="mt-4">
                <div aria-hidden className="flex gap-0.5 h-2.5 rounded-full overflow-hidden">
                  {c.tipi.filter(t => t.valore > 0).map(t => <span key={t.tipo} style={{ width: `${(t.valore / c.totale) * 100}%`, backgroundColor: t.colore }} />)}
                </div>
                <Legenda className="mt-2 justify-start!" voci={c.tipi.filter(t => t.valore > 0).map(t => ({ nome: `${t.tipo} ${Math.round((t.valore / c.totale) * 100)}%`, colore: t.colore }))} />
              </div>
            )}
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SelettorePeriodo p={p} accent="sky" />
        <span className="text-xs text-ink-soft font-medium ml-1">{p.etichettaPeriodo}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Riquadro titolo="Nel tempo" nota={andamento === 'saldo' ? 'Saldo a fine mese' : 'Guadagno in percentuale sul versato'}
          comando={<Segmentato accento="sky" etichetta="Cosa vedere nel tempo" attiva={andamento} onChange={setAndamento} voci={[['saldo', 'Valore'], ['perc', 'Guadagno %']]} />}>
          {andamento === 'saldo'
            ? <Confronto {...grafico} campo="saldo" tipo="linee" formato={formatEuro} asse={euroAsse} />
            : <Confronto {...grafico} campo="perc" tipo="linee" formato={percentuale} asse={v => `${v}%`} />}
        </Riquadro>
        <Riquadro titolo="Mese per mese" nota={mensile === 'rend' ? 'Guadagno o perdita del mese' : 'Versato nel mese; sotto zero, vendite'}
          comando={<Segmentato accento="sky" etichetta="Cosa vedere mese per mese" attiva={mensile} onChange={setMensile} voci={[['rend', 'Guadagno'], ['versato', 'Versato']]} />}>
          <Confronto {...grafico} campo={mensile} tipo="barre" formato={formatEuro} asse={euroAsse} />
        </Riquadro>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Riquadro titolo="Dividendi e cedole per anno" nota="Su tutti i dati" className="lg:col-span-2">
          <Confronto broker={broker} dati={perAnno} campo="div" tipo="barre" formato={formatEuro} asse={euroAsse} etichetta={String} />
        </Riquadro>
        <Riquadro titolo="Extra e costi" nota="Da sempre, per conto">
          <div className="space-y-4">
            {([['Dividendi e cedole', 'dividendi'], ['Saveback', 'saveback'], ['Commissioni', 'commissioni']] as const)
              .filter(([, campo]) => conti.some(c => c[campo])).map(([nome, campo]) => (
              <div key={campo} className="border-t border-hairline dark:border-white/10 pt-3">
                <p className="flex justify-between gap-3 text-sm font-bold text-ink">{nome}<span className="font-mono">{formatEuro(conti.reduce((s, c) => s + c[campo], 0))}</span></p>
                {conti.map(c => (
                  <p key={c.id} className="flex justify-between gap-3 mt-1.5 text-xs text-ink-soft">
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.colore }} />{c.nome}</span>
                    <span className="font-mono">{formatEuro(c[campo])}</span>
                  </p>
                ))}
              </div>
            ))}
          </div>
        </Riquadro>
      </div>
    </div>
  );
}
