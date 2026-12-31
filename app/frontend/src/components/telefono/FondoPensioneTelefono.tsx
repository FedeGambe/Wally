import React, { useState } from 'react';
import { Area, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import EuroAmount from '../EuroAmount';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Suggerimento } from '../grafici/struttura';
import { MESI_ITALIANI, aMese, getMonthIndex, toMeseCompatto } from '../../utils/date';
import { formatAxisCompact, formatEuro } from '../../utils/format';
import { BarraPiena, CARD_TELEFONO, CifraEroe, CifreEroe, EROE, Titolo } from './comuni';
import { MenuPeriodo, Registro, euroSegno, ultimi, type Periodo } from './investimenti';

const VIOLA = '#818cf8';
const QUOTE = [['TFR', ['#6366f1', '#4f46e5']], ['Azienda', ['#8b5cf6', '#7c3aed']], ['Tu', ['#f59e0b', '#b45309']]] as const;

/** Fondo pensione da telefono. `righe` dal mese più recente; `quote`: TFR, azienda e dipendente, in quest'ordine. */
export default function FondoPensioneTelefono({ righe, mese, media, quote }: { righe: any[]; mese: any; media: number; quote: { value: number }[] }) {
  const [periodo, setPeriodo] = useState<Periodo>('12');
  const punti = ultimi([...righe].reverse(), periodo).map(r => ({ ...r, etichetta: toMeseCompatto(r.mese) }));
  const massimo = Math.max(0, ...punti.map(r => r.totCumulativo));
  const totale = quote.reduce((s, q) => s + q.value, 0);
  const voci = QUOTE.map(([nome, colore], i) => ({ nome, colore, valore: quote[i].value })).sort((a, b) => b.valore - a.valore);
  const nomeMese = MESI_ITALIANI[getMonthIndex(mese.mese)];

  return (
    <div className="space-y-4 text-left">
      <section className={`rounded-3xl border p-5 text-white light:text-ink ${EROE.investimenti}`}>
        <h2 className="text-base font-bold font-display">Fondo pensione</h2>
        <CifraEroe valore={mese.totCumulativo} />
        <div className="mt-2.5 text-sm"><strong className="font-bold tabular-nums">{euroSegno(mese.totMensile)}</strong> {nomeMese ? aMese(nomeMese) : ''}</div>
        <CifreEroe voci={[
          ['Versato al mese', <><EuroAmount value={media} /><span className="block mt-1.5 text-xs font-medium font-sans">in media</span></>],
          ["Dall'azienda", <><EuroAmount value={mese.contrAzienda} /><span className="block mt-1.5 text-xs font-medium font-sans">nel mese, oltre al TFR</span></>],
        ]} />
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo>Da dove arriva</Titolo>
        <p className="mt-0.5 text-xs text-ink-soft"><span className="tabular-nums">{formatEuro(totale)}</span> versati da {toMeseCompatto(righe[righe.length - 1].mese)}.</p>
        <ul className="mt-3 space-y-2.5">
          {voci.map(v => <li key={v.nome}><BarraPiena {...v} scala={Math.max(1, voci[0].valore)} quota={totale > 0 ? v.valore / totale * 100 : undefined} /></li>)}
        </ul>
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo destra={<MenuPeriodo valore={periodo} onChange={setPeriodo} />}>Come è cresciuto</Titolo>
        <Grafico className="h-56 mt-4" data={punti} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="etichetta" minTickGap={16} />
          <YAxis {...ASSE_Y} width={52} domain={['auto', 'auto']} tickFormatter={(v: number) => formatAxisCompact(v, massimo)} />
          <Tooltip content={({ active, payload }: any) => active && payload?.length
            ? <Suggerimento titolo={payload[0].payload.etichetta} righe={[{ nome: 'Valore', valore: formatEuro(payload[0].value), colore: VIOLA }]} /> : null} />
          <Area type="monotone" dataKey="totCumulativo" stroke={VIOLA} strokeWidth={2.5} fill={VIOLA} fillOpacity={0.12} dot={false} />
        </Grafico>
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo>Versamenti</Titolo>
        <Registro righe={righe.map((r, i) => ({
          chiave: `${r.mese}-${i}`, titolo: toMeseCompatto(r.mese), importo: formatEuro(r.totMensile),
          cifre: [['TFR', formatEuro(r.tfr)], ['Tu, quota base', formatEuro(r.contrBase)], ['Tu, volontario', formatEuro(r.contrVolont)], ['Azienda', formatEuro(r.contrAzienda)], ['Valore del fondo', formatEuro(r.totCumulativo)]],
        }))} />
      </section>
    </div>
  );
}
