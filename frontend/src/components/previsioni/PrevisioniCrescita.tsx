import React, { useMemo, useState } from 'react';
import { PiggyBank } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Patrimonio } from '../../lib/previsioniService';
import { ASSE, COLORI, GRIGLIA, Nota, Riquadro, Suggerimento, ValoreEsatto, euroAsse, euroEsatto, meseAsse, meseLungo, percentuale } from './comune';

const decimale = (v: number | null) => (v === null ? '—' : v.toLocaleString('it-IT', { maximumFractionDigits: 1 }));

const VOCI = [
  // Nell'elenco dei 12 mesi è quanto è salita o scesa la liquidità; nel grafico
  // cumulato è la liquidità stessa (parte dai soldi che c'erano già sui conti).
  { chiave: 'risparmio', nome: 'Variazione della liquidità', nomeGrafico: 'Liquidità sui conti', colore: COLORI.risparmio },
  { chiave: 'versamenti', nome: 'Versamenti negli investimenti', colore: COLORI.versamenti },
  { chiave: 'fondoPensione', nome: 'Versamenti nel fondo pensione', colore: COLORI.fondoPensione },
  { chiave: 'mercato', nome: 'Rendimento di mercato', colore: COLORI.mercato },
] as const;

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
  // tassoMese: il tasso del solo mese (sfondo del grafico), non per il mese in corso che è a metà.
  const mesi = useMemo(() => storico.mesi.map(m => ({
    mese: m.mese, ...m.cumulato, tasso: m.tassoRisparmio12, tassoMese: m.inCorso ? null : m.tassoRisparmio,
  })), [storico]);
  // L'asse segue la media sui 12 mesi; i mesi singoli molto fuori scala (es. -200%) escono dal grafico
  // invece di schiacciarlo, il valore esatto resta nel tooltip.
  const dominioTasso = useMemo((): [number, number] => {
    const valori = mesi.flatMap(m => [m.tasso, m.tassoMese]).filter((v): v is number => v !== null);
    if (!valori.length) return [0, 1];
    const giu = Math.max(-0.5, Math.min(0, ...valori)), su = Math.min(1, Math.max(...valori));
    return [Math.floor(giu * 10) / 10, Math.ceil(su * 10) / 10];
  }, [mesi]);
  const [fondo, setFondo] = useState<'con' | 'senza'>('con');
  const conFondo = fondo === 'con';
  // Serie nascoste dalla legenda sotto il grafico (il fondo pensione usa lo stesso interruttore in alto)
  const [nascoste, setNascoste] = useState<string[]>([]);
  const voci = conFondo ? VOCI : VOCI.filter(v => v.chiave !== 'fondoPensione');
  const vociGrafico = voci.filter(v => !nascoste.includes(v.chiave));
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
      destra={
        <label className="flex items-center gap-1.5 text-2xs text-ink-soft cursor-pointer select-none">
          <input type="checkbox" checked={conFondo} onChange={e => setFondo(e.target.checked ? 'con' : 'senza')} className="accent-violet-600" />
          Includi fondo pensione
        </label>}>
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
            <div className="text-2xs font-bold uppercase tracking-wider text-ink-soft mb-3">Patrimonio costruito, per origine</div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mesi} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    {/* Sfumature piene come la vista Cumulato della Home: le aree impilate si distinguono */}
                    {voci.map(v => (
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
                    return <Suggerimento titolo={meseLungo(p.mese)} righe={vociGrafico.map(v => ({ nome: 'nomeGrafico' in v ? v.nomeGrafico : v.nome, valore: euroEsatto(p[v.chiave]), colore: v.colore }))} />;
                  }} />
                  {vociGrafico.map(v => (
                    <Area key={v.chiave} type="monotone" dataKey={v.chiave} stackId="1" stroke={v.colore} strokeWidth={2}
                      fill={`url(#prevCrescita-${v.chiave})`} fillOpacity={1} />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {/* Legenda selezionabile: un clic nasconde o mostra la serie */}
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2" role="group" aria-label="Serie da mostrare">
              {VOCI.map(v => {
                const attiva = v.chiave === 'fondoPensione' ? conFondo : !nascoste.includes(v.chiave);
                const cambia = () => v.chiave === 'fondoPensione'
                  ? setFondo(conFondo ? 'senza' : 'con')
                  : setNascoste(n => n.includes(v.chiave) ? n.filter(x => x !== v.chiave) : [...n, v.chiave]);
                return (
                  <button key={v.chiave} type="button" onClick={cambia} aria-pressed={attiva}
                    className={`flex items-center gap-1.5 text-2xs cursor-pointer transition-opacity ${attiva ? 'text-ink' : 'text-ink-soft opacity-50 line-through'}`}>
                    <span className="w-2 h-2 rounded-full" style={{ background: v.colore }} />{'nomeGrafico' in v ? v.nomeGrafico : v.nome}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div className="text-2xs font-bold uppercase tracking-wider text-ink-soft">
                Tasso di risparmio (ultimi 12 mesi)
                <span className="ml-2 normal-case tracking-normal font-normal">· linea piena: ultimi 12 mesi, area: singolo mese</span>
              </div>
              <div className="text-xs text-ink">
                oggi <strong>{percentuale(tassoOra, 1)}</strong>
                {tassoAnnoPrima !== null && <span className="text-ink-soft"> · un anno fa {percentuale(tassoAnnoPrima, 1)}</span>}
              </div>
            </div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={mesi} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="prevTasso" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORI.risparmio} stopOpacity={0.2} />
                      <stop offset="95%" stopColor={COLORI.risparmio} stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid {...GRIGLIA} />
                  <XAxis dataKey="mese" tickFormatter={meseAsse} {...ASSE} axisLine={{ stroke: '#cbd5e1' }} minTickGap={24} />
                  <YAxis {...ASSE} width={60} tickFormatter={v => percentuale(v)} domain={dominioTasso} allowDataOverflow />
                  <Tooltip content={({ active, payload }: any) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    const righe = [{ nome: 'Ultimi 12 mesi', valore: percentuale(p.tasso, 1), colore: COLORI.risparmio }];
                    if (p.tassoMese !== null) righe.push({ nome: 'Solo quel mese', valore: percentuale(p.tassoMese, 1), colore: COLORI.risparmio });
                    return <Suggerimento titolo={meseLungo(p.mese)} righe={righe} />;
                  }} />
                  {/* Come Km/Litro: area tenue = singolo mese, linea piena = media sugli ultimi 12 mesi */}
                  <Area type="monotone" dataKey="tassoMese" stroke={COLORI.risparmio} strokeOpacity={0.35} strokeWidth={1.5} fill="url(#prevTasso)" fillOpacity={1}
                    dot={false} activeDot={{ r: 5 }} connectNulls isAnimationActive={false} />
                  <Line type="monotone" dataKey="tasso" stroke={COLORI.risparmio} strokeWidth={2.5} dot={false} activeDot={false} connectNulls />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <Nota>
        La liquidità nel grafico parte dai {euroEsatto(storico.liquiditaPartenza)} che c'erano sui conti prima del primo mese, poi si muove di entrate − spese − investiti di ogni mese.
        La piccola differenza con la liquidità vera sono movimenti che non passano da Entrate e Uscite (interessi, arrotondamenti).
        Tasso di risparmio = (entrate - spese) / entrate, sommando gli ultimi 12 mesi chiusi: comprende sia quello che investi sia quello che resta sui conti.
        Il rendimento del fondo pensione non è nello storico (il foglio ha solo i versamenti).
      </Nota>
    </Riquadro>
  );
}
