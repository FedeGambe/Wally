import { Area, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Legenda, Suggerimento } from '../grafici/struttura';
import { euroAsse } from '../previsioni/comune';
import { formatEuro } from '../../utils/format';
import { toMeseCompatto } from '../../utils/date';

interface Props {
  dati: ({ uniqueKey: string } & Record<string, number | string>)[];
  serie: { chiave: string; nome: string; colore: string }[];
}

/** Soldi sui conti impegnati mese per mese, un'area impilata per categoria. */
export default function PatrimonioAccantonatoChart({ dati, serie }: Props) {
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
          {serie.length > 1 && <Legenda className="mb-3" voci={serie} />}
          <Grafico className="flex-1 min-h-72" data={dati}>
            <CartesianGrid {...GRIGLIA} />
            <XAxis {...ASSE_X} dataKey="uniqueKey" tickFormatter={toMeseCompatto} minTickGap={24} />
            <YAxis {...ASSE_Y} tickFormatter={euroAsse} width={56} />
            <Tooltip content={({ active, payload }: any) => {
              if (!active || !payload?.length) return null;
              const punto = payload[0].payload;
              const righe = serie.filter(s => punto[s.chiave]).map(s => ({ nome: s.nome, valore: formatEuro(punto[s.chiave]), colore: s.colore }));
              if (serie.length > 1) righe.push({ nome: 'Totale', valore: formatEuro(serie.reduce((t, s) => t + (punto[s.chiave] || 0), 0)), colore: '#fff' });
              return <Suggerimento titolo={punto.uniqueKey} righe={righe} />;
            }} />
            {serie.map(s => (
              <Area key={s.chiave} type="monotone" stackId="accantonato" dataKey={s.chiave} stroke={s.colore} strokeWidth={1.5} fill={s.colore} fillOpacity={0.25} dot={false} />
            ))}
          </Grafico>
        </>
      ) : (
        <p className="flex-1 flex items-center justify-center min-h-40 text-xs text-ink-soft">Nessuno storico dell'accantonato.</p>
      )}
    </div>
  );
}
