import { useState } from 'react';
import { Area, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Suggerimento } from '../grafici/struttura';
import { euroAsse } from '../previsioni/comune';
import { formatEuro } from '../../utils/format';
import { toMeseCompatto } from '../../utils/date';
import StatoVuoto from '../StatoVuoto';

interface Props {
  dati: ({ uniqueKey: string } & Record<string, number | string>)[];
  serie: { chiave: string; nome: string; colore: string }[];
}

/** Soldi sui conti impegnati mese per mese, un'area impilata per categoria. */
export default function PatrimonioAccantonatoChart({ dati, serie }: Props) {
  // Di base tutte mostrate: la legenda le nasconde e le rimette.
  const [nascoste, setNascoste] = useState<string[]>([]);
  const accese = serie.filter(s => !nascoste.includes(s.chiave));
  return (
    <div className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left h-full flex flex-col">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-amber-500" />
        <div>
          <h2 className="font-bold text-ink font-display text-base leading-snug">Andamento dell'accantonato</h2>
          <p className="text-xs text-ink-soft mt-0.5">Quanto era messo da parte alla fine di ogni mese</p>
        </div>
      </div>
      {dati.length > 0 ? (
        <>
          <div role="group" aria-label="Categorie da mostrare" className="flex flex-wrap items-center justify-center gap-1 mb-3">
            {serie.map(v => (
              <button key={v.chiave} type="button" aria-pressed={!nascoste.includes(v.chiave)}
                onClick={() => setNascoste(n => (n.includes(v.chiave) ? n.filter(k => k !== v.chiave) : [...n, v.chiave]))}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-2xs font-semibold text-ink-soft hover:bg-canvas dark:hover:bg-[rgb(255_255_255/0.05)] cursor-pointer ${nascoste.includes(v.chiave) ? 'opacity-40 line-through' : ''}`}>
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: v.colore }} />
                {v.nome}
              </button>
            ))}
          </div>
          <Grafico className="flex-1 min-h-72 max-md:flex-none max-md:h-72" data={dati}>
            <CartesianGrid {...GRIGLIA} />
            <XAxis {...ASSE_X} dataKey="uniqueKey" tickFormatter={toMeseCompatto} minTickGap={24} />
            <YAxis {...ASSE_Y} tickFormatter={euroAsse} width={56} />
            <Tooltip content={({ active, payload }: any) => {
              if (!active || !payload?.length) return null;
              const punto = payload[0].payload;
              const righe = accese.filter(s => punto[s.chiave]).map(s => ({ nome: s.nome, valore: formatEuro(punto[s.chiave]), colore: s.colore }));
              if (accese.length > 1) righe.push({ nome: 'Totale', valore: formatEuro(accese.reduce((t, s) => t + (punto[s.chiave] || 0), 0)), colore: '#fff' });
              return <Suggerimento titolo={punto.uniqueKey} righe={righe} />;
            }} />
            {serie.map(s => (
              <Area key={s.chiave} type="monotone" stackId="accantonato" dataKey={s.chiave} hide={nascoste.includes(s.chiave)} stroke={s.colore} strokeWidth={1.5} fill={s.colore} fillOpacity={0.25} dot={false} />
            ))}
          </Grafico>
        </>
      ) : (
        <StatoVuoto className="flex-1 min-h-40">Non hai ancora accantonato niente.</StatoVuoto>
      )}
    </div>
  );
}
