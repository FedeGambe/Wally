import React, { useMemo } from 'react';
import { XAxis, YAxis, CartesianGrid, Tooltip, Line } from 'recharts';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico } from '../grafici/struttura';
import { useIsMobile } from '../../hooks/useIsMobile';
import { formatEuro } from '../../utils/format';
import { dataTransazioneMs, getMonthIndex } from '../../utils/date';

// Mese passato: spese cumulate giorno per giorno (totali, primarie, secondarie).

interface Props {
  transazioni: { data: string; importo: number; primaria: boolean }[];
  mese: string;
  anno: number;
}

export default function UsciteAndamentoMese({ transazioni, mese, anno }: Props) {
  const isMobile = useIsMobile();
  const dati = useMemo(() => {
    const giorni = new Date(anno, getMonthIndex(mese) + 1, 0).getDate();
    const nuovi = Array.from({ length: giorni }, () => ({ primarie: 0, secondarie: 0 }));
    transazioni.forEach(t => {
      const ms = dataTransazioneMs(t.data);
      const g = ms ? nuovi[new Date(ms).getDate() - 1] : undefined;
      if (g) g[t.primaria ? 'primarie' : 'secondarie'] += Number(t.importo) || 0;
    });
    let p = 0, s = 0;
    return nuovi.map((g, i) => {
      p += g.primarie; s += g.secondarie;
      return { giorno: i + 1, primarie: p, secondarie: s, totale: p + s };
    });
  }, [transazioni, mese, anno]);

  const tooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: '#1e293b', borderRadius: 12, color: '#fff', fontSize: 12, padding: '8px 12px' }}>
        <div className="font-bold" style={{ marginBottom: 4 }}>Giorno {label}</div>
        {payload.map((p: any) => (
          <div key={p.dataKey} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
            <span>{p.name}: {formatEuro(Number(p.value))}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left">
      <h2 className="font-bold text-ink font-display text-base capitalize">Andamento di {mese} {anno}</h2>
      <p className="text-xs text-ink-soft mt-1">Spese cumulate giorno per giorno: totali, primarie e secondarie.</p>
      <Grafico className="h-72 mt-6" data={dati} margin={{ top: 10, right: 15, left: isMobile ? 0 : 10, bottom: 0 }}>
        <CartesianGrid {...GRIGLIA} />
        <XAxis {...ASSE_X} dataKey="giorno" interval={isMobile ? 4 : 0} />
        <YAxis {...ASSE_Y} width={isMobile ? 44 : 60} tickFormatter={(v) => `${Number(v).toLocaleString('it-IT')}${isMobile ? '' : '\u00A0€'}`} />
        <Tooltip content={tooltip} />
        <Line type="monotone" dataKey="totale" name="Spese Totali" stroke="#9a3412" strokeWidth={3} dot={false} />
        <Line type="monotone" dataKey="primarie" name="Spese Primarie" stroke="#c2410c" strokeWidth={2} strokeDasharray="5 4" dot={false} />
        <Line type="monotone" dataKey="secondarie" name="Spese Secondarie" stroke="#fb923c" strokeWidth={2} strokeDasharray="5 4" dot={false} />
      </Grafico>
    </div>
  );
}
