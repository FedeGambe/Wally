import React, { useMemo } from 'react';
import { PieChart as PieIcon } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import BarreCategorie from '../BarreCategorie';
import { formatEuro, formatPercent } from '../../utils/format';
import { shadeHex } from '../../utils/colori';

interface Props {
  entrate: { categoria?: string; conto?: string; importo: number }[];
  colors: string[];
  subtitle: string;
  selectedCategoria: string;
  onSelectCategoria: (nome: string) => void;
  selectedConto: string;
  onSelectConto: (nome: string) => void;
}

const tooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div style={{ background: '#1e293b', borderRadius: 12, color: '#fff', fontSize: 12, padding: '8px 12px' }}>
      <div className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.payload.color }} />
        <span><strong>{p.name}</strong>: {formatEuro(Number(p.value))}</span>
      </div>
    </div>
  );
};

/**
 * Torta doppia delle entrate del periodo: dentro le tipologie (categorie), fuori,
 * in un anello sottile, i canali di accredito (conti) di ognuna, sullo stesso
 * angolo e in tonalità più chiare del colore della categoria. Toccare una
 * categoria o un conto lo sceglie come filtro dell'analisi.
 */
export default function EntrateCategorieCard({ entrate, colors, subtitle, selectedCategoria, onSelectCategoria, selectedConto, onSelectConto }: Props) {
  const { categorie, conti, totale } = useMemo(() => {
    const perCat = new Map<string, Map<string, number>>();
    entrate.forEach(e => {
      const c = e.categoria || 'Altro';
      const k = e.conto || 'Altro';
      const m = perCat.get(c) ?? new Map<string, number>();
      m.set(k, (m.get(k) ?? 0) + (Number(e.importo) || 0));
      perCat.set(c, m);
    });
    const righe = [...perCat.entries()]
      .map(([nome, m]) => ({ nome, conti: [...m.entries()].sort((a, b) => b[1] - a[1]), value: [...m.values()].reduce((s, v) => s + v, 0) }))
      .filter(r => r.value > 0)
      .sort((a, b) => b.value - a.value)
      .map((r, i) => ({ ...r, color: colors[i % colors.length] }));
    return {
      categorie: righe.map(r => ({ name: r.nome, value: r.value, color: r.color })),
      conti: righe.flatMap(r => r.conti.map(([nome, value], i) => ({ name: nome, categoria: r.nome, value, color: shadeHex(r.color, i / Math.max(r.conti.length, 1) * 0.7) }))),
      totale: righe.reduce((s, r) => s + r.value, 0),
    };
  }, [entrate, colors]);

  const toggleCat = (n: string) => onSelectCategoria(selectedCategoria === n ? 'Tutte' : n);
  const toggleConto = (n: string) => onSelectConto(selectedConto === n ? 'Tutte' : n);
  const opCat = (n: string) => (selectedCategoria === 'Tutte' || selectedCategoria === n ? 1 : 0.35);
  const opConto = (n: string, cat: string) => (selectedConto !== 'Tutte' ? (selectedConto === n ? 1 : 0.35) : opCat(cat));

  return (
    <section className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md">
      <h2 className="font-bold text-ink font-display text-base flex items-center gap-2">
        <PieIcon className="w-5 h-5 text-emerald-600 shrink-0" />
        Per tipologia e conto di accredito
      </h2>
      <p className="text-xs text-ink-soft mt-1">{subtitle}</p>

      {categorie.length === 0 ? (
        <p className="text-xs text-ink-soft mt-6">Nessuna entrata nel periodo.</p>
      ) : (
        <>
          <BarreCategorie className="md:hidden mt-4 -mx-3" voci={categorie.map(c => ({ nome: c.name, valore: c.value, colore: c.color }))}
            selezionata={selectedCategoria} onSelect={toggleCat} classeSelezionata="bg-emerald-500/10" />

          <div className="hidden md:flex items-center justify-around gap-6 mt-6">
            <div className="h-60 w-60 shrink-0 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip wrapperStyle={{ zIndex: 50 }} content={tooltip} />
                  <Pie data={conti} cx="50%" cy="50%" innerRadius="88%" outerRadius="95%" paddingAngle={1} stroke="none" dataKey="value" isAnimationActive={false}>
                    {conti.map((e, i) => (
                      <Cell key={i} fill={e.color} opacity={opConto(e.name, e.categoria)} style={{ cursor: 'pointer', outline: 'none' }} onClick={() => toggleConto(e.name)} />
                    ))}
                  </Pie>
                  <Pie data={categorie} cx="50%" cy="50%" innerRadius="55%" outerRadius="85%" paddingAngle={0} stroke="none" dataKey="value" isAnimationActive={false}>
                    {categorie.map(e => (
                      <Cell key={e.name} fill={e.color} opacity={opCat(e.name)} style={{ cursor: 'pointer', outline: 'none' }} onClick={() => toggleCat(e.name)} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                <span className="text-3xs text-ink-soft font-bold block uppercase tracking-wider">Entrate</span>
                <span className="text-sm font-black font-display text-emerald-600">{formatEuro(totale)}</span>
              </div>
            </div>

            <div className="flex-1 min-w-0 max-w-md space-y-3 max-h-60 overflow-y-auto pr-1">
              {categorie.map(c => {
                const suoi = conti.filter(k => k.categoria === c.name);
                return (
                  <div key={c.name}>
                    <button type="button" onClick={() => toggleCat(c.name)} aria-pressed={selectedCategoria === c.name}
                      className={`w-full flex items-center gap-2 text-xs p-1 rounded-lg cursor-pointer ${selectedCategoria === c.name ? 'bg-emerald-500/10' : 'hover:bg-canvas dark:hover:bg-[rgb(255_255_255/0.05)]'}`}>
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                      <span className="font-bold text-ink truncate flex-1 text-left">{c.name}</span>
                      <span className="text-ink-soft">{formatPercent((c.value / totale) * 100)}</span>
                      <span className="font-bold text-ink">{formatEuro(c.value)}</span>
                    </button>
                    {suoi.map(k => (
                      <button key={k.name} type="button" onClick={() => toggleConto(k.name)} aria-pressed={selectedConto === k.name}
                        className={`w-full flex items-center gap-2 text-2xs py-0.5 pl-6 pr-1 rounded-lg cursor-pointer ${selectedConto === k.name ? 'bg-emerald-500/10' : 'hover:bg-canvas dark:hover:bg-[rgb(255_255_255/0.05)]'}`}>
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: k.color }} />
                        <span className="text-ink-soft truncate flex-1 text-left">{k.name}</span>
                        <span className="text-ink-soft">{formatEuro(k.value)}</span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
