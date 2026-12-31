import React, { useMemo, useState } from 'react';
import { Area, Bar, CartesianGrid, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import EuroAmount from '../EuroAmount';
import Segmentato from '../Segmentato';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Legenda, Suggerimento } from '../grafici/struttura';
import { TIPI, conChiave, dividendi, somma } from '../investimenti/InvestimentiResoconto';
import { useFinanceData } from '../../context/FinanceDataContext';
import { etichettaMese } from '../../hooks/usePeriodoAnalisi';
import { toMeseCompatto } from '../../utils/date';
import { COLORI_ASSET, computeRealAssetAllocation } from '../../utils/cruscottoInvestimenti';
import { formatAxisCompact, formatEuro, formatPercent } from '../../utils/format';
import { CARD_TELEFONO, Titolo } from './comuni';
import { BarraTipi, Esito, ImportoEsito, MenuPeriodo, Pallino, Registro, coloreSegno, euroSegno, percSegno, ultimi, type Periodo } from './investimenti';

const num = (v: unknown) => Number(v) || 0;
const versato = (r: any) => num(r.importoMensileInvestitoe || r.importoMensileInvestito);
type Id = 's' | 't';

// Cosa disegnare: nome nel menu, cifra di una riga mensile, forma. I mesi senza saldo non hanno un valore.
const VISTE = {
  valore: ['Valore', (r: any) => num(r.saldoConto) || null, 'linee'],
  perc: ['Guadagno in %', (r: any) => (num(r.saldoConto) ? num(r.rendimentoCumulativoPerc) : null), 'linee'],
  mese: ['Guadagno del mese', (r: any) => (num(r.saldoConto) ? num(r.rendimentoMensileEuro) : null), 'barre'],
  versato: ['Versato del mese', versato, 'barre'],
  dividendi: ['Dividendi per anno', (r: any) => dividendi([r]), 'barre'],
} as const;
type Vista = keyof typeof VISTE;

/** Conti da telefono: i due conti filtrano la pagina, un grafico solo con il menu. */
export default function ContiTelefono({ scalableMensile, tradeMensile }: { scalableMensile: any[]; tradeMensile: any[] }) {
  const { data } = useFinanceData();
  const [scelto, setScelto] = useState<Id | ''>('');
  const [vista, setVista] = useState<Vista>('valore');
  const [periodo, setPeriodo] = useState<Periodo>('12');

  const conti = useMemo(() => ([['s', 'Scalable', COLORI_ASSET.Azioni, scalableMensile], ['t', 'Trade Republic', '#f97316', tradeMensile]] as const).map(([id, nome, colore, mensile]) => {
    const righe = conChiave(mensile);
    // Il foglio ha il versato per strumento, non il valore: la divisione per tipo è sul versato.
    const strumenti = computeRealAssetAllocation({ ...data, scalable: id === 's' ? mensile : [], tradeRepublic: id === 't' ? mensile : [] }).detailData;
    return {
      id: id as Id, nome, colore, righe, strumenti,
      ultimo: [...righe].reverse().find(x => num(x.r.saldoConto) !== 0)?.r ?? {},
      tipi: TIPI.map(t => ({ ...t, valore: strumenti.filter(s => s.tipo === t.tipo).reduce((s, x) => s + x.importoInvestito, 0) })),
    };
  }), [data, scalableMensile, tradeMensile]);

  const visti = conti.filter(c => !scelto || c.id === scelto);
  const nome = scelto ? visti[0].nome : '';
  const righe = visti.flatMap(c => c.righe.map(x => x.r));
  const strumenti = visti.flatMap(c => c.strumenti.map(s => ({ ...s, conto: c.nome }))).sort((a, b) => b.importoInvestito - a.importoInvestito);
  const totaleStrumenti = strumenti.reduce((s, x) => s + x.importoInvestito, 0);

  const [, leggi, forma] = VISTE[vista];
  const perAnno = vista === 'dividendi';
  const punti = useMemo(() => {
    const m = new Map<number, any>();
    conti.forEach(c => c.righe.forEach(({ r, k }) => {
      const chiave = perAnno ? Math.floor(k / 12) : k;
      const v = VISTE[vista][1](r);
      const q = m.get(chiave) ?? { k: chiave };
      q[c.id] = perAnno ? num(q[c.id]) + num(v) : v;
      m.set(chiave, q);
    }));
    const tutti = [...m.values()].sort((a, b) => a.k - b.k);
    // Fuori i mesi in coda che nessun conto ha ancora compilato (la verifica si fa a fine mese).
    while (tutti.length && tutti[tutti.length - 1].s == null && tutti[tutti.length - 1].t == null) tutti.pop();
    return tutti;
  }, [conti, vista, perAnno]);
  const mostrati = perAnno ? punti : ultimi(punti, periodo);
  const massimo = mostrati.reduce((m, p) => Math.max(m, ...visti.map(c => Math.abs(num(p[c.id])))), 0);
  const etichetta = (k: number) => (perAnno ? String(k) : etichettaMese(k).replace("'", ''));
  const cifra = (v: number) => (vista === 'perc' ? percSegno(v) : vista === 'mese' ? euroSegno(v) : formatEuro(v));

  const altre = ([['Dividendi e cedole', dividendi(righe)], ['Interessi', somma(righe, 'interessiConto')], ['Saveback', somma(righe, 'savebacks')], ['Commissioni', -somma(righe, 'commissioniMensili')]] as const)
    .filter(([n, v]) => v !== 0 || n === 'Dividendi e cedole' || n === 'Commissioni');

  return (
    <div className="space-y-4 text-left">
      <section className={CARD_TELEFONO}>
        <Titolo>I tuoi conti</Titolo>
        <p className="mt-2 text-4xl font-black font-display leading-none tabular-nums text-ink"><EuroAmount value={conti.reduce((s, c) => s + num(c.ultimo.saldoConto), 0)} /></p>
        <div role="group" aria-label="Conto da mostrare" className="grid grid-cols-2 gap-2 mt-3 -mx-2">
          {conti.map(c => {
            const totale = c.tipi.reduce((s, t) => s + t.valore, 0);
            const guadagno = num(c.ultimo.rendimentoCumulativoEuro);
            return (
              <button key={c.id} type="button" onClick={() => setScelto(x => (x === c.id ? '' : c.id))} aria-pressed={scelto === c.id}
                className={`min-w-0 p-2.5 rounded-2xl text-left align-top cursor-pointer ${scelto === c.id ? 'ring-2 ring-sky-500 bg-[rgb(148_163_184/0.14)]' : ''}`}>
                <span className="flex items-center gap-2 text-xs font-semibold text-ink-soft"><Pallino colore={c.colore} />{c.nome}</span>
                <span className="block mt-1.5 text-lg min-[375px]:text-xl font-bold font-display leading-none tabular-nums text-ink"><EuroAmount value={num(c.ultimo.saldoConto)} /></span>
                <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-2"><span className={`text-xs font-semibold tabular-nums ${coloreSegno(guadagno)}`}>{euroSegno(guadagno)}</span> <Esito perc={c.ultimo.rendimentoCumulativoPerc} /></span>
                {totale > 0 && <>
                  <span className="block mt-3 mb-1.5"><BarraTipi tipi={c.tipi} /></span>
                  {c.tipi.map(t => (
                    <span key={t.tipo} className="flex items-center justify-between gap-1 text-3xs min-[375px]:text-xs leading-5 text-ink-soft">
                      <span className="flex items-center gap-1 min-[375px]:gap-1.5 whitespace-nowrap"><Pallino colore={t.colore} />{t.tipo}</span>
                      <strong className="font-semibold text-ink tabular-nums">{t.valore > 0 ? formatPercent(t.valore / totale * 100) : '—'}</strong>
                    </span>
                  ))}
                </>}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-ink-soft">I tipi sono divisi in base al versato. Tocca un conto per filtrare la pagina.</p>
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo>Andamento{nome && `, ${nome}`}</Titolo>
        <div className="flex flex-wrap gap-2 mt-3">
          <Segmentato accento="sky" etichetta="Cosa vedere" attiva={vista} onChange={setVista} voci={(Object.keys(VISTE) as Vista[]).map(v => [v, VISTE[v][0]] as const)} />
          {!perAnno && <MenuPeriodo valore={periodo} onChange={setPeriodo} />}
        </div>
        <Grafico className="h-56 mt-4" data={mostrati} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barGap={2}>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="k" tickFormatter={etichetta} minTickGap={16} />
          <YAxis {...ASSE_Y} width={52} domain={vista === 'valore' ? ['auto', 'auto'] : undefined} tickFormatter={(v: number) => (vista === 'perc' ? `${v.toLocaleString('it-IT')}%` : formatAxisCompact(v, massimo))} />
          {vista !== 'valore' && <ReferenceLine y={0} stroke="#94a3b8" />}
          <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)' }} content={({ active, payload }: any) => active && payload?.length
            ? <Suggerimento titolo={etichetta(payload[0].payload.k)} righe={visti.filter(c => payload[0].payload[c.id] != null).map(c => ({ nome: c.nome, colore: c.colore, valore: cifra(payload[0].payload[c.id]) }))} /> : null} />
          {visti.map(c => forma === 'linee'
            ? <Area key={c.id} type="monotone" dataKey={c.id} stroke={c.colore} strokeWidth={2.5} fill={c.colore} fillOpacity={visti.length > 1 ? 0 : 0.12} dot={false} connectNulls />
            : <Bar key={c.id} dataKey={c.id} fill={c.colore} radius={[4, 4, 0, 0]} maxBarSize={20} />)}
        </Grafico>
        {visti.length > 1 && <Legenda className="mt-3" voci={visti.map(c => ({ nome: c.nome, colore: c.colore }))} />}
      </section>

      {strumenti.length > 0 && (
        <section className={CARD_TELEFONO}>
          <Titolo>Strumenti{nome && `, ${nome}`}</Titolo>
          <p className="mt-0.5 text-xs text-ink-soft">Quanto hai versato in ognuno.</p>
          <ul className="mt-2 divide-y divide-hairline dark:divide-white/10">
            {strumenti.map(s => (
              <li key={`${s.conto}-${s.nome}-${s.tipo}`} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{s.nome}<span className="block text-xs font-normal text-ink-soft">{nome ? s.tipo : `${s.conto}, ${s.tipo.toLowerCase()}`}</span></span>
                <span className="shrink-0 text-right text-sm font-semibold text-ink tabular-nums">{formatEuro(s.importoInvestito)}<span className="block text-xs font-normal text-ink-soft">{formatPercent(s.importoInvestito / totaleStrumenti * 100)}</span></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={CARD_TELEFONO}>
        <Titolo>Dividendi, interessi e costi</Titolo>
        <p className="mt-0.5 text-xs text-ink-soft">Da sempre{nome && `, ${nome}`}.</p>
        <ul className="mt-2 divide-y divide-hairline dark:divide-white/10">
          {altre.map(([n, v]) => (
            <li key={n} className="flex justify-between gap-3 py-2.5 text-sm font-semibold text-ink">{n}<span className={`tabular-nums ${v ? coloreSegno(v) : ''}`}>{v ? euroSegno(v) : formatEuro(0)}</span></li>
          ))}
        </ul>
      </section>

      {scelto && (
        <section className={CARD_TELEFONO}>
          <Titolo>Registro, {nome}</Titolo>
          <Registro key={scelto} righe={[...visti[0].righe].reverse().filter(({ r }) => num(r.saldoConto) || versato(r)).map(({ r, k }) => ({
            chiave: String(k), titolo: toMeseCompatto(r.mese),
            importo: num(r.saldoConto) ? <ImportoEsito euro={num(r.rendimentoMensileEuro)} perc={num(r.rendimentoMensilePerc)} /> : '—',
            cifre: [
              ['Valore a fine mese', num(r.saldoConto) ? formatEuro(r.saldoConto) : '—'],
              ['Versato nel mese', formatEuro(versato(r))],
              ['Versato in tutto', formatEuro(num(r.totaleInvestito))],
              ['Guadagno totale', euroSegno(num(r.rendimentoCumulativoEuro))],
              ['Dividendi', formatEuro(dividendi([r]))],
              ['Commissioni', formatEuro(num(r.commissioniMensili))],
            ],
          }))} />
        </section>
      )}
    </div>
  );
}
