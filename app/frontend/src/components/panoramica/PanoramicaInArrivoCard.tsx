import React, { useMemo } from 'react';
import { useFinanceData } from '../../context/FinanceDataContext';
import { useDatiBase } from '../../hooks/useDatiBase';
import { speseInArrivo } from '../../utils/speseFisse';
import { MESI_ITALIANI } from '../../utils/date';
import { formatEuro } from '../../utils/format';

const GIORNI = 30;
const RIGHE = 3;

/**
 * Card "In arrivo" della Home, solo su telefono: le spese fisse (preset di Uscite
 * Ricorrenti) non ancora registrate da qui a 30 giorni, quindi anche quelle del mese
 * dopo. Una con la data già passata resta in cima come "da registrare".
 */
export default function PanoramicaInArrivoCard() {
  const { data } = useFinanceData();
  const { presetUscite } = useDatiBase();
  const giornoDiOggi = new Date().toDateString();
  const spese = useMemo(() => speseInArrivo(presetUscite, data.uscite, new Date(giornoDiOggi), GIORNI), [presetUscite, data.uscite, giornoDiOggi]);
  if (spese.length === 0) return null;

  const oggi = new Date(giornoDiOggi);
  const somma = (lista: typeof spese) => lista.reduce((s, r) => s + r.preset.importo, 0);
  const resto = spese.slice(RIGHE);
  const mesePagato = !spese.some(s => s.data.getMonth() === oggi.getMonth() && s.data.getFullYear() === oggi.getFullYear());

  return (
    <section className="bg-white border border-hairline rounded-3xl shadow-sm p-5 text-left">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold font-display text-ink">In arrivo</h2>
        <span className="text-base font-bold font-display tabular-nums text-ink">{formatEuro(somma(spese))}</span>
      </div>
      <p className="mt-1 text-xs text-ink-soft">
        Spese fisse nei prossimi {GIORNI} giorni.
        {mesePagato && ` Quelle di ${MESI_ITALIANI[oggi.getMonth()].toLowerCase()} sono già registrate.`}
      </p>
      <ul className="mt-3">
        {spese.slice(0, RIGHE).map(({ preset, data: giorno }) => (
          <li key={`${preset.id}-${giorno.getTime()}`} className="flex items-center gap-3 py-2.5 border-t border-hairline">
            <span className="w-9 shrink-0 text-center text-ink">
              <span className="block text-base font-bold font-display leading-none">{giorno.getDate()}</span>
              <span className="block mt-0.5 text-2xs text-ink-soft">{MESI_ITALIANI[giorno.getMonth()].slice(0, 3).toLowerCase()}</span>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block truncate text-sm font-semibold text-ink">{preset.nome}</span>
              <span className="block truncate text-xs text-ink-soft">
                {giorno < oggi ? <span className="font-semibold text-warn">Da registrare</span> : preset.conto}
              </span>
            </span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">{formatEuro(preset.importo)}</span>
          </li>
        ))}
      </ul>
      {resto.length > 0 && (
        <p className="pt-2.5 border-t border-hairline text-xs text-ink-soft">
          {resto.length === 1 ? "E un'altra da" : `E altre ${resto.length} per`} {formatEuro(somma(resto))}
        </p>
      )}
    </section>
  );
}
