import React, { useMemo } from 'react';
import { XAxis, YAxis, CartesianGrid, Tooltip, Line } from 'recharts';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico } from '../grafici/struttura';
import { useIsMobile } from '../../hooks/useIsMobile';
import { formatEuro } from '../../utils/format';
import { dataTransazioneMs, getMonthIndex } from '../../utils/date';

// Uscite del mese scelto, cumulate giorno per giorno (linee), per vedere come
// si sono distribuite nel mese. Nel mese in corso la linea si ferma a oggi.

interface Props {
  transazioni: { data: string; importo: number; primaria: boolean }[];
  mese: string;
  anno: number;
  activeChartFilter: string;
}

export default function UsciteGiornalieroChart({ transazioni, mese, anno, activeChartFilter }: Props) {
  const isMobile = useIsMobile();
  const dati = useMemo(() => {
    const giorni = new Date(anno, getMonthIndex(mese) + 1, 0).getDate();
    const righe: { giorno: number; primarie: number | null; secondarie: number | null; totale: number | null }[] =
      Array.from({ length: giorni }, (_, i) => ({ giorno: i + 1, primarie: 0, secondarie: 0, totale: 0 }));
    transazioni.forEach(t => {
      const ms = dataTransazioneMs(t.data);
      if (!ms) return;
      const r = righe[new Date(ms).getDate() - 1];
      if (r) r[t.primaria ? 'primarie' : 'secondarie']! += Number(t.importo) || 0;
    });
    // Cumulate; dopo oggi (mese in corso) niente punti.
    const oggi = new Date();
    const ultimo = oggi.getFullYear() === anno && oggi.getMonth() === getMonthIndex(mese) ? oggi.getDate() : giorni;
    let p = 0, s = 0;
    righe.forEach(r => {
      p += r.primarie!; s += r.secondarie!;
      if (r.giorno > ultimo) { r.primarie = r.secondarie = r.totale = null; return; }
      r.primarie = p; r.secondarie = s; r.totale = p + s;
    });
    return righe;
  }, [transazioni, mese, anno]);

  const tooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: '#1e293b', borderRadius: 12, color: '#fff', fontSize: 12, padding: '8px 12px' }}>
        <div className="font-bold" style={{ marginBottom: 4 }}>{label} {mese} {anno}</div>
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
    <Grafico className="h-72 mt-6" data={dati} margin={{ top: 10, right: 15, left: isMobile ? 0 : 10, bottom: 0 }}>
      <CartesianGrid {...GRIGLIA} />
      <XAxis {...ASSE_X} dataKey="giorno" interval={isMobile ? 4 : 0} />
      <YAxis {...ASSE_Y} width={isMobile ? 44 : 60} tickFormatter={(v) => `${Number(v).toLocaleString('it-IT')}${isMobile ? '' : '\u00A0€'}`} />
      <Tooltip content={tooltip} />
      {activeChartFilter === 'all' && <Line type="monotone" dataKey="totale" name="Totale" stroke="#9a3412" strokeWidth={3} dot={false} />}
      {activeChartFilter !== 'secondarie' && <Line type="monotone" dataKey="primarie" name="Spese Primarie" stroke="#c2410c" strokeWidth={2} strokeDasharray={activeChartFilter === 'all' ? '5 4' : undefined} dot={false} />}
      {activeChartFilter !== 'primarie' && <Line type="monotone" dataKey="secondarie" name="Spese Secondarie" stroke="#fb923c" strokeWidth={2} strokeDasharray={activeChartFilter === 'all' ? '5 4' : undefined} dot={false} />}
    </Grafico>
  );
}
