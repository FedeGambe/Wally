import React, { useMemo, useState } from 'react';
import { Area, CartesianGrid, Line, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarClock } from 'lucide-react';
import {
  ASSE_X, ASSE_Y, Grafico, COLORI, GRIGLIA, Legenda, Riquadro, Segmenti, Suggerimento, euroAsse, euroEsatto, euroIntero,
} from '../previsioni/comune';
import { dataTransazioneMs, getMonthIndex } from '../../utils/date';

// Mese passato: spese cumulate giorno per giorno (totali, primarie o secondarie),
// con la soglia e il mese prima sullo sfondo. Stessa impostazione del grafico
// "Chiusura del mese", ma senza stima.

type Tipo = 'totale' | 'primarie' | 'secondarie';
const NOMI: Record<Tipo, string> = { totale: 'Totali', primarie: 'Primarie', secondarie: 'Secondarie' };
const ARANCIO = '#ea580c';

interface Tr { data: string; importo: number; primaria: boolean }

/** Cumulato per giorno (indice 0 = giorno 1) delle uscite del tipo scelto. */
function cumulato(trs: Tr[], tipo: Tipo, giorni: number): number[] {
  const g = Array(giorni).fill(0);
  trs.forEach(t => {
    if (tipo !== 'totale' && t.primaria !== (tipo === 'primarie')) return;
    const ms = dataTransazioneMs(t.data);
    const i = ms ? new Date(ms).getDate() - 1 : -1;
    if (i >= 0 && i < giorni) g[i] += Number(t.importo) || 0;
  });
  let somma = 0;
  return g.map(v => (somma += v));
}

interface Props {
  transazioni: Tr[];
  precedenti: Tr[];
  mese: string;
  anno: number;
  meseprec: string | null;
  entrate: number;
  soglie: Record<Tipo, number>; // percentuali sulle entrate
}

export default function UsciteAndamentoMese({ transazioni, precedenti, mese, anno, meseprec, entrate, soglie }: Props) {
  const [tipo, setTipo] = useState<Tipo>('totale');
  const giorni = new Date(anno, getMonthIndex(mese) + 1, 0).getDate();
  const dati = useMemo(() => {
    const corr = cumulato(transazioni, tipo, giorni);
    const prec = cumulato(precedenti, tipo, giorni);
    const haPrec = precedenti.length > 0;
    return corr.map((speso, i) => ({ giorno: i + 1, speso, precedente: haPrec ? prec[i] : undefined }));
  }, [transazioni, precedenti, tipo, giorni]);

  const limite = entrate > 0 && soglie[tipo] > 0 ? (entrate * soglie[tipo]) / 100 : undefined;
  const nomePrec = meseprec && dati.some(d => d.precedente !== undefined) ? meseprec : null;
  const ticks = [1, 5, 10, 15, 20, 25, giorni];

  return (
    <Riquadro
      arancio
      icona={CalendarClock}
      titolo={`Andamento di ${mese} ${anno}`}
      sottotitolo="Spese cumulate giorno per giorno."
      destra={<Segmenti arancio voci={NOMI} attiva={tipo} onChange={setTipo} etichetta="Spese da mostrare" />}
    >
      <Legenda className="mb-3" voci={[
        { nome: 'Speso', colore: COLORI.spese },
        ...(nomePrec ? [{ nome: nomePrec, colore: COLORI.precedente }] : []),
        ...(limite !== undefined ? [{ nome: `Soglia ${euroIntero(limite)}`, colore: COLORI.soglia, forma: 'puntini' as const }] : []),
      ]} />
      <Grafico className="h-72" data={dati}>
        <defs>
          <linearGradient id="usciteMeseSpeso" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={ARANCIO} stopOpacity={0.15} />
            <stop offset="95%" stopColor={ARANCIO} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid {...GRIGLIA} />
        <XAxis dataKey="giorno" {...ASSE_X} ticks={ticks} interval={0} />
        <YAxis {...ASSE_Y} width={60} tickFormatter={euroAsse}
          domain={[0, (max: number) => Math.max(max, (limite ?? 0) * 1.05)]} />
        {limite !== undefined && (
          <ReferenceLine y={limite} stroke={COLORI.soglia} strokeWidth={2} strokeDasharray="3 3" ifOverflow="extendDomain"
            label={{ value: `soglia ${euroIntero(limite)}`, position: 'insideTopLeft', fill: COLORI.soglia, fontSize: 11 }} />
        )}
        <Tooltip content={({ active, payload }: any) => {
          if (!active || !payload?.length) return null;
          const p = payload[0].payload;
          const righe = [];
          if (p.precedente !== undefined && nomePrec) righe.push({ nome: nomePrec, valore: euroEsatto(p.precedente), colore: COLORI.precedente });
          righe.push({ nome: 'Speso', valore: euroEsatto(p.speso), colore: COLORI.spese });
          if (limite !== undefined) righe.push({ nome: 'Soglia', valore: euroIntero(limite), colore: COLORI.soglia });
          return <Suggerimento titolo={`Giorno ${p.giorno}`} righe={righe} />;
        }} />
        {nomePrec && (
          <Line type="monotone" dataKey="precedente" stroke={COLORI.precedente} strokeWidth={1.5} strokeOpacity={0.45} dot={false} activeDot={false} isAnimationActive={false} />
        )}
        <Area type="monotone" dataKey="speso" stroke={ARANCIO} strokeWidth={2.5} fill="url(#usciteMeseSpeso)" fillOpacity={1} dot={false} activeDot={{ r: 5 }} />
      </Grafico>
    </Riquadro>
  );
}
