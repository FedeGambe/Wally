import React, { useMemo, useState } from 'react';
import { PiggyBank } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Patrimonio } from '../../lib/previsioniService';
import { ASSE, COLORI, GRIGLIA, Nota, Riquadro, Segmenti, Suggerimento, ValoreEsatto, euroAsse, euroEsatto, meseAsse, meseLungo, percentuale } from './comune';

const decimale = (v: number | null) => (v === null ? '—' : v.toLocaleString('it-IT', { maximumFractionDigits: 1 }));

const VOCI = [
  // Nell'elenco dei 12 mesi è quanto è salita o scesa la liquidità; nel grafico
  // cumulato è la liquidità stessa (parte dai soldi che c'erano già sui conti).
  { chiave: 'risparmio', nome: 'Variazione della liquidità', nomeGrafico: 'Liquidità sui conti', colore: COLORI.risparmio },
  { chiave: 'versamenti', nome: 'Versamenti negli investimenti', colore: COLORI.versamenti },
  { chiave: 'fondoPensione', nome: 'Versamenti nel fondo pensione', colore: COLORI.fondoPensione },
  { chiave: 'mercato', nome: 'Rendimento di mercato', colore: COLORI.mercato },
] as const;

/** L'accantonato (capitale impegnato) è una parte della liquidità: stesso colore, più chiaro.
 * Il foglio lo ha solo di oggi, quindi nel grafico si separa solo nell'ultimo mese. */
const ACCANTONATO = { chiave: 'accantonato', nome: 'Accantonato (solo oggi)', colore: '#f0abfc' } as const;

/**
 * C (prima parte). Da dove viene la crescita del patrimonio, mese per mese, e
 * come va il tasso di risparmio. Sono cifre vere del foglio, solo sommate:
 * qui non c'è nessuna stima. La liquidità parte dai soldi già sui conti il
 * primo mese, così la linea arriva alla liquidità del foglio ("Andamento
 * Risparmio"), da confrontare con quella vera della scheda Patrimonio.
 * Il fondo pensione si può togliere: non si può usare fino alla pensione, e
 * senza di lui restano i soldi davvero a disposizione.
 */
export default function PrevisioniCrescita({ patrimonio }: { patrimonio: Patrimonio }) {
  const { storico, oggi } = patrimonio;
  // Nell'ultimo mese la liquidità si divide in libera + accantonata (il totale non cambia).
  const mesi = useMemo(() => storico.mesi.map((m, i) => {
    const ultimo = i === storico.mesi.length - 1;
    const accantonato = ultimo ? oggi.impegnato : 0;
    return { mese: m.mese, ...m.cumulato, risparmio: m.cumulato.risparmio - accantonato, accantonato, tasso: m.tassoRisparmio12 };
  }), [storico, oggi.impegnato]);
  // Il tasso solo sui mesi chiusi: il mese in corso non ha ancora la sua finestra di 12 mesi.
  const mesiTasso = useMemo(() => storico.mesi.filter(m => !m.inCorso)
    .map(m => ({ mese: m.mese, tasso: m.tassoRisparmio12, tassoMese: m.tassoRisparmio })), [storico]);
  const [fondo, setFondo] = useState<'con' | 'senza'>('con');
  const conFondo = fondo === 'con';
  const voci = conFondo ? VOCI : VOCI.filter(v => v.chiave !== 'fondoPensione');
  // Nel grafico l'accantonato si impila subito sopra la liquidità, di cui fa parte.
  const vociGrafico = oggi.impegnato > 0 ? [voci[0], ACCANTONATO, ...voci.slice(1)] : voci;
  const u = storico.ultimi12;
  const totale12 = u.totale - (conFondo ? 0 : u.fondoPensione);
  const daTe = u.risparmio + u.versamenti + (conFondo ? u.fondoPensione : 0);
  const quotaTe = totale12 ? daTe / totale12 : null;
  const patrimonioOggi = oggi.totale - (conFondo ? 0 : oggi.fondoPensione);
  const anniDiSpese = oggi.speseMedieMensili > 0 ? patrimonioOggi / (oggi.speseMedieMensili * 12) : null;
  const liquiditaFoglio = storico.mesi.at(-1)?.cumulato.risparmio ?? null;
  const tassoOra = storico.mesi.filter(m => !m.inCorso && m.tassoRisparmio12 !== null).at(-1)?.tassoRisparmio12 ?? null;
  const tassoAnnoPrima = storico.mesi.filter(m => !m.inCorso && m.tassoRisparmio12 !== null).at(-13)?.tassoRisparmio12 ?? null;

  return (
    <Riquadro icona={PiggyBank} titolo="Da dove viene la crescita"
      sottotitolo={`Somma mese per mese dal ${storico.mesi[0] ? meseLungo(storico.mesi[0].mese) : '—'}: cifre del foglio, nessuna stima.`}
      destra={<Segmenti voci={{ con: 'Con fondo pensione', senza: 'Senza fondo pensione' }} attiva={fondo} onChange={setFondo} etichetta="Fondo pensione" />}>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="space-y-5">
          <ValoreEsatto etichetta={conFondo ? 'Patrimonio di oggi' : 'Patrimonio di oggi, senza fondo pensione'} valore={patrimonioOggi}
            nota={`liquidità ${euroEsatto(oggi.liquidita)} · investimenti ${euroEsatto(oggi.investimenti)}`
              + (conFondo ? ` · fondo pensione ${euroEsatto(oggi.fondoPensione)}` : ` (tolto il fondo pensione: ${euroEsatto(oggi.fondoPensione)})`)} />

          <ValoreEsatto etichetta="Liquidità libera di oggi" valore={oggi.liquiditaLibera}
            nota={`sui conti ${euroEsatto(oggi.liquidita)} − impegnato ${euroEsatto(oggi.impegnato)}`
              + (liquiditaFoglio !== null ? ` · il foglio ne segna ${euroEsatto(liquiditaFoglio)}` : '')} />

          <div>
            <div className="text-2xs font-bold uppercase tracking-wider text-ink-soft">Ultimi 12 mesi: +{euroEsatto(totale12)}</div>
            <div className="flex h-3 rounded-full overflow-hidden mt-2 bg-canvas dark:bg-white/10">
              {voci.map(v => {
                const valore = u[v.chiave];
                const positivi = voci.reduce((s, x) => s + Math.max(0, u[x.chiave]), 0);
                return valore > 0 && positivi > 0
                  ? <div key={v.chiave} style={{ width: `${(valore / positivi) * 100}%`, background: v.colore }} title={v.nome} />
                  : null;
              })}
            </div>
            <ul className="mt-2 space-y-1">
              {voci.map(v => (
                <li key={v.chiave} className="text-xs">
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1.5 text-ink-soft"><span className="w-2 h-2 rounded-full" style={{ background: v.colore }} />{v.nome}</span>
                    <span className={`font-semibold ${u[v.chiave] < 0 ? 'text-down' : 'text-ink'}`}>{euroEsatto(u[v.chiave])}</span>
                  </div>
                  {v.chiave === 'risparmio' && (
                    <div className="pl-3.5 text-2xs text-ink-soft">da {euroEsatto(u.liquiditaInizio)} a {euroEsatto(u.liquiditaFine)} sui conti</div>
                  )}
                </li>
              ))}
            </ul>
            {quotaTe !== null && (
              <p className="text-xs text-ink mt-2">
                <strong>{percentuale(quotaTe)}</strong> della crescita è venuta da te, <strong>{percentuale(1 - quotaTe)}</strong> dal mercato.
                {u.risparmio < 0 && ' La liquidità è scesa: spese e investimenti hanno superato le entrate.'}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <ValoreEsatto etichetta="Mesi di autonomia" valore={decimale(oggi.mesiAutonomia)}
              nota={`liquidità libera ${euroEsatto(oggi.liquiditaLibera)} (tolto l'impegnato) / spese medie ${euroEsatto(oggi.speseMedieMensili)}`} />
            <ValoreEsatto etichetta="Anni di spese" valore={decimale(anniDiSpese)}
              nota={conFondo ? 'patrimonio totale / spese di un anno' : 'patrimonio senza fondo pensione / spese di un anno'} />
          </div>
        </div>

        <div className="xl:col-span-2 space-y-8">
          <div>
            {/* La legenda è l'elenco "Ultimi 12 mesi" qui a sinistra, con gli stessi colori; l'accantonato ha la sua voce qui */}
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <div className="text-2xs font-bold uppercase tracking-wider text-ink-soft">Patrimonio costruito, per origine</div>
              {oggi.impegnato > 0 && (
                <span className="flex items-center gap-1.5 text-2xs text-ink-soft">
                  <span className="w-2 h-2 rounded-full" style={{ background: ACCANTONATO.colore }} />
                  di cui accantonato oggi {euroEsatto(oggi.impegnato)}
                </span>
              )}
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mesi} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    {/* Sfumature piene come la vista Cumulato della Home: le aree impilate si distinguono */}
                    {vociGrafico.map(v => (
                      <linearGradient key={v.chiave} id={`prevCrescita-${v.chiave}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={v.colore} stopOpacity={0.65} />
                        <stop offset="95%" stopColor={v.colore} stopOpacity={0.25} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid {...GRIGLIA} />
                  <XAxis dataKey="mese" tickFormatter={meseAsse} {...ASSE} axisLine={{ stroke: '#cbd5e1' }} minTickGap={24} />
                  <YAxis {...ASSE} width={60} tickFormatter={euroAsse} />
                  <Tooltip content={({ active, payload }: any) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return <Suggerimento titolo={meseLungo(p.mese)} righe={vociGrafico
                      .filter(v => v.chiave !== 'accantonato' || p.accantonato > 0)
                      .map(v => ({
                        nome: v.chiave === 'risparmio' && p.accantonato > 0 ? 'Liquidità libera' : 'nomeGrafico' in v ? v.nomeGrafico : v.nome,
                        valore: euroEsatto(p[v.chiave]), colore: v.colore,
                      }))} />;
                  }} />
                  {vociGrafico.map(v => (
                    <Area key={v.chiave} type="monotone" dataKey={v.chiave} stackId="1" stroke={v.colore} strokeWidth={2}
                      fill={`url(#prevCrescita-${v.chiave})`} fillOpacity={1} />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div className="text-2xs font-bold uppercase tracking-wider text-ink-soft">Tasso di risparmio (ultimi 12 mesi)</div>
              <div className="text-xs text-ink">
                oggi <strong>{percentuale(tassoOra, 1)}</strong>
                {tassoAnnoPrima !== null && <span className="text-ink-soft"> · un anno fa {percentuale(tassoAnnoPrima, 1)}</span>}
              </div>
            </div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mesiTasso} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="prevTasso" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORI.risparmio} stopOpacity={0.15} />
                      <stop offset="95%" stopColor={COLORI.risparmio} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid {...GRIGLIA} />
                  <XAxis dataKey="mese" tickFormatter={meseAsse} {...ASSE} axisLine={{ stroke: '#cbd5e1' }} minTickGap={24} />
                  <YAxis {...ASSE} width={60} tickFormatter={v => percentuale(v)} />
                  <Tooltip content={({ active, payload }: any) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return <Suggerimento titolo={meseLungo(p.mese)} righe={[
                      { nome: 'Ultimi 12 mesi', valore: percentuale(p.tasso, 1), colore: COLORI.risparmio },
                      ...(p.tassoMese !== null && p.tassoMese !== undefined ? [{ nome: 'Solo questo mese', valore: percentuale(p.tassoMese, 1) }] : []),
                    ]} />;
                  }} />
                  <Area type="monotone" dataKey="tasso" stroke={COLORI.risparmio} strokeWidth={2.5} fill="url(#prevTasso)" fillOpacity={1}
                    dot={false} activeDot={{ r: 5 }} connectNulls />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <Nota>
        La liquidità nel grafico parte dai {euroEsatto(storico.liquiditaPartenza)} che c'erano sui conti prima del primo mese, poi si muove di entrate − spese − investiti di ogni mese.
        La piccola differenza con la liquidità vera sono movimenti che non passano da Entrate e Uscite (interessi, arrotondamenti).
        Tasso di risparmio = (entrate - spese) / entrate, sommando gli ultimi 12 mesi chiusi: comprende sia quello che investi sia quello che resta sui conti. Il mese in corso entra nel grafico quando si chiude; nel suggerimento c'è anche il tasso del solo mese.
        Il rendimento del fondo pensione non è nello storico (il foglio ha solo i versamenti).
      </Nota>
    </Riquadro>
  );
}
