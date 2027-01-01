import React, { useMemo, useState } from 'react';
import { PiggyBank } from 'lucide-react';
import { Area, CartesianGrid, Line, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import type { Patrimonio } from '../../lib/previsioniService';
import { ASSE_X, ASSE_Y, Grafico, COLORI, GRIGLIA, Nota, Riquadro, Suggerimento, ValoreEsatto, euroAsse, euroEsatto, meseAsse, meseLungo, percentuale } from './comune';

const decimale = (v: number | null) => (v === null ? '—' : v.toLocaleString('it-IT', { maximumFractionDigits: 1 }));

const VOCI = [
  // Nell'elenco dei 12 mesi è quanto è salita o scesa la liquidità; nel grafico
  // cumulato è la liquidità stessa (parte dai soldi che c'erano già sui conti).
  { chiave: 'risparmio', nome: 'Variazione della liquidità', nomeGrafico: 'Liquidità sui conti', colore: COLORI.risparmio },
  // Soldi sui conti impegnati (Santander e BBVA). La voce "risparmio" è sempre la liquidità libera, senza di loro:
  // con la casella "Accantonato" si aggiungono, come voce a parte, a liquidità e totali.
  { chiave: 'accantonato', nome: 'Accantonato', colore: COLORI.accantonato },
  { chiave: 'versamenti', nome: 'Versamenti negli investimenti', colore: COLORI.versamenti },
  { chiave: 'fondoPensione', nome: 'Versamenti nel fondo pensione', colore: COLORI.fondoPensione },
  { chiave: 'mercato', nome: 'Rendimento di mercato', colore: COLORI.mercato },
  // Costante: senza storico, solo nel grafico (non c'è una variazione negli ultimi 12 mesi)
  { chiave: 'fondoUnicredit', nome: 'Fondo Unicredit', colore: COLORI.fondoUnicredit },
] as const;

/**
 * C (prima parte). Da dove viene la crescita del patrimonio, mese per mese, e
 * come va il tasso di risparmio. Sono cifre vere del foglio, solo sommate:
 * qui non c'è nessuna stima. La liquidità parte dai soldi già sui conti il
 * primo mese e segue quella del foglio ("Andamento Risparmio"); l'ultimo
 * punto è invece il saldo vero di oggi della scheda Patrimonio.
 * Il fondo pensione si può togliere: non si può usare fino alla pensione, e
 * senza di lui restano i soldi davvero a disposizione.
 */
export default function PrevisioniCrescita({ patrimonio }: { patrimonio: Patrimonio }) {
  const { storico, oggi } = patrimonio;
  // tassoMese: il tasso del solo mese (sfondo del grafico), non per il mese in corso che è a metà.
  const mesi = useMemo(() => storico.mesi.map(m => ({
    mese: m.mese, ...m.cumulato, fondoUnicredit: m.cumulato.fondoUnicredit ?? 0, // ?? 0: i dati demo non l'hanno
    accantonato: m.accantonato ?? 0,
    tasso: m.tassoRisparmio12, tassoMese: m.inCorso ? null : m.tassoRisparmio,
  })).map(m => ({ ...m, mesePos: m.tassoMese === null ? null : Math.max(0, m.tassoMese), meseNeg: m.tassoMese === null ? null : Math.min(0, m.tassoMese) })), [storico]);
  // L'asse segue la media sui 12 mesi; i mesi singoli molto fuori scala (es. -200%) escono dal grafico
  // invece di schiacciarlo, il valore esatto resta nel tooltip.
  const dominioTasso = useMemo((): [number, number] => {
    const valori = mesi.flatMap(m => [m.tasso, m.tassoMese]).filter((v): v is number => v !== null);
    if (!valori.length) return [0, 1];
    const giu = Math.max(-0.5, Math.min(0, ...valori)), su = Math.min(1, Math.max(...valori));
    return [Math.floor(giu * 10) / 10, Math.ceil(su * 10) / 10];
  }, [mesi]);
  // Di default il fondo pensione e l'accantonato sono esclusi: non sono soldi subito a disposizione.
  const [fondo, setFondo] = useState<'con' | 'senza'>('senza');
  const conFondo = fondo === 'con';
  const [conAccantonato, setConAccantonato] = useState(false);
  // Serie nascoste dalla legenda sotto il grafico (il fondo pensione usa lo stesso interruttore in alto)
  const [nascoste, setNascoste] = useState<string[]>([]);
  const haAccantonato = oggi.impegnato > 0 || mesi.some(m => m.accantonato > 0);
  const mostraAccantonato = haAccantonato && conAccantonato;
  const voci = VOCI.filter(v => (v.chiave !== 'fondoPensione' || conFondo) && (v.chiave !== 'accantonato' || mostraAccantonato));
  const vociGrafico = voci.filter(v => !nascoste.includes(v.chiave));
  // La liquidità del foglio è già senza l'accantonato (le rate sono tra le uscite): si aggiunge come voce a sé se incluso.
  // L'ultimo punto è oggi: usa i saldi veri della scheda Patrimonio, non la liquidità ricostruita dai movimenti.
  const dati = useMemo(() => mesi.map((m, i) => (i === mesi.length - 1
    ? { ...m, risparmio: oggi.liquidita - oggi.impegnato, accantonato: oggi.impegnato }
    : m)), [mesi, oggi]);
  const nomeVariazione = (v: (typeof VOCI)[number]) =>
    v.chiave === 'risparmio' && haAccantonato ? 'Variazione della liquidità libera' : v.nome;
  const nomeSerie = (v: (typeof VOCI)[number]) =>
    v.chiave === 'risparmio' && haAccantonato ? 'Liquidità libera' : 'nomeGrafico' in v ? v.nomeGrafico : v.nome;
  // Aree impilate dalla più piccola (in basso) alla più grande, in base al valore dell'ultimo mese.
  const vociAree = [...vociGrafico].sort((a, b) => (dati.at(-1)?.[a.chiave] ?? 0) - (dati.at(-1)?.[b.chiave] ?? 0));
  const ordineAree = vociAree.map(v => v.chiave).join();
  // Le voci dell'elenco "ultimi 12 mesi" sono variazioni: il fondo Unicredit (senza storico) non c'è.
  const vociVariazione = voci.filter(v => v.chiave !== 'fondoUnicredit');
  // Accantonato: variazione tra l'ultimo mese chiuso e quello di 12 mesi prima. La liquidità libera è senza.
  const chiusi = storico.mesi.filter(m => !m.inCorso);
  const accFine = chiusi.at(-1)?.accantonato ?? 0;
  const accInizio = chiusi.at(-13)?.accantonato ?? 0;
  const u: Record<string, number> = storico.ultimi12;
  const variazioni: Record<string, number> = { ...u, accantonato: accFine - accInizio };
  const totale12 = vociVariazione.reduce((s, v) => s + variazioni[v.chiave], 0);
  const daTe = totale12 - variazioni.mercato;
  const quotaTe = totale12 ? daTe / totale12 : null;
  const liquiditaOggi = mostraAccantonato ? oggi.liquidita : oggi.liquiditaLibera;
  const patrimonioOggi = oggi.totale - (conFondo ? 0 : oggi.fondoPensione) - (oggi.liquidita - liquiditaOggi);
  const anniDiSpese = oggi.speseMedieMensili > 0 ? patrimonioOggi / (oggi.speseMedieMensili * 12) : null;
  const mesiAutonomia = oggi.speseMedieMensili > 0 ? liquiditaOggi / oggi.speseMedieMensili : null;
  const ultimoFoglio = storico.mesi.at(-1);
  const liquiditaFoglio = ultimoFoglio ? ultimoFoglio.cumulato.risparmio + (mostraAccantonato ? ultimoFoglio.accantonato ?? 0 : 0) : null;
  const tassoOra = storico.mesi.filter(m => !m.inCorso && m.tassoRisparmio12 !== null).at(-1)?.tassoRisparmio12 ?? null;
  const tassoAnnoPrima = storico.mesi.filter(m => !m.inCorso && m.tassoRisparmio12 !== null).at(-13)?.tassoRisparmio12 ?? null;

  return (
    <Riquadro icona={PiggyBank} titolo="Da dove viene la crescita"
      sottotitolo={`Somma mese per mese dal ${storico.mesi[0] ? meseLungo(storico.mesi[0].mese) : '—'}: cifre del foglio, nessuna stima.`}
      destra={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-ink-soft" role="group" aria-label="Voci da includere">
          <span className="font-semibold">Includi:</span>
          <label className="flex items-center gap-1.5 cursor-pointer select-none">
            <input type="checkbox" checked={conFondo} onChange={e => setFondo(e.target.checked ? 'con' : 'senza')} className="accent-violet-600" />
            Fondo pensione
          </label>
          {haAccantonato && (
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input type="checkbox" checked={conAccantonato} onChange={e => setConAccantonato(e.target.checked)} className="accent-amber-500" />
              Accantonato
            </label>
          )}
        </div>}>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="space-y-5">
          <div className="text-2xs font-bold uppercase tracking-wider text-ink-soft">Oggi</div>
          <ValoreEsatto etichetta={conFondo ? 'Patrimonio di oggi' : 'Patrimonio di oggi, senza fondo pensione'} valore={patrimonioOggi}
            nota={`liquidità ${euroEsatto(liquiditaOggi)} · investimenti ${euroEsatto(oggi.investimenti)}`
              + (conFondo ? ` · fondo pensione ${euroEsatto(oggi.fondoPensione)}` : ` (tolto il fondo pensione: ${euroEsatto(oggi.fondoPensione)})`)
              + (!mostraAccantonato && oggi.impegnato > 0 ? ` (tolto l'accantonato: ${euroEsatto(oggi.impegnato)})` : '')} />

          <ValoreEsatto etichetta={mostraAccantonato ? 'Liquidità di oggi' : 'Liquidità libera di oggi'} valore={liquiditaOggi}
            nota={(mostraAccantonato
              ? `sui conti, compreso l'impegnato ${euroEsatto(oggi.impegnato)}`
              : `sui conti ${euroEsatto(oggi.liquidita)} − impegnato ${euroEsatto(oggi.impegnato)}`)
              + (liquiditaFoglio !== null ? ` · il foglio ne segna ${euroEsatto(liquiditaFoglio)}` : '')} />

          <div className="grid grid-cols-2 gap-4">
            <ValoreEsatto etichetta="Mesi di autonomia" valore={decimale(mesiAutonomia)}
              nota={`${mostraAccantonato ? 'liquidità' : 'liquidità libera'} ${euroEsatto(liquiditaOggi)} / spese medie ${euroEsatto(oggi.speseMedieMensili)}`} />
            <ValoreEsatto etichetta="Anni di spese" valore={decimale(anniDiSpese)}
              nota={conFondo ? 'patrimonio totale / spese di un anno' : 'patrimonio senza fondo pensione / spese di un anno'} />
          </div>

          <div className="border-t border-hairline pt-5">
            <div className="text-2xs font-bold uppercase tracking-wider text-ink-soft">Ultimi 12 mesi: {totale12 >= 0 ? '+' : ''}{euroEsatto(totale12)}</div>
            <div className="flex h-3 rounded-full overflow-hidden mt-2 bg-canvas dark:bg-white/10">
              {vociVariazione.map(v => {
                const valore = variazioni[v.chiave];
                const positivi = vociVariazione.reduce((s, x) => s + Math.max(0, variazioni[x.chiave]), 0);
                return valore > 0 && positivi > 0
                  ? <div key={v.chiave} style={{ width: `${(valore / positivi) * 100}%`, background: v.colore }} title={nomeVariazione(v)} />
                  : null;
              })}
            </div>
            <ul className="mt-2 space-y-1">
              {vociVariazione.map(v => (
                <li key={v.chiave} className="text-xs">
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1.5 text-ink-soft"><span className="w-2 h-2 rounded-full" style={{ background: v.colore }} />{nomeVariazione(v)}</span>
                    <span className={`font-semibold ${variazioni[v.chiave] < 0 ? 'text-down' : 'text-ink'}`}>{euroEsatto(variazioni[v.chiave])}</span>
                  </div>
                  {v.chiave === 'risparmio' && (
                    <div className="pl-3.5 text-2xs text-ink-soft">da {euroEsatto(u.liquiditaInizio)} a {euroEsatto(u.liquiditaFine)} {haAccantonato ? 'liberi ' : ''}sui conti</div>
                  )}
                </li>
              ))}
            </ul>
            {quotaTe !== null && (
              <p className="text-xs text-ink mt-2">
                <strong>{percentuale(quotaTe)}</strong> della crescita è venuta da te, <strong>{percentuale(1 - quotaTe)}</strong> dal mercato.
                {variazioni.risparmio < 0 && ' La liquidità è scesa: spese e investimenti hanno superato le entrate.'}
              </p>
            )}
          </div>
        </div>

        <div className="xl:col-span-2 space-y-8">
          <div>
            <div className="text-2xs font-bold uppercase tracking-wider text-ink-soft mb-3">Patrimonio costruito, per origine</div>
            <Grafico className="h-64" data={dati}>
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
              <XAxis dataKey="mese" tickFormatter={meseAsse} {...ASSE_X} minTickGap={24} />
              <YAxis {...ASSE_Y} width={60} tickFormatter={euroAsse} />
              <Tooltip content={({ active, payload }: any) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload;
                return <Suggerimento titolo={meseLungo(p.mese)}
                  righe={vociGrafico.map(v => ({ nome: nomeSerie(v), valore: euroEsatto(p[v.chiave]), colore: v.colore }))} />;
              }} />
              {/* key con l'ordine: recharts impila nell'ordine di montaggio, se cambia vanno rimontate */}
              {vociAree.map(v => (
                <Area key={`${ordineAree}-${v.chiave}`} type="monotone" dataKey={v.chiave} stackId="1" stroke={v.colore} strokeWidth={2}
                  fill={`url(#prevCrescita-${v.chiave})`} fillOpacity={1} />
              ))}
            </Grafico>
            {/* Legenda selezionabile: un clic nasconde o mostra la serie */}
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2" role="group" aria-label="Serie da mostrare">
              {VOCI.filter(v => v.chiave !== 'accantonato' || haAccantonato).map(v => {
                // Fondo pensione e accantonato usano gli stessi interruttori delle caselle "Includi" in alto
                const attiva = v.chiave === 'fondoPensione' ? conFondo : v.chiave === 'accantonato' ? conAccantonato : !nascoste.includes(v.chiave);
                const cambia = () => v.chiave === 'fondoPensione'
                  ? setFondo(conFondo ? 'senza' : 'con')
                  : v.chiave === 'accantonato'
                    ? setConAccantonato(c => !c)
                    : setNascoste(n => n.includes(v.chiave) ? n.filter(x => x !== v.chiave) : [...n, v.chiave]);
                return (
                  <button key={v.chiave} type="button" onClick={cambia} aria-pressed={attiva}
                    className={`flex items-center gap-1.5 text-2xs cursor-pointer transition-opacity ${attiva ? 'text-ink' : 'text-ink-soft opacity-50 line-through'}`}>
                    <span className="w-2 h-2 rounded-full" style={{ background: v.colore }} />{nomeSerie(v)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
              <div className="text-2xs font-bold uppercase tracking-wider text-ink-soft">Tasso di risparmio</div>
              <div className="text-xs text-ink">
                oggi <strong>{percentuale(tassoOra, 1)}</strong>
                {tassoAnnoPrima !== null && <span className="text-ink-soft"> · un anno fa {percentuale(tassoAnnoPrima, 1)}</span>}
              </div>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mb-3 text-2xs text-ink-soft">
              <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 rounded" style={{ background: COLORI.stima }} />media ultimi 12 mesi</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: COLORI.entrate }} />mese sopra lo zero</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: COLORI.soglia }} />mese sotto lo zero</span>
            </div>
            <Grafico className="h-44" data={mesi}>
              <defs>
                {[['prevTassoSu', COLORI.entrate], ['prevTassoGiu', COLORI.soglia]].map(([id, c]) => (
                  <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={c} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={c} stopOpacity={0.1} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid {...GRIGLIA} />
              <XAxis dataKey="mese" tickFormatter={meseAsse} {...ASSE_X} minTickGap={24} />
              <YAxis {...ASSE_Y} width={60} tickFormatter={v => percentuale(v)} domain={dominioTasso} allowDataOverflow />
              <Tooltip content={({ active, payload }: any) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload;
                const righe = [{ nome: 'Ultimi 12 mesi', valore: percentuale(p.tasso, 1), colore: COLORI.stima }];
                if (p.tassoMese !== null) righe.push({ nome: 'Solo quel mese', valore: percentuale(p.tassoMese, 1), colore: p.tassoMese >= 0 ? COLORI.entrate : COLORI.soglia });
                return <Suggerimento titolo={meseLungo(p.mese)} righe={righe} />;
              }} />
              {/* Area = singolo mese (verde sopra lo zero, rossa sotto), linea viola = ultimi 12 mesi */}
              <Area type="monotone" dataKey="mesePos" stroke="none" fill="url(#prevTassoSu)" fillOpacity={1} connectNulls isAnimationActive={false} activeDot={false} />
              <Area type="monotone" dataKey="meseNeg" stroke="none" fill="url(#prevTassoGiu)" fillOpacity={1} connectNulls isAnimationActive={false} activeDot={false} />
              <Line type="monotone" dataKey="tasso" stroke={COLORI.stima} strokeWidth={2.5} dot={false} activeDot={false} connectNulls />
              {/* Linea dello zero: bianca e smorzata, separa i mesi sopra e sotto lo zero */}
              <ReferenceLine y={0} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={1.5} />
            </Grafico>
          </div>
        </div>
      </div>

      <Nota>
        La liquidità nel grafico parte dai {euroEsatto(storico.liquiditaPartenza)} che c'erano sui conti prima del primo mese, poi si muove di entrate − spese − investiti di ogni mese.
        L'ultimo punto è il saldo vero dei conti di oggi: se fa un salto rispetto al mese prima, nei mesi passati ci sono movimenti non registrati in Entrate e Uscite.
        L'accantonato sono le rate messe da parte (assicurazione, bollo, gomme…): il foglio le conta già come uscite, quindi sono fuori da liquidità e totali, e si aggiungono con la casella "Accantonato".
        Tasso di risparmio = (entrate - spese) / entrate, sommando gli ultimi 12 mesi chiusi: comprende sia quello che investi sia quello che resta sui conti.
        Il rendimento del fondo pensione non è nello storico (il foglio ha solo i versamenti).
      </Nota>
    </Riquadro>
  );
}
