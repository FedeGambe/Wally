import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { RigaApribile, Titolo } from '../telefono/comuni';
import { Pallino } from '../telefono/investimenti';
import { formatEuro, formatPercent } from '../../utils/format';
import { notaFette } from '../../utils/rendimenti';

/**
 * Torta con sotto i tre tipi: toccandone uno (o una fetta) si aprono i suoi strumenti.
 * Su telefono e, nel Cruscotto da computer, quando la card è troppo stretta per l'elenco di fianco.
 * `totale`: somma delle fette, base delle percentuali; `versato`: il versato vero, al centro.
 */
export default function DoveHaiInvestito({ macroData, detailData, totale, versato }: { macroData: any[]; detailData: any[]; totale: number; versato: number }) {
  const [tipo, setTipo] = useState('');
  const quota = (v: number) => (totale > 0 ? formatPercent(v / totale * 100) : '');
  const scegliTipo = (t: string) => setTipo(x => (x === t ? '' : t));
  const alCentro = tipo ? macroData.find((m: any) => m.name === tipo)?.value ?? 0 : versato;
  const nota = notaFette(totale, versato);

  return (
    <>
      <Titolo>Dove hai investito</Titolo>
      <p className="mt-0.5 text-xs text-ink-soft">Dentro i tipi, fuori i singoli strumenti. Tocca una fetta per vederli.</p>
      <div className="relative h-62 mt-3 shrink-0">
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-xs font-semibold text-ink-soft">{tipo || 'Versato'}</span>
          <span className="mt-0.5 text-base font-bold font-display tabular-nums text-ink">{formatEuro(alCentro)}</span>
        </div>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            {([[macroData, 64, 86, 'name'], [detailData, 91, 115, 'tipo']] as const).map(([fette, dentro, fuori, campo]) => (
              <Pie key={campo} data={fette as any[]} dataKey="value" innerRadius={dentro} outerRadius={fuori} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}
                onClick={(f: any) => scegliTipo((f.payload ?? f)[campo])}>
                {(fette as any[]).map((f, i) => <Cell key={i} fill={f.color} opacity={!tipo || f[campo] === tipo ? 1 : 0.25} className="cursor-pointer outline-hidden" />)}
              </Pie>
            ))}
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-2 min-h-0 overflow-y-auto divide-y divide-hairline dark:divide-white/10">
        {macroData.map((m: any) => (
          <li key={m.name}>
            <RigaApribile aperta={tipo === m.name} onApri={() => scegliTipo(m.name)}
              importo={<span className="max-[374px]:text-xs">{formatEuro(m.value)} <span className="ml-1 text-xs font-medium text-ink-soft">{quota(m.value)}</span></span>}>
              <span className="flex items-center gap-2 max-[374px]:gap-1.5 min-w-0 flex-1 max-[374px]:text-xs text-sm font-semibold text-ink"><Pallino colore={m.color} />{m.name}</span>
            </RigaApribile>
            {tipo === m.name && (
              <ul className="pb-3 pl-4 space-y-2">
                {detailData.filter((s: any) => s.tipo === m.name).map((s: any) => (
                  <li key={s.name} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 text-ink">{s.name}</span>
                    <span className="shrink-0 font-semibold text-ink tabular-nums">{formatEuro(s.value)} <span className="ml-1 text-xs font-medium text-ink-soft">{quota(s.value)}</span></span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {nota && <p className="mt-2 text-xs text-ink-soft">{nota}</p>}
    </>
  );
}
