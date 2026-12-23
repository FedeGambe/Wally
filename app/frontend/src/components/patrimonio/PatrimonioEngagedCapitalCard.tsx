import React, { useState } from 'react';
import { Coins } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { formatEuro, formatPercent } from '../../utils/format';
import BarreCategorie from '../BarreCategorie';

// Estratto da Patrimonio.tsx: torta "Capitale Accantonato", suddivisione del
// capitale vincolato/impegnato per conto.

const renderPieTooltip = ({ active, payload }: any) => {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0];
  return (
    <div
      style={{
        background: 'linear-gradient(135deg, rgba(30,41,59,0.92), rgba(15,23,42,0.96))',
        backdropFilter: 'blur(4px)',
        border: 'none',
        borderRadius: '12px',
        color: '#fff',
        fontSize: '12px',
        padding: '8px 12px'
      }}
    >
      <div className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.payload.color || p.color }} />
        <span><strong>{p.name}</strong>: {formatEuro(Number(p.value))}</span>
      </div>
    </div>
  );
};

interface PatrimonioEngagedCapitalCardProps {
  engagedCapitalData: { name: string; value: number; color: string }[];
  totalImpegnato: number;
}

export default function PatrimonioEngagedCapitalCard({
  engagedCapitalData,
  totalImpegnato
}: PatrimonioEngagedCapitalCardProps) {
  const [scelta, setScelta] = useState<string | null>(null);
  const tocca = (nome: string) => setScelta(s => (s === nome ? null : nome));
  const attenua = (nome: string) => (scelta === null || scelta === nome ? 1 : 0.35);
  return (
    <div className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md flex flex-col">
      <div className="flex items-center gap-2">
        <Coins className="w-5 h-5 text-amber-500" />
        <div>
          <h2 className="font-bold text-ink font-display text-base leading-snug">Capitale Accantonato</h2>
          <p className="text-xs text-ink-soft mt-0.5">Suddivisione del capitale accantonato per categoria, ultimo mese</p>
        </div>
      </div>

      <div className="mt-4 flex md:flex-col gap-4">
        {engagedCapitalData.length > 0 ? (
          <>
            {/* Telefono: barre al posto della ciambella, nomi interi invece che troncati */}
            <BarreCategorie
              className="md:hidden w-full -mx-3"
              voci={engagedCapitalData.map(item => ({ nome: item.name, valore: item.value, colore: item.color }))}
            />
            <div className="hidden md:block h-56 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip wrapperStyle={{ zIndex: 50 }} content={renderPieTooltip} />
                  <Pie
                    data={engagedCapitalData}
                    cx="50%"
                    cy="50%"
                    innerRadius="55%"
                    outerRadius="85%"
                    paddingAngle={0}
                    stroke="none"
                    dataKey="value"
                  >
                    {engagedCapitalData.map(e => (
                      <Cell key={e.name} fill={e.color} opacity={attenua(e.name)} style={{ cursor: 'pointer', outline: 'none' }} onClick={() => tocca(e.name)} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                <span className="text-3xs text-ink-soft font-bold block uppercase tracking-wider">Totale</span>
                <span className="text-sm font-black font-display text-amber-500">{formatEuro(totalImpegnato)}</span>
              </div>
            </div>
            {/* Stessa legenda della torta del capitale */}
            <ul className="hidden md:block space-y-1">
              {engagedCapitalData.map(v => (
                <li key={v.name}>
                  <button type="button" onClick={() => tocca(v.name)} aria-pressed={scelta === v.name}
                    className={`w-full flex items-center gap-2 text-xs p-1.5 rounded-lg cursor-pointer ${scelta === v.name ? 'bg-amber-500/10' : 'hover:bg-canvas dark:hover:bg-[rgb(255_255_255/0.05)]'}`}>
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: v.color }} />
                    <span className="font-semibold text-ink-soft truncate flex-1 text-left" title={v.name}>{v.name}</span>
                    <span className="text-ink-soft">{formatPercent((v.value / totalImpegnato) * 100)}</span>
                    <span className="font-bold text-ink">{formatEuro(v.value)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="w-full text-center text-xs text-ink-soft font-medium">
            Nessun capitale accantonato presente nel foglio Google Sheets
          </div>
        )}
      </div>
    </div>
  );
}
