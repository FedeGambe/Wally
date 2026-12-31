import React, { useState } from 'react';
import { Banknote, Briefcase, Percent } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import StatoVuoto from '../StatoVuoto';
import type { useEntrateData } from '../../hooks/useEntrateData';
import { formatEuro } from '../../utils/format';
import { aMese } from '../../utils/date';
import { eInteresse, nomeConto } from '../../utils/interessi';
import { CARD_TELEFONO, CifraEroe, CifreEroe, ColonneMesi, EROE, RigaApribile, RigaMovimento, Titolo, Variazione } from './comuni';

/** Scheda del mese di Entrate, solo su telefono. */
export default function EntrateMeseTelefono({ e, onMese, onAggiungi }: {
  e: ReturnType<typeof useEntrateData>; onMese: (mese: string, anno: number) => void; onAggiungi: () => void;
}) {
  const [aperti, setAperti] = useState(false);
  const { selectedRecord: r, prevRecord: p } = e;
  const totale = r?.entrate || 0;
  const differenza = totale - (p?.entrate || 0);
  const righe = [...e.activeMonthEntries].sort((a, b) => b.importo - a.importo);
  // Più interessi (uno per conto) stanno in una riga sola che si apre.
  const interessi = righe.filter(eInteresse);
  const raggruppa = interessi.length > 1;
  const singole = raggruppa ? righe.filter(x => !eInteresse(x)) : righe;
  const icona = (x: (typeof righe)[number]) => {
    const Icona = eInteresse(x) ? Percent : /stipendio/i.test(x.categoria || '') ? Briefcase : Banknote;
    return <Icona className="w-4 h-4" />;
  };

  return (
    <div className="space-y-4">
      <section className={`rounded-3xl border p-5 text-left text-white light:text-ink ${EROE.entrate}`}>
        <h2 className="text-base font-bold font-display">Entrato {aMese(r?.meseDisplay ?? '')}</h2>
        <CifraEroe valore={totale} />
        {!!p?.entrate && (
          <p className="mt-2.5 text-sm">
            <strong className="tabular-nums">{formatEuro(Math.abs(differenza))}</strong> {differenza >= 0 ? 'più' : 'meno'} di {p.meseDisplay.toLowerCase()}{' '}
            <Variazione ora={totale} prima={p.entrate} suBene />
          </p>
        )}
        <CifreEroe voci={[
          [`Nel ${r?.anno}`, <EuroAmount value={e.totalIncomeForSelectedYear} />],
          ['Media al mese', <EuroAmount value={e.avgMonthlyIncome} />],
        ]} />
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo>Da dove arrivano</Titolo>
        {righe.length === 0 ? (
          <StatoVuoto azione={{ testo: 'Aggiungi entrata', onClick: onAggiungi }}>
            {totale > 0 ? "C'è solo il totale del mese, senza i singoli movimenti." : "In questo mese non c'è ancora nessuna entrata."}
          </StatoVuoto>
        ) : (
          <div className="mt-2 divide-y divide-hairline dark:divide-white/10">
            {singole.map((x, i) => (
              <RigaMovimento key={x.id || i} icona={icona(x)} titolo={x.categoria || 'Altro'} sotto={x.conto} importo={x.importo} segno="+" />
            ))}
            {raggruppa && (
              <div>
                <RigaApribile aperta={aperti} onApri={() => setAperti(a => !a)} importo={`+${formatEuro(interessi.reduce((s, x) => s + x.importo, 0))}`}>
                  <span aria-hidden="true" className="w-9 h-9 rounded-xl bg-canvas dark:bg-white/5 text-ink-soft flex items-center justify-center shrink-0"><Percent className="w-4 h-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">Interessi</span>
                    <span className="block text-xs text-ink-soft">{interessi.length} accrediti</span>
                  </span>
                </RigaApribile>
                {aperti && <div className="pl-12">{interessi.map((x, i) => <RigaMovimento key={x.id || i} titolo={nomeConto(x.conto)} importo={x.importo} segno="+" />)}</div>}
              </div>
            )}
          </div>
        )}
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo>Ultimi 6 mesi</Titolo>
        <ColonneMesi mesi={e.chartData.slice(-6).map(m => ({ chiave: m.uniqueKey, mese: m.meseDisplay, anno: m.anno, valori: [m.entrate] }))}
          colori={['#10b981']} scelto={`${r?.meseDisplay} ${r?.anno}`} onScegli={onMese} />
      </section>
    </div>
  );
}
