import React, { useState } from 'react';
import EuroAmount from '../EuroAmount';
import { COLORI, Segmenti, euroAsse, euroEsatto, euroIntero, euroStima, meseAsse, meseLungo, percentuale } from '../previsioni/comune';
import type { Auto, FineMese, Flussi, NonDisponibile, Stima } from '../../lib/previsioniService';
import { CARD_TELEFONO, Titolo } from './comuni';
import { Registro } from './investimenti';
import { ELENCO, EroeStima, GraficoStima, Riga, SchedaVuota, Sotto, Spiega, VOCI_STIMA, numero, stimaEuro, traEuro, type PuntoStima } from './previsioni';

const VIOLA = 'text-violet-700 dark:text-violet-300';
const mese = (chiave: string) => meseAsse(chiave).replace("'", '');

const TIPI = { totale: ['Totali', 'Spese Totali'], primarie: ['Primarie', 'Spese Primarie'], secondarie: ['Secondarie', 'Spese Secondarie'] } as const;

/** Questo mese: come chiude, con totali, primarie e secondarie da toccare. */
export function FineMeseTelefono({ dati: f }: { dati: FineMese | NonDisponibile }) {
  const [tipo, setTipo] = useState<keyof typeof TIPI>('totale');
  if (!f.disponibile) return <SchedaVuota>{f.motivo}</SchedaVuota>;
  const nomeMese = meseLungo(f.mese).split(' ')[0];
  const stima = f.stima[tipo], speso = f.spesoFinora[tipo];
  const soglia = f.soglie.find(s => s.nome === TIPI[tipo][1]);
  const limite = soglia?.limite ?? null, p = soglia?.probabilitaSforamento ?? null;
  // Stipendio non ancora registrato: la soglia si misura su entrate stimate (asterisco).
  const ast = f.entrateStimate ? '*' : '';
  const scala = Math.max((limite ?? 0) * 1.05, stima.alto, speso, 1);
  const largo = (v: number) => ({ width: `${v / scala * 100}%` });
  const restano = f.giorniMese - f.giorno;
  const conPrima = !!f.mesePrecedente;
  const punti = (f.curve?.[tipo] ?? f.curva).map(c => ({
    x: c.giorno, vero: c.speso, centrale: c.centrale, sfondo: c.precedente, soglia: limite ?? undefined,
    fascia: c.basso !== undefined && c.alto !== undefined ? [c.basso, c.alto] as [number, number] : undefined,
  }));
  const fissi = f.fissiInArrivo.filter(x => tipo === 'totale' || x.primaria === undefined || x.primaria === (tipo === 'primarie'));
  const abituali = tipo === 'secondarie' ? [] : f.perGiornoSettimana ?? [];

  return (
    <div className="space-y-4 text-left">
      <EroeStima titolo={`Spese${tipo === 'totale' ? '' : ` ${tipo}`} a fine ${nomeMese}`} valore={stimaEuro(stima.centrale)}
        sotto={restano > 0 ? `stima, ${traEuro(stima)}` : 'Ultimo giorno del mese: la cifra è quasi definitiva.'}>
        <span aria-hidden="true" className="relative block h-3 mt-4 rounded-full overflow-hidden bg-black/30 light:bg-ink/10">
          <span className="absolute inset-y-0 left-0 bg-white/25 light:bg-violet-200" style={largo(stima.alto)} />
          <span className="absolute inset-y-0 left-0 bg-violet-300 light:bg-violet-400" style={largo(stima.centrale)} />
          <span className="absolute inset-y-0 left-0 bg-orange-500" style={largo(speso)} />
          {limite !== null && <span className="absolute inset-y-0 w-0.5 bg-white light:bg-slate-700" style={{ left: `${limite / scala * 100}%` }} />}
        </span>
        <div className="flex flex-wrap justify-between gap-x-3 mt-2 text-xs font-medium tabular-nums">
          <span>già {euroEsatto(speso)}</span>{limite !== null && <span>soglia {euroEsatto(limite)}{ast}</span>}
        </div>
        {p !== null && (
          <div className="mt-2.5 text-sm">
            <span className={`inline-block rounded-md px-1.5 py-1 mr-1 text-xs font-bold leading-none ${p >= 0.5 ? 'bg-rose-800 text-rose-100 light:bg-rose-100 light:text-rose-800' : p >= 0.2 ? 'bg-amber-700 text-amber-50 light:bg-amber-100 light:text-amber-900' : 'bg-emerald-800 text-emerald-100 light:bg-emerald-200 light:text-emerald-900'}`}>{percentuale(p)}{ast}</span>
            di probabilità di superarla
          </div>
        )}
        <div role="group" aria-label="Spese da mostrare" className="grid grid-cols-3 gap-1 mt-4 -mx-2 pt-2.5 border-t border-white/20 light:border-ink/10">
          {(Object.keys(TIPI) as (keyof typeof TIPI)[]).map(t => (
            <button key={t} type="button" onClick={() => setTipo(t)} aria-pressed={tipo === t}
              className={`min-w-0 min-h-14 p-2 rounded-2xl text-left cursor-pointer ${tipo === t ? 'bg-white/15 light:bg-violet-200/70' : ''}`}>
              <span className="block text-xs font-semibold text-white/85 light:text-ink-soft">{TIPI[t][0]}</span>
              <span className="block mt-1.5 text-base max-[374px]:text-sm font-bold font-display leading-none whitespace-nowrap tabular-nums">{stimaEuro(f.stima[t].centrale)}</span>
            </button>
          ))}
        </div>
        {f.entrateStimate && <div className="mt-3 text-xs">* Stipendio non ancora registrato: la soglia si misura su entrate stimate di {euroEsatto(f.entrateMese)}.</div>}
      </EroeStima>

      <section className={CARD_TELEFONO}>
        <Titolo>Giorno per giorno</Titolo>
        <GraficoStima punti={punti} colore={COLORI.spese} iniziale={f.giorno} asseX={String} asseY={euroAsse}
          lettura={c => <>{c.x} {nomeMese}: {c.vero !== undefined ? <strong>{euroEsatto(c.vero)}</strong> : c.centrale !== undefined && <><strong>{stimaEuro(c.centrale)}</strong>{c.fascia && `, ${traEuro({ basso: c.fascia[0], alto: c.fascia[1] })}`}</>}
            {conPrima && c.sfondo !== undefined && <span className="block text-xs">{meseLungo(f.mesePrecedente!)}: <strong>{euroEsatto(c.sfondo)}</strong></span>}</>}
          legenda={[{ nome: 'Speso', colore: COLORI.spese }, ...VOCI_STIMA, ...(conPrima ? [{ nome: meseLungo(f.mesePrecedente!).split(' ')[0], colore: COLORI.neutro }] : []),
            ...(limite !== null ? [{ nome: `Soglia ${euroIntero(limite)}`, colore: COLORI.soglia, forma: 'puntini' as const }] : [])]} />
      </section>

      {restano > 0 && (
        <section className={CARD_TELEFONO}>
          <Titolo>{restano === 1 ? 'Cosa manca, in un giorno' : `Cosa manca, in ${restano} giorni`}</Titolo>
          <ul className={ELENCO}>
            {fissi.length ? fissi.map((x, i) => <Riga key={i} nome={x.nome} sotto={`spesa fissa, il ${x.giorno}`} valore={euroEsatto(x.importo)} />)
              : <Riga nome="Spese fisse" sotto="nessuna in arrivo" valore={euroEsatto(0)} />}
            {abituali.map(v => <Riga key={v.categoria} nome={v.categoria} sotto={`di solito ${v.giorni.map(g => g.slice(0, 3)).join(', ')}`}
              valore={v.giorniRestanti === 1 ? '1 giorno utile' : `${v.giorniRestanti} giorni utili`} />)}
          </ul>
        </section>
      )}

      <Spiega>
        Già speso, più le uscite fisse non ancora registrate, più quanto hai speso dopo il giorno {f.giorno} negli ultimi {f.mesiUsati} mesi.
        Per le spese frequenti, come il rifornimento, contano i giorni della settimana che restano.
        Provata su {f.affidabilita.mesiProvati} mesi, sbagliava in media di {euroEsatto(f.affidabilita.erroreMedio)}.
      </Spiega>
    </div>
  );
}

const SERIE = { avanzo: 'Avanzo', entrate: 'Entrate', spese: 'Spese' };
const COLORE = { avanzo: COLORI.risparmio, entrate: COLORI.entrate, spese: COLORI.spese };

/** Prossimi 12 mesi: quanto resta, con entrate e spese mese per mese. */
export function ProssimiMesiTelefono({ dati: f }: { dati: Flussi | NonDisponibile }) {
  const [serie, setSerie] = useState<keyof typeof SERIE>('avanzo');
  if (!f.disponibile) return <SchedaVuota>{f.motivo}</SchedaVuota>;
  const { previsti, stipendio } = f;
  const ultimo = previsti[previsti.length - 1];
  const storico = f.storico.slice(-12);
  const errore = f.affidabilita.avanzo;
  const conSoglia = serie === 'spese';
  const punti = [
    // Il primo mese previsto si attacca all'ultimo vero, così la linea è continua.
    ...storico.map((s, i) => ({
      x: s.mese, vero: s[serie], fuoriEntrate: s.straordinarieEntrate, fuoriUscite: s.straordinarieUscite, soglia: conSoglia ? s.sogliaSpese : undefined,
      ...(i === storico.length - 1 ? { centrale: s[serie], fascia: [s[serie], s[serie]] as [number, number] } : {}),
    })),
    ...previsti.map(p => ({ x: p.mese, vero: undefined, fuoriEntrate: 0, fuoriUscite: 0, centrale: p[serie].centrale, fascia: [p[serie].basso, p[serie].alto] as [number, number], soglia: conSoglia ? p.sogliaSpese : undefined })),
  ];
  const totale = (s: 'entrate' | 'spese') => {
    const t = previsti.reduce((x, p) => x + p[s].centrale, 0);
    return <>{stimaEuro(t)}<Sotto>{stimaEuro(t / previsti.length)} al mese</Sotto></>;
  };

  return (
    <div className="space-y-4 text-left">
      <EroeStima titolo={`Avanzo fino a ${meseLungo(ultimo.mese)}`} valore={stimaEuro(ultimo.avanzoCumulato.centrale)} sotto={`stima, ${traEuro(ultimo.avanzoCumulato)}`}
        cifre={[['Entrate', totale('entrate')], ['Spese', totale('spese')]]} />

      <section className={CARD_TELEFONO}>
        <Titolo destra={<Segmenti voci={SERIE} attiva={serie} onChange={setSerie} etichetta="Cosa vedere" />}>Mese per mese</Titolo>
        <GraficoStima punti={punti} colore={COLORE[serie]} iniziale={previsti[0].mese} asseX={mese} asseY={euroAsse}
          lettura={p => <><span className="capitalize">{meseLungo(p.x)}</span>: {p.vero !== undefined
            ? <><strong>{euroEsatto(p.vero)}</strong>
                {p.fuoriEntrate > 0 && <span className="block text-xs">Entrate straordinarie escluse: {euroEsatto(p.fuoriEntrate)}</span>}
                {p.fuoriUscite > 0 && <span className="block text-xs">Uscite straordinarie escluse: {euroEsatto(p.fuoriUscite)}</span>}</>
            : <><strong>{stimaEuro(p.centrale!)}</strong>, {traEuro({ basso: p.fascia![0], alto: p.fascia![1] })}</>}
            {p.soglia !== undefined && <span className="block text-xs">Soglia {euroIntero(p.soglia)}</span>}</>}
          legenda={[{ nome: SERIE[serie], colore: COLORE[serie] }, ...VOCI_STIMA, ...(punti.some(p => p.soglia !== undefined) ? [{ nome: 'Soglia', colore: COLORI.soglia, forma: 'puntini' as const }] : [])]} />
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo destra={<span className="text-xs font-semibold text-ink-soft">avanzo</span>}>I prossimi mesi</Titolo>
        <Registro prime={4} classe={VIOLA} righe={previsti.map(p => {
          const extra = stipendio?.mensilitaExtra.find(x => x.mese === p.mese);
          return {
            chiave: p.mese, titolo: mese(p.mese), sotto: extra && `con la ${extra.nome.toLowerCase()}`, importo: stimaEuro(p.avanzo.centrale),
            cifre: [['Entrate', stimaEuro(p.entrate.centrale)], ['Spese', stimaEuro(p.spese.centrale)], ['Avanzo', traEuro(p.avanzo)], ...(extra ? [[extra.nome, stimaEuro(extra.importo)] as [string, string]] : [])],
          };
        })} />
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo>Su cosa si basa</Titolo>
        <ul className={ELENCO}>
          {stipendio
            ? <Riga nome="Stipendio tipico" sotto={`${stipendio.periodo.nome.toLowerCase()}, da ${meseLungo(stipendio.periodo.dal)}`} valore={euroEsatto(stipendio.tipico)} />
            : <Riga nome="Stipendio" sotto="ancora troppo pochi mesi: le entrate sono stimate tutte insieme" valore="—" />}
          {[...f.straordinarie].reverse().map((v, i) => (
            <Riga key={i} nome={v.descrizione || '—'} sotto={`${mese(v.mese)}, non contato: voce straordinaria`} valore={`${v.tipo === 'uscita' ? '−' : '+'}${euroEsatto(v.importo)}`} />
          ))}
        </ul>
      </section>

      <Spiega>
        Stipendio di oggi con tredicesima e quattordicesima, più le altre entrate e le spese stimate dalla media degli ultimi 12 mesi e da come va di solito quel mese.
        Le voci da 1.000 € in su che non si ripetono restano fuori.
        {errore.erroreMedio !== null && ` Provata su ${errore.mesiProvati} mesi, l'avanzo sbagliava in media di ${euroEsatto(errore.erroreMedio)}.`}
      </Spiega>
    </div>
  );
}

/** Auto: quanto costa nei prossimi 12 mesi, con il prezzo della benzina da spostare. */
export function AutoTelefono({ dati: a }: { dati: Auto | NonDisponibile | undefined }) {
  const [serie, setSerie] = useState<'km' | 'carburante'>('km');
  const [scelto, setScelto] = useState<number | null>(null);
  if (!a || !a.disponibile) return <SchedaVuota>{a && !a.disponibile ? a.motivo : "Previsioni dell'auto non ancora calcolate."}</SchedaVuota>;
  const { prezzo: P, kmAnno } = a;
  const prezzo = scelto ?? P.attuale;
  const costoKm = prezzo / a.kmAlLitro;
  const rate = a.rateFisse.mensile * 12;
  const per = (s: Stima, k: number, piu = 0): Stima => ({ basso: s.basso * k + piu, centrale: s.centrale * k + piu, alto: s.alto * k + piu });
  const carburante = per(kmAnno, costoKm), totale = per(kmAnno, costoKm, rate);
  const min = Math.floor(Math.min(P.attuale, P.minimoAnno ?? P.attuale) * 8) / 10, max = Math.ceil(Math.max(P.attuale, P.massimoAnno ?? P.attuale) * 12) / 10;
  const km = serie === 'km';
  const ultimo = a.storico.length - 1;
  const punti: PuntoStima[] = [
    ...a.storico.map((s, i) => { const v = km ? s.km : s.carburante; return { x: s.mese, vero: v, ...(i === ultimo ? { centrale: v, fascia: [v, v] as [number, number] } : {}) }; }),
    ...a.previsti.map(p => { const s = per(p.km, km ? 1 : costoKm); return { x: p.mese, centrale: s.centrale, fascia: [s.basso, s.alto] as [number, number] }; }),
  ];
  const kmStima = (v: number, passo = 10) => `${numero(Math.round(v / passo) * passo)} km`;
  const stima = (v: number) => (km ? kmStima(v) : euroStima(v));

  return (
    <div className="space-y-4 text-left">
      <EroeStima titolo="Costo nei prossimi 12 mesi" valore={stimaEuro(totale.centrale)} sotto={`stima, ${traEuro(totale)}`} cifre={[
        ['Carburante', <>{stimaEuro(carburante.centrale)}<Sotto>{traEuro(carburante)}</Sotto></>],
        ['Rate fisse', <><EuroAmount value={rate} /><Sotto>{euroEsatto(a.rateFisse.mensile)} al mese</Sotto></>],
        ['Km', <>~&nbsp;{numero(Math.round(kmAnno.centrale / 100) * 100)}<Sotto>circa {Math.round(a.kmAlGiorno)} al giorno</Sotto></>],
        ['Ogni km', <>~&nbsp;{numero(totale.centrale / kmAnno.centrale, 2)} €<Sotto>{numero(costoKm, 3)} € di benzina</Sotto></>],
      ]} />

      <section className={CARD_TELEFONO}>
        <label className="block">
          <Titolo destra={<span className="text-lg font-bold font-display text-ink tabular-nums">{numero(prezzo, 2, 3)} €/l</span>}>Se la benzina costa</Titolo>
          <input type="range" min={min} max={max} step={0.01} value={prezzo} onChange={e => setScelto(Number(e.target.value))} className="block w-full h-11 mt-1 accent-violet-600" />
        </label>
        <div className="flex flex-wrap justify-between gap-x-3 text-xs text-ink-soft tabular-nums">
          <span>ultimi pieni {numero(P.attuale, 2, 3)}</span>
          {P.minimoAnno !== null && P.massimoAnno !== null && <span>nell'anno {numero(P.minimoAnno, 2, 3)}-{numero(P.massimoAnno, 2, 3)}</span>}
        </div>
        {scelto !== null && scelto !== P.attuale && <button type="button" onClick={() => setScelto(null)} className={`block min-h-11 -mb-2 text-sm font-semibold cursor-pointer ${VIOLA}`}>Torna al prezzo degli ultimi pieni</button>}
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo destra={<Segmenti voci={{ km: 'Km', carburante: 'Carburante' }} attiva={serie} onChange={setSerie} etichetta="Cosa vedere" />}>Mese per mese</Titolo>
        <GraficoStima punti={punti} colore={COLORI.auto} iniziale={a.previsti[0].mese} asseX={mese} asseY={v => (km ? numero(v) : euroAsse(v))}
          lettura={p => <><span className="capitalize">{meseLungo(String(p.x))}</span>: {p.vero !== undefined
            ? <strong>{km ? `${numero(p.vero)} km` : euroEsatto(p.vero)}</strong>
            : <><strong>~ {stima(p.centrale!)}</strong>, tra {stima(p.fascia![0])} e {stima(p.fascia![1])}</>}</>}
          legenda={[{ nome: km ? 'Km fatti' : 'Speso', colore: COLORI.auto }, ...VOCI_STIMA]} />
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo>Dettagli</Titolo>
        <ul className={ELENCO}>
          {a.rateFisse.voci.map(v => <Riga key={v.nome} nome={v.nome} sotto="al mese" valore={euroEsatto(v.importo)} />)}
          <Riga nome="Contachilometri" sotto={`fra un anno ~ ${kmStima(a.contachilometri.traUnAnno, 100)}`} valore={`${numero(a.contachilometri.oggi)} km`} />
        </ul>
      </section>

      <Spiega>
        Il ritmo del contachilometri nell'ultimo anno, uguale in ogni mese, con {numero(a.kmAlLitro, 1)} km al litro.
        Riparazioni, accessori e lavaggi non ci sono: le rate fisse coprono già le spese che si ripetono.
        {a.affidabilita.erroreMedio !== null && ` Provata sul passato, sbagliava in media del ${percentuale(a.affidabilita.erroreMedio)}.`}
      </Spiega>
    </div>
  );
}
