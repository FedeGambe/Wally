import React, { useState } from 'react';
import { TrendingUp, TrendingDown, PiggyBank, Share2 } from 'lucide-react';
import Modal from '../Modal';
import LogoWally from '../LogoWally';
import { formatEuro, formatPercent } from '../../utils/format';
import { condividiMese } from '../../utils/immagineMese';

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
    primarie: { target: number; quota: number; deltaEuro: number };
    secondarie: { target: number; quota: number; deltaEuro: number };
    investitoOk: boolean;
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

/**
 * Popup "riepilogo mese precedente", mostrato solo nei primi 5 giorni del mese
 * (vedi computeRiepilogoPrecedente in App.tsx) finché l'utente non spunta
 * "Ho preso visione": solo allora viene salvato il flag che lo nasconde per
 * quel mese in sf_riepilogo_visto_<anno>-<meseIdx> (localStorage).
 */
export default function RiepilogoMesePopup({ onClose, mese, anno, record, budget, redistribuzione }: RiepilogoMesePopupProps) {
  const [visto, setVisto] = useState(false);
  const [erroreImmagine, setErroreImmagine] = useState(false);

  // Spese primarie/secondarie: meno si spende meglio è (higherIsBetter=false), stessa
  // scala colore continua usata da Drawer.tsx per le card mensili.
  const speseDinamiche = [
    { label: 'Spese Primarie', value: record.spesePrimarie, ...budget.primarie },
    { label: 'Spese Secondarie', value: record.speseSecondarie, ...budget.secondarie },
  ];

  const tileStatiche = [
    { label: 'Entrate', value: record.entrate, ok: undefined as boolean | undefined },
    { label: 'Investito', value: record.investito, ok: budget.investitoOk },
    { label: 'Risparmio Netto', value: record.risparmioNetto, ok: budget.risparmioOk },
  ];

  const BudgetIcon = budget.sopraBudget ? TrendingUp : TrendingDown;

  return (
    <Modal
      isOpen={true}
      onClose={() => onClose(visto)}
      title={`Riepilogo ${mese} ${anno}`}
      maxWidthClass="max-w-xl"
      blurBackdrop={true}
    >
      {/* Obiettivo di risparmio centrato: qui e non a mese in corso, dove basterebbe lo stipendio appena arrivato */}
      {budget.risparmioOk && (
        <div className="relative isolate overflow-hidden flex items-center gap-4 p-4 sm:py-6 sm:px-5 mb-4 rounded-2xl bg-[#060a13] text-white">
          {/* Motivo "banconote" di marca, solo a destra del testo: su telefono non c'è posto */}
          <img src="/icon/banconote-notte.svg" alt="" className="max-sm:hidden absolute inset-0 -z-10 w-full h-full object-cover object-right-bottom mask-[linear-gradient(90deg,transparent_72%,#000_96%)]" />
          <LogoWally aColori animazione="crescita" className="h-14 sm:h-17 w-auto shrink-0" />
          <div className="sm:max-w-72">
            <p className="text-lg font-bold font-display leading-tight">Obiettivo di risparmio raggiunto</p>
            <p className="text-xs text-slate-300 mt-1">
              Hai messo da parte {formatEuro(record.risparmioNetto)}, il {formatPercent(budget.quotaRisparmio)} delle entrate. L'obiettivo era {formatPercent(budget.targetRisparmio)}.
            </p>
          </div>
        </div>
      )}

      {/* Esito budget: uscite totali del mese vs soglia target (primarie+secondarie) */}
      <div className={`flex items-center gap-3 p-4 rounded-2xl border mb-4 ${
        budget.sopraBudget
          ? 'bg-down/15 border-down/30'
          : 'bg-up/15 border-up/30'
      }`}>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
          budget.sopraBudget ? 'bg-down/20 text-down' : 'bg-up/20 text-up'
        }`}>
          <BudgetIcon className="w-5 h-5" />
        </div>
        <div>
          <span className={`text-lg font-bold block ${budget.sopraBudget ? 'text-down' : 'text-up'}`}>
            {budget.sopraBudget ? 'Sopra budget' : 'Sotto budget'}
          </span>
          <span className={`text-xs font-normal block ${budget.sopraBudget ? 'text-down' : 'text-up'}`}>
            di {formatEuro(Math.abs(budget.deltaEuro))}
          </span>
          <span className="text-xs text-ink-soft dark:text-slate-400">
            Spese totali {formatPercent(budget.quotaSpeseTotali)} delle entrate, target {formatPercent(budget.targetSpeseTotali)}
          </span>
        </div>
      </div>

      {/* Proposta di redistribuzione del margine risparmiato, solo informativa: nessuna
          scrittura sui dati, solo un suggerimento su come allocare l'avanzo. Subito sotto
          il riquadro budget perché è una diretta conseguenza dell'esito "sotto budget". */}
      {redistribuzione && (
        <div className="p-4 rounded-2xl border border-accent/30 bg-accent/10 mb-5">
          <div className="flex items-center gap-2 mb-3">
            <PiggyBank className="w-4 h-4 text-accent-strong dark:text-accent shrink-0" />
            <span className="text-sm font-bold text-accent-strong dark:text-accent">Margine da redistribuire (proposta)</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <span className="text-3xs text-ink-soft dark:text-slate-400 font-semibold uppercase block">Risparmio 50%</span>
              <span className="text-sm font-bold text-ink dark:text-slate-200 block mt-1">{formatEuro(redistribuzione.risparmio)}</span>
            </div>
            <div>
              <span className="text-3xs text-ink-soft dark:text-slate-400 font-semibold uppercase block">Investito 35%</span>
              <span className="text-sm font-bold text-ink dark:text-slate-200 block mt-1">{formatEuro(redistribuzione.investito)}</span>
            </div>
            <div>
              <span className="text-3xs text-ink-soft dark:text-slate-400 font-semibold uppercase block">Primarie 15%</span>
              <span className="text-sm font-bold text-ink dark:text-slate-200 block mt-1">{formatEuro(redistribuzione.primarie)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Riga 1: spese primarie/secondarie, rosso se sopra soglia, verde se sotto (stesso
          binario del riquadro budget qui sopra, non una scala graduata) */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        {speseDinamiche.map(t => {
          const sopra = t.quota > t.target;
          return (
            <div
              key={t.label}
              className={`p-3 rounded-2xl border ${
                sopra
                  ? 'bg-down/15 border-down/30'
                  : 'bg-up/15 border-up/30'
              }`}
            >
              <span className={`text-3xs font-bold uppercase tracking-wider block ${sopra ? 'text-down' : 'text-up'}`}>{t.label}</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-lg font-bold font-display text-ink dark:text-slate-100">{formatEuro(t.value)}</span>
                <span className={`text-xs font-bold ${sopra ? 'text-down' : 'text-up'}`}>
                  {sopra ? '+' : '-'}{formatEuro(Math.abs(t.deltaEuro))}
                </span>
              </div>
              <span className={`text-3xs font-semibold mt-0.5 ${sopra ? 'text-down' : 'text-up'}`}>{formatPercent(t.quota)} (target {formatPercent(t.target)})</span>
            </div>
          );
        })}
      </div>

      {/* Riga 2: entrate/investito/risparmio. Entrate resta neutra (nessuna soglia propria);
          Investito/Risparmio restano grigie ma con un pallino verde/rosso (glow animato)
          accanto al nome se hanno rispettato o meno la loro soglia target. */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {tileStatiche.map(t => (
          <div key={t.label} className="p-3 rounded-2xl border border-hairline dark:border-white/10 bg-canvas dark:bg-white/5">
            <span className="text-3xs text-ink-soft dark:text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
              {t.label}
              {t.ok !== undefined && (
                <span
                  role="img"
                  aria-label={t.ok ? 'Soglia rispettata' : 'Soglia non rispettata'}
                  className="w-2 h-2 rounded-full shrink-0 animate-pulse dark:shadow-[0_0_6px_2px_var(--glow)]"
                  style={{
                    backgroundColor: t.ok ? '#10b981' : '#f43f5e',
                    ['--glow' as string]: t.ok ? 'rgba(16,185,129,0.7)' : 'rgba(244,63,94,0.7)'
                  }}
                />
              )}
            </span>
            <span className="text-base font-bold font-display block mt-1 text-ink dark:text-slate-200">{formatEuro(t.value)}</span>
          </div>
        ))}
      </div>

      {/* Solo percentuali, mai importi: vedi utils/immagineMese.ts */}
      {budget.quotaRisparmio > 0 && (
        <div className="mb-5">
          <button
            onClick={() => {
              setErroreImmagine(false);
              condividiMese(mese, anno, budget.quotaRisparmio, budget.targetRisparmio).catch(() => setErroreImmagine(true));
            }}
            className="w-full py-2.5 rounded-xl border border-accent/40 text-accent-strong dark:text-accent font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer hover:bg-accent/10 transition-colors"
          >
            <Share2 className="w-4 h-4" /> Condividi il mese
          </button>
          <p role="status" className="text-xs text-ink-soft dark:text-slate-400 text-center mt-1.5">
            {erroreImmagine ? 'Non sono riuscito a creare l\'immagine. Riprova.' : 'Un\'immagine con le sole percentuali, senza importi.'}
          </p>
        </div>
      )}

      <label className="flex items-center gap-2 mb-4 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={visto}
          onChange={(e) => setVisto(e.target.checked)}
          className="w-4 h-4 rounded accent-accent-strong cursor-pointer"
        />
        <span className="text-sm text-ink-soft dark:text-slate-300">Ho preso visione</span>
      </label>
      <button
        onClick={() => onClose(visto)}
        disabled={!visto}
        className="w-full py-2.5 rounded-xl bg-accent-strong text-white font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer hover:brightness-110 transition-colors"
      >
        Chiudi
      </button>
    </Modal>
  );
}
