import React, { useState } from 'react';
import { Check, Share2, X } from 'lucide-react';
import Modal from '../Modal';
import EuroAmount from '../EuroAmount';
import LogoWally from '../LogoWally';
import { formatEuro, formatPercent } from '../../utils/format';
import { condividiMese } from '../../utils/immagineMese';

/** Quota sulle entrate, soglia (in %) e margine in euro: positivo = soglia rispettata. */
interface VoceBudget {
  target: number;
  quota: number;
  deltaEuro: number;
}

interface RiepilogoMesePopupProps {
  onClose: (visto: boolean) => void;
  mese: string;
  anno: number;
  record: {
    entrate: number;
    spesePrimarie: number;
    speseSecondarie: number;
    investito: number;
    risparmioNetto: number;
  };
  budget: {
    targetSpeseTotali: number;
    quotaSpeseTotali: number;
    sopraBudget: boolean;
    deltaEuro: number;
    primarie: VoceBudget;
    secondarie: VoceBudget;
    investito: VoceBudget;
    risparmioOk: boolean;
    quotaRisparmio: number;
    targetRisparmio: number;
  };
  redistribuzione: {
    risparmio: number;
    investito: number;
    primarie: number;
  } | null;
}

/** Una voce del mese: importo, barra della quota sulle entrate con la tacca della soglia, distanza in euro. */
function RigaVoce({ label, value, voce, verso, scala }: {
  label: string;
  value: number;
  voce: VoceBudget;
  /** "sopra": di più è meglio (Investito); "sotto": di meno è meglio (Spese). */
  verso: 'sopra' | 'sotto';
  /** Quota % che riempie tutta la barra: la stessa per ogni riga, così le barre si confrontano. */
  scala: number;
}) {
  const ok = verso === 'sopra' ? voce.quota >= voce.target : voce.quota <= voce.target;
  const sopraSoglia = voce.quota > voce.target;
  return (
    <div className="py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-ink dark:text-slate-200">{label}</span>
        <span className="text-lg font-bold font-display tabular-nums text-ink dark:text-slate-100"><EuroAmount value={value} /></span>
      </div>
      <div aria-hidden="true" className="relative h-2 my-2 rounded-full bg-hairline dark:bg-white/10">
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.min(100, Math.max(0, voce.quota / scala * 100))}%`, backgroundColor: ok ? 'var(--anello-up)' : 'var(--anello-down)' }}
        />
        <span className="absolute -inset-y-1 w-0.5 -ml-px rounded-full bg-ink dark:bg-slate-100" style={{ left: `${voce.target / scala * 100}%` }} />
      </div>
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="text-ink-soft dark:text-slate-400">{formatPercent(voce.quota)}, soglia {formatPercent(voce.target, { minDecimals: 0 })}</span>
        <span className={`font-semibold tabular-nums ${ok ? 'text-up' : 'text-down'}`}>
          {formatEuro(Math.abs(voce.deltaEuro))} {sopraSoglia ? 'sopra' : 'sotto'}
        </span>
      </div>
    </div>
  );
}

/**
 * Popup "riepilogo mese precedente", mostrato solo nei primi 5 giorni del mese
 * (vedi computeRiepilogoPrecedente in App.tsx) finché l'utente non preme
 * "Ho visto, chiudi": solo allora viene salvato il flag che lo nasconde per
 * quel mese in sf_riepilogo_visto_<anno>-<meseIdx> (localStorage). Con la X
 * (o Esc, o un tocco fuori) ricompare alla prossima apertura.
 */
export default function RiepilogoMesePopup({ onClose, mese, anno, record, budget, redistribuzione }: RiepilogoMesePopupProps) {
  const [erroreImmagine, setErroreImmagine] = useState(false);

  const { primarie, secondarie, investito, risparmioOk } = budget;
  const scala = Math.max(1, ...[primarie, secondarie, investito].flatMap(v => [v.quota, v.target])) * 1.1;
  const mancante = record.entrate * budget.targetRisparmio / 100 - record.risparmioNetto;
  const EsitoIcon = budget.sopraBudget ? X : Check;

  return (
    <Modal
      isOpen={true}
      onClose={() => onClose(false)}
      title={`Riepilogo ${mese} ${anno}`}
      maxWidthClass="max-w-xl"
      blurBackdrop={true}
    >
      {/* Il risultato del mese: l'unico riquadro pieno. Teal in chiaro, notte in scuro; neutro se l'obiettivo è mancato. */}
      <div className={`relative isolate overflow-hidden flex items-center justify-between gap-4 p-5 rounded-2xl ${
        risparmioOk
          ? 'bg-accent-strong dark:bg-[#060a13] text-white'
          : 'bg-canvas dark:bg-white/5 border border-hairline dark:border-white/10 text-ink dark:text-slate-100'
      }`}>
        {/* Motivo "banconote" solo a destra del testo; in chiaro "screen" toglie il suo fondo notte e lascia le barre sul teal. */}
        {risparmioOk && (
          <img src="/icon/banconote-notte.svg" alt="" className="max-sm:hidden absolute inset-0 -z-10 w-full h-full object-cover object-right-bottom light:mix-blend-screen mask-[linear-gradient(90deg,transparent_60%,#000_96%)]" />
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold">{risparmioOk ? 'Obiettivo di risparmio raggiunto' : 'Obiettivo di risparmio mancato'}</p>
          <p className="text-4xl font-bold font-display tabular-nums leading-none my-2"><EuroAmount value={record.risparmioNetto} /></p>
          <p className={`text-xs ${risparmioOk ? 'text-white dark:text-slate-300' : 'text-ink-soft dark:text-slate-400'}`}>
            {formatPercent(budget.quotaRisparmio)} delle entrate, l'obiettivo era {formatPercent(budget.targetRisparmio, { minDecimals: 0 })}.
            {!risparmioOk && mancante > 0 && <span className="text-down font-semibold"> Mancano {formatEuro(mancante)}.</span>}
          </p>
        </div>
        {risparmioOk && <LogoWally animazione="crescita" className="h-14 w-auto shrink-0 sm:hidden" />}
      </div>

      {/* Esito delle spese (primarie + secondarie) rispetto alla soglia totale */}
      <div className="flex items-center gap-3 mt-5">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white dark:text-slate-950 ${budget.sopraBudget ? 'bg-down' : 'bg-up'}`}>
          <EsitoIcon className="w-5 h-5" strokeWidth={2.5} aria-hidden="true" />
        </div>
        <div>
          <p className={`text-base font-bold font-display ${budget.sopraBudget ? 'text-down' : 'text-up'}`}>
            {budget.sopraBudget ? 'Sopra budget' : 'Sotto budget'} di {formatEuro(Math.abs(budget.deltaEuro))}
          </p>
          <p className="text-xs text-ink-soft dark:text-slate-400">
            Hai speso il {formatPercent(budget.quotaSpeseTotali)} dei {formatEuro(record.entrate)} entrati, la soglia è {formatPercent(budget.targetSpeseTotali, { minDecimals: 0 })}.
          </p>
        </div>
      </div>

      <div className="mt-2 divide-y divide-hairline dark:divide-white/10">
        <RigaVoce label="Spese primarie" value={record.spesePrimarie} voce={primarie} verso="sotto" scala={scala} />
        <RigaVoce label="Spese secondarie" value={record.speseSecondarie} voce={secondarie} verso="sotto" scala={scala} />
        <RigaVoce label="Investito" value={record.investito} voce={investito} verso="sopra" scala={scala} />
      </div>

      {/* Proposta solo informativa: nessuna scrittura sui dati. */}
      {redistribuzione && (
        <div className="mt-2 p-4 rounded-2xl bg-canvas dark:bg-white/5 border border-hairline dark:border-white/10">
          <p className="text-sm font-bold text-ink dark:text-slate-100">Come potresti usare l'avanzo</p>
          <dl className="grid grid-cols-3 gap-3 mt-2">
            {([['Risparmio', redistribuzione.risparmio], ['Investito', redistribuzione.investito], ['Primarie', redistribuzione.primarie]] as const).map(([nome, valore]) => (
              <div key={nome}>
                <dt className="text-xs text-ink-soft dark:text-slate-400">{nome}</dt>
                <dd className="text-base font-bold font-display tabular-nums text-accent-strong dark:text-accent"><EuroAmount value={valore} /></dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row gap-3 mt-5">
        {/* Solo percentuali, mai importi: vedi utils/immagineMese.ts */}
        {budget.quotaRisparmio > 0 && (
          <button
            type="button"
            onClick={() => {
              setErroreImmagine(false);
              condividiMese(mese, anno, budget.quotaRisparmio, budget.targetRisparmio).catch(() => setErroreImmagine(true));
            }}
            className="flex-1 py-3 rounded-xl border border-accent-strong/50 dark:border-accent/40 text-accent-strong dark:text-accent font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer hover:bg-accent/10 transition-colors"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" /> Condividi il mese
          </button>
        )}
        <button
          type="button"
          onClick={() => onClose(true)}
          className="flex-1 py-3 rounded-xl bg-accent-strong text-white font-semibold text-sm cursor-pointer hover:brightness-110 transition"
        >
          Ho visto, chiudi
        </button>
      </div>
      {budget.quotaRisparmio > 0 && (
        <p role="status" className={`text-xs text-center mt-2 ${erroreImmagine ? 'text-down' : 'text-ink-soft dark:text-slate-400'}`}>
          {erroreImmagine ? 'Non sono riuscito a creare l\'immagine. Riprova.' : 'L\'immagine da condividere ha solo percentuali, niente importi.'}
        </p>
      )}
    </Modal>
  );
}
