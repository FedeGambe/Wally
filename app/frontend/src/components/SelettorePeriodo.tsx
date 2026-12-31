import React, { useState } from 'react';
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react';
import DropdownMenu, { DropdownAccent } from './DropdownMenu';
import type { usePeriodoAnalisi } from '../hooks/usePeriodoAnalisi';
import { MESI_ABBREVIATI } from '../utils/date';

/**
 * Menu "Periodo" delle schede Analisi periodo (Uscite, Entrate): Ultimi 12
 * mesi, i singoli anni (con le frecce per l'anno prima/dopo), Tutto, Da… a…
 * (con i due mesi accanto). Usato anche dal Resoconto dei Conti e dai Consumi.
 */
interface SelettorePeriodoProps {
  p: ReturnType<typeof usePeriodoAnalisi>;
  accent: DropdownAccent;
  /** Solo il valore nel bottone, senza "Periodo:" (telefono). */
  senzaNome?: boolean;
}

/** Campo "AAAA-MM": tutto il box apre la griglia dei mesi, con le frecce per l'anno. */
function CampoMese({ etichetta, valore, min, max, accent, onChange }: {
  etichetta: string; valore: string; min: string; max: string; accent: DropdownAccent; onChange: (v: string) => void;
}) {
  // Anno sfogliato con le frecce; null = quello del mese scelto.
  const [sfogliato, setSfogliato] = useState<number | null>(null);
  const anno = sfogliato ?? Number(valore.slice(0, 4));
  const nome = (v: string) => MESI_ABBREVIATI[Number(v.slice(5)) - 1];
  const mesi = MESI_ABBREVIATI.map((_, i) => `${anno}-${String(i + 1).padStart(2, '0')}`);
  const freccia = 'p-1.5 rounded-lg text-ink-soft dark:text-slate-200 hover:text-ink dark:hover:text-white cursor-pointer disabled:opacity-35 disabled:cursor-default';
  return (
    <DropdownMenu
      icon={CalendarDays}
      accent={accent}
      widthClass="w-56"
      layout="grid-3"
      label={etichetta}
      ariaLabel={`${etichetta}: ${nome(valore)} ${valore.slice(0, 4)}`}
      hideLabel
      value={valore}
      displayValue={`${nome(valore)} ${valore.slice(0, 4)}`}
      options={mesi}
      disabledOptions={mesi.filter(m => m < min || m > max)}
      onSelect={v => { setSfogliato(null); onChange(v); }}
      getOptionLabel={nome}
      intestazione={
        <div className="flex items-center justify-between pb-1">
          <button type="button" aria-label="Anno prima" disabled={anno <= Number(min.slice(0, 4))} onClick={() => setSfogliato(anno - 1)} className={freccia}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-ink dark:text-slate-100">{anno}</span>
          <button type="button" aria-label="Anno dopo" disabled={anno >= Number(max.slice(0, 4))} onClick={() => setSfogliato(anno + 1)} className={freccia}>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      }
    />
  );
}

export default function SelettorePeriodo({ p, accent, senzaNome = false }: SelettorePeriodoProps) {
  const etichetta = (id: string) => p.periodi.find(([x]) => x === id)?.[1] ?? id;
  // Con un anno scelto, le frecce passano all'anno prima/dopo tra quelli con dati
  // (p.anni è dal più recente al più vecchio).
  const anno = p.periodo.startsWith('anno-') ? parseInt(p.periodo.slice(5), 10) : null;
  const i = anno === null ? -1 : p.anni.indexOf(anno);
  const prima = i >= 0 && i < p.anni.length - 1 ? p.anni[i + 1] : null;
  const dopo = i > 0 ? p.anni[i - 1] : null;
  const freccia = 'p-1.5 rounded-lg border border-hairline bg-canvas text-ink-soft hover:text-ink transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-default disabled:hover:text-ink-soft';
  return (
    <>
      {anno !== null && (
        <button type="button" aria-label={prima ? `Anno ${prima}` : 'Nessun anno prima'} title={prima ? String(prima) : undefined}
          disabled={prima === null} onClick={() => prima && p.setPeriodo(`anno-${prima}`)} className={freccia}>
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}
      <DropdownMenu
        icon={CalendarRange}
        accent={accent}
        widthClass="w-48"
        label="Periodo"
        hideLabel={senzaNome}
        ariaLabel={senzaNome ? `Periodo: ${etichetta(p.periodo)}` : undefined}
        value={p.periodo}
        displayValue={etichetta(p.periodo)}
        options={p.periodi.map(([id]) => id)}
        onSelect={p.setPeriodo}
        getOptionLabel={etichetta}
      />
      {anno !== null && (
        <button type="button" aria-label={dopo ? `Anno ${dopo}` : 'Nessun anno dopo'} title={dopo ? String(dopo) : undefined}
          disabled={dopo === null} onClick={() => dopo && p.setPeriodo(`anno-${dopo}`)} className={freccia}>
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
      {p.periodo === 'personalizzato' && (
        <div className="flex items-center gap-1.5 text-xs text-ink-soft font-medium">
          <CampoMese etichetta="Dal mese" valore={p.da} min={p.minInput} max={p.maxInput} accent={accent} onChange={p.setDa} />
          –
          <CampoMese etichetta="Al mese" valore={p.a} min={p.minInput} max={p.maxInput} accent={accent} onChange={p.setA} />
        </div>
      )}
    </>
  );
}
