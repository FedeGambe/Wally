import { toMeseCompatto } from '../../utils/date';
import { formatEuro } from '../../utils/format';
import type { MovimentoCategoria } from '../../utils/accantonato';

const th = 'py-3 px-3 text-right';
const td = 'py-3 px-3 text-right font-mono';
const conSegno = (v: number) => `${v > 0 ? '+' : ''}${formatEuro(v)}`;

/** Una riga per categoria: quanto c'è, quanto è cambiato, quanto si è messo e usato in 12 mesi. Colori neutri: usare un accantonamento non è una perdita. */
export default function AccantonatoCategorie({ righe, colori, mese }: { righe: MovimentoCategoria[]; colori: Record<string, string>; mese: string }) {
  if (righe.length === 0) return null;
  const somma = (f: (r: MovimentoCategoria) => number) => formatEuro(righe.reduce((s, r) => s + f(r), 0));
  return (
    <section className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left">
      <h2 className="font-bold text-ink font-display text-base leading-snug">Categoria per categoria</h2>
      <p className="text-xs text-ink-soft mt-0.5 mb-3">Dai saldi di fine mese: se nello stesso mese metti e usi, conta la differenza</p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs whitespace-nowrap border-collapse">
          <thead>
            <tr className="border-b border-hairline dark:border-white/10 text-2xs font-bold text-ink-soft">
              <th scope="col" className="py-3 px-3 text-left">Categoria</th>
              <th scope="col" className={th}>Da parte</th>
              <th scope="col" className={th}>A {toMeseCompatto(mese)}</th>
              <th scope="col" className={th}>Messi in 12 mesi</th>
              <th scope="col" className={th}>Usati in 12 mesi</th>
              <th scope="col" className={th}>Ultimo uso</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline dark:divide-white/10">
            {righe.map(r => (
              <tr key={r.nome} className="hover:bg-canvas/60 dark:hover:bg-white/5">
                <th scope="row" className="py-3 px-3 text-left font-semibold text-ink">
                  <span className="inline-flex items-center gap-2"><span aria-hidden className="w-2 h-2 rounded-full" style={{ backgroundColor: colori[r.nome] }} />{r.nome}</span>
                </th>
                <td className={`${td} font-bold text-ink`}>{formatEuro(r.saldo)}</td>
                <td className={td}>{r.ultimoMese === null ? '—' : conSegno(r.ultimoMese)}</td>
                <td className={td}>{formatEuro(r.messi)}</td>
                <td className={td}>{formatEuro(r.usati)}</td>
                <td className="py-3 px-3 text-right">{r.ultimoUso ? toMeseCompatto(r.ultimoUso) : 'mai'}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-hairline dark:border-white/20 font-bold text-ink">
              <th scope="row" className="py-3 px-3 text-left">In tutto</th>
              <td className={td}>{somma(r => r.saldo)}</td>
              <td className={td}>{conSegno(righe.reduce((s, r) => s + (r.ultimoMese ?? 0), 0))}</td>
              <td className={td}>{somma(r => r.messi)}</td>
              <td className={td}>{somma(r => r.usati)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
