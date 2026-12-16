import React, { useEffect, useMemo, useState } from 'react';
import { PieChart as PieIcon } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import BarreCategorie from '../BarreCategorie';
import { formatEuro, formatPercent } from '../../utils/format';
import { shadeHex } from '../../utils/colori';
import { iconPerMacroCategoria } from '../../data/mockData';

interface Props {
  transazioni: { macroCategoria?: string; categoria?: string; importo: number; icon?: string }[];
  colors: string[];
  selectedMacro: string;
  onSelectMacro: (nome: string) => void;
  selectedMicro: string;
  onSelectMicro: (nome: string) => void;
  /** Analisi periodo: toccare una macro apre le sue micro, e la torta mostra solo
   * quella macro; il bottone "macro" torna a tutte. */
  approfondisci?: boolean;
  /** Livello imposto da fuori (il bottone Tipologia/Categoria dell'andamento);
   * cambia la torta quando cambia, poi i bottoni della card restano liberi. */
  livelloDaFuori?: Livello;
}

type Livello = 'macro' | 'micro';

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
 * Torta doppia delle uscite del mese, come "Suddivisione Capitale" di Patrimonio.
 * Un interruttore sceglie cosa sta dentro (anello spesso, con la lista): le macro
 * categorie, con fuori le micro di ognuna, oppure le micro con fuori le macro.
 * Gli anelli hanno lo stesso ordine e gli stessi angoli; le micro sono tonalità
 * più chiare del colore della loro macro. Toccare una voce la sceglie come filtro
 * (grafico a 12 mesi e archivio la seguono).
 */
export default function UsciteCategorieCard({ transazioni, colors, selectedMacro, onSelectMacro, selectedMicro, onSelectMicro, approfondisci, livelloDaFuori }: Props) {
  const [livello, setLivello] = useState<Livello>('macro');
  useEffect(() => { if (livelloDaFuori) setLivello(livelloDaFuori); }, [livelloDaFuori]);
  const { macro, micro, totale } = useMemo(() => {
    const perMacro = new Map<string, Map<string, number>>();
    const emoji = new Map<string, string>();
    transazioni.forEach(t => {
      const m = t.macroCategoria || 'Altro';
      if (!emoji.has(m)) emoji.set(m, t.icon || iconPerMacroCategoria(m));
      const c = t.categoria || 'Altro';
      const mappa = perMacro.get(m) ?? new Map<string, number>();
      mappa.set(c, (mappa.get(c) ?? 0) + (Number(t.importo) || 0));
      perMacro.set(m, mappa);
    });
    const righe = [...perMacro.entries()]
      .map(([nome, mappa]) => ({ nome, micro: [...mappa.entries()].sort((a, b) => b[1] - a[1]), value: [...mappa.values()].reduce((s, v) => s + v, 0) }))
      .filter(r => r.value > 0)
      .sort((a, b) => b.value - a.value)
      .map((r, i) => ({ ...r, color: colors[i % colors.length], emoji: emoji.get(r.nome) ?? '💸' }));
    return {
      macro: righe.map(r => ({ name: r.nome, value: r.value, color: r.color, emoji: r.emoji })),
      micro: righe.flatMap(r => r.micro.map(([nome, value], i) => ({ name: nome, macro: r.nome, emoji: r.emoji, value, color: shadeHex(r.color, i / Math.max(r.micro.length, 1) * 0.7) }))),
      totale: righe.reduce((s, r) => s + r.value, 0),
    };
  }, [transazioni, colors]);

  const dentroMacro = livello === 'macro';
  // Voce scelta: una macro (se ne è stata scelta una) o una micro.
  const toggleMacro = (nome: string) => {
    if (!approfondisci) return onSelectMacro(selectedMacro === nome ? 'Tutte' : nome);
    onSelectMacro(nome);
    setLivello('micro');
  };
  const scegliLivello = (l: Livello) => {
    setLivello(l);
    if (approfondisci && l === 'macro' && selectedMacro !== 'Tutte') onSelectMacro('Tutte');
  };
  // Dentro una macro (approfondisci) i due anelli mostrano solo quella.
  const sola = approfondisci && !dentroMacro && selectedMacro !== 'Tutte' ? selectedMacro : null;
  const toggleMicro = (nome: string) => onSelectMicro(selectedMicro === nome ? 'Tutte' : nome);
  const attenuaMacro = (nome: string) => (selectedMacro === 'Tutte' || selectedMacro === nome ? 1 : 0.35);
  const attenuaMicro = (nome: string, macro: string) =>
    selectedMicro !== 'Tutte' ? (selectedMicro === nome ? 1 : 0.35) : attenuaMacro(macro);
  // Anello interno e lista = il livello scelto; anello esterno = l'altro.
  const interno = dentroMacro
    ? macro.map(m => ({ key: m.name, name: m.name, emoji: m.emoji, value: m.value, color: m.color, opacity: attenuaMacro(m.name), toggle: () => toggleMacro(m.name), scelta: selectedMacro === m.name }))
    : micro.filter(m => !sola || m.macro === sola).map(m => ({ key: `${m.macro}/${m.name}`, name: m.name, emoji: m.emoji, value: m.value, color: m.color, opacity: attenuaMicro(m.name, m.macro), toggle: () => toggleMicro(m.name), scelta: selectedMicro === m.name }));
  const esterno = dentroMacro
    ? micro.map(m => ({ name: `${m.name} · ${m.macro}`, value: m.value, color: m.color, opacity: attenuaMicro(m.name, m.macro) }))
    : macro.filter(m => !sola || m.name === sola).map(m => ({ name: m.name, value: m.value, color: m.color, opacity: attenuaMacro(m.name) }));
  const mostrato = sola ? interno.reduce((s, m) => s + m.value, 0) : totale;

  return (
    <section className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md flex flex-col">
      <h2 className="font-bold text-ink font-display text-base flex items-center gap-2">
        <PieIcon className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
        Uscite per categoria
      </h2>
      <div className="flex items-center justify-between gap-2 mt-1">
        {sola ? (
          <button type="button" onClick={() => scegliLivello('macro')} className="text-xs font-bold text-orange-700 dark:text-orange-300 hover:underline cursor-pointer text-left min-w-0 truncate">
            ← Tutte le macro <span className="font-medium text-ink-soft">· {sola}</span>
          </button>
        ) : (
          <p className="text-xs text-ink-soft">{dentroMacro ? 'Dentro le macro, fuori le micro.' : 'Dentro le micro, fuori le macro.'}</p>
        )}
        <div role="group" aria-label="Cosa mostrare dentro" className="flex bg-canvas p-0.5 rounded-lg gap-0.5 border border-hairline select-none shrink-0">
          {(['macro', 'micro'] as Livello[]).map(l => (
            <button key={l} type="button" onClick={() => scegliLivello(l)} aria-pressed={livello === l}
              className={`text-3xs px-2.5 py-1 font-extrabold rounded-md capitalize transition-all cursor-pointer ${livello === l ? 'bg-orange-600 text-white shadow-sm' : 'text-ink-soft hover:text-orange-600'}`}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {macro.length === 0 ? (
        <p className="text-xs text-ink-soft mt-6">Nessuna uscita {approfondisci ? 'nel periodo' : 'in questo mese'}.</p>
      ) : (
        <>
          <BarreCategorie className="md:hidden mt-4 -mx-3" voci={interno.map(m => ({ nome: m.name, valore: m.value, colore: m.color }))}
            selezionata={dentroMacro ? selectedMacro : selectedMicro} onSelect={dentroMacro ? toggleMacro : toggleMicro} classeSelezionata="bg-orange-500/10" />

          <div className={`hidden md:block ${approfondisci ? 'h-52' : 'h-48'} mt-4 relative`}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip wrapperStyle={{ zIndex: 50 }} content={tooltip} />
                <Pie data={esterno} cx="50%" cy="50%" innerRadius="88%" outerRadius="95%" paddingAngle={1} stroke="none" dataKey="value" isAnimationActive={false}>
                  {esterno.map((e, i) => <Cell key={i} fill={e.color} opacity={e.opacity} />)}
                </Pie>
                <Pie data={interno} cx="50%" cy="50%" innerRadius="55%" outerRadius="85%" paddingAngle={0} stroke="none" dataKey="value" isAnimationActive={false}>
                  {interno.map(e => (
                    <Cell key={e.key} fill={e.color} opacity={e.opacity} style={{ cursor: 'pointer', outline: 'none' }} onClick={e.toggle} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
              <span className="text-3xs text-ink-soft font-bold block uppercase tracking-wider">Uscite</span>
              <span className="text-sm font-black font-display text-orange-600">{formatEuro(mostrato)}</span>
            </div>
          </div>

          <ul className={`hidden md:block mt-3 space-y-1 ${approfondisci ? 'max-h-40' : 'max-h-28'} overflow-y-auto pr-1`}>
            {interno.map(m => (
              <li key={m.key}>
                <button type="button" onClick={m.toggle} aria-pressed={m.scelta}
                  className={`w-full flex items-center gap-2 text-xs p-1 rounded-lg cursor-pointer ${m.scelta ? 'bg-orange-500/10' : 'hover:bg-canvas dark:hover:bg-[rgb(255_255_255/0.05)]'}`}>
                  <span className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs leading-none" style={{ backgroundColor: m.color }} aria-hidden>{m.emoji}</span>
                  <span className="font-semibold text-ink-soft truncate flex-1 text-left">{m.name}</span>
                  <span className="text-ink-soft">{formatPercent((m.value / mostrato) * 100)}</span>
                  <span className="font-bold text-ink">{formatEuro(m.value)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
