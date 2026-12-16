import React from 'react';
import { useFinanceData } from '../../context/FinanceDataContext';
import EuroAmount from '../EuroAmount';
import { formatEuro, formatPercent } from '../../utils/format';

/** Spese totali, primarie e secondarie dell'anno (dal foglio Risparmio), accanto all'andamento. */
export default function UsciteResocontoAnno({ anno }: { anno: number }) {
  const { data } = useFinanceData();
  // Solo i mesi con spese: quelli ancora vuoti non devono abbassare la media.
  const mesi = data.risparmio.filter(r => r.anno === anno && Number(r.speseTotali) > 0);
  const somma = (k: 'entrate' | 'speseTotali' | 'spesePrimarie' | 'speseSecondarie') =>
    mesi.reduce((s, r) => s + (Number(r[k]) || 0), 0);
  const entrate = somma('entrate');
  const voci = [
    { nome: 'Spese totali', valore: somma('speseTotali'), colore: 'bg-orange-600' },
    { nome: 'Primarie', valore: somma('spesePrimarie'), colore: 'bg-orange-700' },
    { nome: 'Secondarie', valore: somma('speseSecondarie'), colore: 'bg-orange-400' },
  ];

  return (
    <div className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left flex flex-col transition-all duration-300 hover:shadow-md">
      <h2 className="font-bold text-ink font-display text-base">Resoconto {anno}</h2>
      <p className="text-xs text-ink-soft mt-1">
        {mesi.length === 0 ? 'Nessuna spesa registrata.' : `${mesi.length} ${mesi.length === 1 ? 'mese' : 'mesi'} con spese.`}
      </p>
      <dl className="flex-1 flex flex-col justify-evenly gap-4 mt-4">
        {voci.map(v => (
          <div key={v.nome} className="border-t border-hairline pt-4">
            <dt className="flex items-center gap-2 text-2xs font-bold uppercase tracking-wider text-ink-soft">
              <span className={`w-2 h-2 rounded-full ${v.colore}`} />
              {v.nome}
            </dt>
            <dd className="text-2xl font-extrabold font-display text-ink mt-1"><EuroAmount value={v.valore} /></dd>
            <dd className="text-xs text-ink-soft mt-1">
              {formatEuro(mesi.length ? v.valore / mesi.length : 0)} al mese
              {entrate > 0 && ` · ${formatPercent((v.valore / entrate) * 100)} delle entrate`}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
