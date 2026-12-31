import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MotivoWally } from '../LogoWally';

// Estratto da CruscottoGenerale.tsx: contenuto del widget "Filtro Mese
// Selezionato", renderizzato due volte dalla pagina (mobile subito dopo i KPI,
// desktop in fondo accanto alla tabella) con lo stesso markup.
interface CruscottoInspectorWidgetProps {
  record: any;
  formatEuro: (val: any) => string;
  formatPercent: (val: any) => string;
  /** Da telefono: frecce ai lati del mese. Senza funzione la freccia è spenta (primo o ultimo mese). */
  frecce?: { prima?: () => void; dopo?: () => void };
}

function Freccia({ nome, onClick, children }: { nome: string; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={nome} disabled={!onClick} onClick={onClick}
      className="w-11 h-11 grid place-items-center rounded-xl bg-[rgb(148_163_184/0.18)] text-sky-700 dark:text-sky-400 cursor-pointer disabled:opacity-35 disabled:cursor-default">{children}</button>
  );
}

export default function CruscottoInspectorWidget({ record, formatEuro, formatPercent, frecce }: CruscottoInspectorWidgetProps) {
  if (!record) {
    return (
      <div className="flex items-center justify-center h-full text-xs text-ink-soft">
        In questo periodo non c'è ancora niente.
      </div>
    );
  }

  return (
    <>
      <MotivoWally sfumato={!!frecce} />
      <div>
        <span className="text-3xs text-slate-450 font-bold uppercase tracking-wider block">Filtro Mese Selezionato</span>
        <h2 className="text-xl font-bold font-display text-ink capitalize mt-2 flex items-center justify-between">
          {frecce ? (
            <span className="flex items-center gap-1.5">
              <Freccia nome="Mese prima" onClick={frecce.prima}><ChevronLeft className="w-5.5 h-5.5" /></Freccia>
              <span className="min-w-19 text-center" aria-live="polite">{record.mese}</span>
              <Freccia nome="Mese dopo" onClick={frecce.dopo}><ChevronRight className="w-5.5 h-5.5" /></Freccia>
            </span>
          ) : <span>{record.mese}</span>}
          <span className={`text-xs font-bold px-2 py-1 rounded-lg ${record.rendimentoMensileEuro >= 0 ? 'bg-up/15 text-up' : 'bg-down/15 text-down'
            }`}>
            {formatPercent(record.rendimentoMensilePerc)}
          </span>
        </h2>
        <p className="text-xs text-ink-soft mt-1.5 font-medium">Sintesi dei movimenti del portafoglio nel mese</p>
      </div>

      <div className="my-6 space-y-3 border-t border-b border-hairline py-4 font-semibold text-xs text-ink-soft">
        <div className="flex justify-between">
          <span>Valore Portafoglio:</span>
          <span className="text-ink font-bold font-mono">{formatEuro(record.valoreAttualePortafoglio)}</span>
        </div>
        <div className="flex justify-between">
          <span>Importo Investito Mese:</span>
          <span className="text-slate-850 font-bold font-mono">{formatEuro(record.importoMensileInvestito)}</span>
        </div>
        <div className="flex justify-between">
          <span>Risultato Netto (€):</span>
          <span className={`font-bold font-mono ${record.rendimentoMensileEuro >= 0 ? 'text-up' : 'text-down'}`}>
            {formatEuro(record.rendimentoMensileEuro)}
          </span>
        </div>
        <div className="flex justify-between">
          <span>Plusvalenza Cumulata:</span>
          <span className="text-sky-600 font-bold font-mono">{formatEuro(record.rendimentoCumulativoEuro)}</span>
        </div>
      </div>

      <div className="text-3xs text-ink-soft font-medium">
        * Mostra il mese selezionato globalmente o quello precedente se è selezionato il mese corrente.
      </div>
    </>
  );
}
