import React, { useMemo } from 'react';
import { XAxis, YAxis, CartesianGrid, Tooltip, Bar } from 'recharts';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico } from '../grafici/struttura';
import { useIsMobile } from '../../hooks/useIsMobile';
import { formatEuro } from '../../utils/format';
import { dataTransazioneMs, getMonthIndex } from '../../utils/date';

// Uscite del mese scelto giorno per giorno (primarie + secondarie impilate),
// per vedere come si sono distribuite nel mese.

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
    const righe = Array.from({ length: giorni }, (_, i) => ({ giorno: i + 1, primarie: 0, secondarie: 0 }));
    transazioni.forEach(t => {
      const ms = dataTransazioneMs(t.data);
      if (!ms) return;
      const r = righe[new Date(ms).getDate() - 1];
      if (r) r[t.primaria ? 'primarie' : 'secondarie'] += Number(t.importo) || 0;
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
    <Grafico className="h-56" data={dati} margin={{ top: 10, right: 15, left: isMobile ? 0 : 10, bottom: 0 }}>
      <CartesianGrid {...GRIGLIA} />
      <XAxis {...ASSE_X} dataKey="giorno" interval={isMobile ? 4 : 0} />
      <YAxis {...ASSE_Y} width={isMobile ? 44 : 60} tickFormatter={(v) => `${Number(v).toLocaleString('it-IT')}${isMobile ? '' : '\u00A0€'}`} />
      <Tooltip content={tooltip} cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
      {activeChartFilter !== 'secondarie' && <Bar dataKey="primarie" name="Spese Primarie" stackId="g" fill="#c2410c" />}
      {activeChartFilter !== 'primarie' && <Bar dataKey="secondarie" name="Spese Secondarie" stackId="g" fill="#fb923c" radius={[3, 3, 0, 0]} />}
    </Grafico>
  );
}
