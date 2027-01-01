import React, { useState } from 'react';
import { Wallet } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { formatEuro, formatPercent } from '../../utils/format';
import BarreCategorie from '../BarreCategorie';
import { shadeHex } from '../../utils/colori';
import type { ContoPatrimonio } from '../../data/mockData';
import Segmentato from '../Segmentato';
import StatoVuoto from '../StatoVuoto';

// Torta doppia "Suddivisione Capitale", come quella delle Uscite: un
// interruttore sceglie cosa sta dentro (anello spesso, con la lista), le
// tipologie o i conti. Fuori: per tipologia, i conti di ognuna negli stessi
// angoli; per conto, le tre tipologie in totale (angoli indipendenti dai conti).
// Ogni conto ha un colore suo, diverso da quelli delle tipologie.

const TIPI = [
  { nome: 'Disponibile', campo: 'capitaleDisponibile', colore: '#10b981' },
  { nome: 'Investito', campo: 'capitaleInvestito', colore: '#0ea5e9' },
  { nome: 'Accantonato', campo: 'capitaleImpegnato', colore: '#f59e0b' },
] as const;

/** Colori dei conti, dal più grande: lontani da verde, azzurro e giallo, che sono le tipologie. */
const COLORI_CONTI = ['#8b5cf6', '#ec4899', '#ef4444', '#94a3b8', '#4f46e5', '#fda4af', '#9f1239', '#c4b5fd', '#64748b', '#f5d0fe'];

type Livello = 'tipologia' | 'conto';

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

interface PatrimonioCapitalSplitCardProps {
  totalDisponibile: number;
  totalInvestito: number;
  totalImpegnato: number;
  localConti: ContoPatrimonio[];
}

export default function PatrimonioCapitalSplitCard({
  totalDisponibile,
  totalInvestito,
  totalImpegnato,
  localConti
}: PatrimonioCapitalSplitCardProps) {
  const [livello, setLivello] = useState<Livello>('tipologia');
  const [scelta, setScelta] = useState<string | null>(null);
  const perTipo = livello === 'tipologia';

  // Le voci a 0 si filtrano: niente fette vuote.
  const totali = [totalDisponibile, totalInvestito, totalImpegnato];
  const tipi = TIPI.map((t, i) => ({ name: t.nome, campo: t.campo, value: totali[i], color: t.colore }))
    .filter(t => t.value > 0);
  const conti = localConti
    .map(c => ({ name: c.categoria, conto: c, value: TIPI.reduce((s, t) => s + Math.max(c[t.campo], 0), 0) }))
    .filter(c => c.value > 0)
    .sort((a, b) => b.value - a.value)
    .map((c, i) => ({ ...c, color: COLORI_CONTI[i % COLORI_CONTI.length] }));

  const interno: { name: string; value: number; color: string }[] = perTipo ? tipi : conti;
  // Anello esterno. Per tipologia: ogni fetta divisa nei suoi conti, nelle tonalità del suo colore.
  // Per conto: tre zone, il totale di ogni tipologia. `di` sono le fette interne a cui si riferisce.
  const esterno: { name: string; di: string[]; value: number; color: string }[] = perTipo
    ? tipi.flatMap(t => conti.filter(c => c.conto[t.campo] > 0).map((c, i, tutti) => (
        { name: `${c.name} · ${t.name}`, di: [t.name], value: c.conto[t.campo], color: shadeHex(t.color, i / tutti.length * 0.7) })))
    : tipi.map(t => ({ name: t.name, di: conti.filter(c => c.conto[t.campo] > 0).map(c => c.name), value: t.value, color: t.color }));
  const totale = interno.reduce((s, v) => s + v.value, 0);
  const attenua = (...nomi: string[]) => (scelta === null || nomi.includes(scelta) ? 1 : 0.35);
  const tocca = (nome: string) => setScelta(s => (s === nome ? null : nome));

  return (
    <div className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md flex flex-col">
      <div className="flex flex-col max-md:flex-row max-md:items-start max-md:justify-between sm:flex-row sm:items-start sm:justify-between gap-2 sm:min-h-[4.5rem] border-b border-hairline pb-4">
        <div className="flex items-center gap-2 min-w-0">
          <Wallet className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <h2 className="font-bold text-ink font-display text-base leading-snug">Suddivisione</h2>
            <p className="text-xs text-ink-soft mt-0.5">{perTipo ? 'Capitale per tipologia' : 'Capitale per conto'}</p>
          </div>
        </div>
        <Segmentato menu accento="amber" etichetta="Cosa mostrare dentro" attiva={livello} onChange={l => { setLivello(l); setScelta(null); }}
          voci={[['tipologia', 'Tipologia'], ['conto', 'Conto']]} />
      </div>

      {interno.length === 0 ? (
        <StatoVuoto>Nel foglio Google non c'è ancora nessun capitale.</StatoVuoto>
      ) : (
        <>
          <BarreCategorie className="md:hidden mt-4 -mx-3" voci={interno.map(v => ({ nome: v.name, valore: v.value, colore: v.color }))}
            selezionata={scelta ?? undefined} onSelect={tocca} classeSelezionata="bg-amber-500/10" />

          <div className="hidden md:block h-56 mt-4 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip wrapperStyle={{ zIndex: 50 }} content={renderPieTooltip} />
                <Pie data={esterno} cx="50%" cy="50%" innerRadius="88%" outerRadius="95%" paddingAngle={1} stroke="none" dataKey="value" isAnimationActive={false}>
                  {esterno.map(e => <Cell key={e.name} fill={e.color} opacity={attenua(...e.di)} />)}
                </Pie>
                <Pie data={interno} cx="50%" cy="50%" innerRadius="55%" outerRadius="85%" paddingAngle={0} stroke="none" dataKey="value" isAnimationActive={false}>
                  {interno.map(e => (
                    <Cell key={e.name} fill={e.color} opacity={attenua(e.name)} style={{ cursor: 'pointer', outline: 'none' }} onClick={() => tocca(e.name)} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
              <span className="text-3xs text-ink-soft font-bold block uppercase tracking-wider">Complessivo</span>
              <span className="text-sm font-black font-display text-ink">{formatEuro(totale)}</span>
            </div>
          </div>

          <ul className="hidden md:block mt-3 space-y-1 max-h-60 overflow-y-auto pr-1">
            {interno.map(v => (
              <li key={v.name}>
                <button type="button" onClick={() => tocca(v.name)} aria-pressed={scelta === v.name}
                  className={`w-full flex items-center gap-2 text-xs p-1.5 rounded-lg cursor-pointer ${scelta === v.name ? 'bg-amber-500/10' : 'hover:bg-canvas dark:hover:bg-[rgb(255_255_255/0.05)]'}`}>
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: v.color }} />
                  <span className="font-semibold text-ink-soft min-w-0 flex-1 text-left">{v.name}</span>
                  <span className="text-ink-soft whitespace-nowrap">{formatPercent((v.value / totale) * 100)}</span>
                  <span className="font-bold text-ink whitespace-nowrap">{formatEuro(v.value)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
