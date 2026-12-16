import React, { useState } from 'react';
import { Area, Bar, CartesianGrid, Line, Tooltip, XAxis, YAxis } from 'recharts';
import { Lightbulb } from 'lucide-react';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico } from '../grafici/struttura';
import { useIsMobile } from '../../hooks/useIsMobile';
import { formatAxisCompact, formatEuro, formatPercent } from '../../utils/format';

type Scheda = 'spese' | 'stipendio' | 'anno' | 'fuori';
const SCHEDE: Record<Scheda, string> = { spese: 'Entrate e spese', stipendio: 'Fonte principale', anno: 'Anno su anno', fuori: 'Fuori dal normale' };

const VERDE = '#059669';
const ARANCIO = '#ea580c';
const GRIGIO = '#94a3b8';
const FUCSIA = '#d946ef'; // risparmio, come nel resto dell'app

interface Props {
  /** Risultati del hook useAnalisiEntrateData. */
  d: any;
  onSelectCategoria: (categoria: string) => void;
}

function Numero({ titolo, valore, nota }: { titolo: string; valore: string; nota?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-2xs font-bold uppercase tracking-wider text-ink-soft">{titolo}</p>
      <p className="text-lg font-extrabold text-ink tabular-nums truncate">{valore}</p>
      {nota && <p className="text-2xs text-ink-soft">{nota}</p>}
    </div>
  );
}

const tooltip = (righe: (q: any) => { nome: string; valore: number | null; colore: string; percentuale?: boolean }[]) => ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const q = payload[0].payload;
  return (
    <div style={{ background: '#1e293b', borderRadius: 12, color: '#fff', fontSize: 12, padding: '8px 12px' }}>
      <div className="font-bold" style={{ marginBottom: 4 }}>{q.etichetta}</div>
      {righe(q).map(r => (
        <div key={r.nome} className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: r.colore }} />
          <span>{r.nome}: {r.valore === null ? 'non disponibile' : r.percentuale ? formatPercent(r.valore) : formatEuro(r.valore)}</span>
        </div>
      ))}
    </div>
  );
};

function Legenda({ voci }: { voci: { nome: string; colore: string }[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mb-2">
      {voci.map(v => (
        <span key={v.nome} className="flex items-center gap-1.5 text-ink-soft" style={{ fontSize: 11, fontWeight: 600 }}>
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: v.colore }} />{v.nome}
        </span>
      ))}
    </div>
  );
}

function Vuoto({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-ink-soft py-10 text-center border border-dashed border-hairline rounded-2xl">{children}</p>;
}

/** Quattro letture in più sul periodo, in schede: entrate e spese, fonte principale, anno su anno, entrate fuori dal normale. */
export default function EntrateApprofondimentiCard({ d, onSelectCategoria }: Props) {
  const isMobile = useIsMobile();
  const [scheda, setScheda] = useState<Scheda>('spese');

  const asseY = (max: number) => (
    <YAxis {...ASSE_Y} width={isMobile ? 44 : 64}
      tickFormatter={(v: number) => isMobile ? formatAxisCompact(v, max) : `${Number(v).toLocaleString('it-IT')}\u00A0€`} />
  );

  const margin = { top: 10, right: 10, left: isMobile ? 0 : 10, bottom: 0 };

  let corpo: React.ReactNode;
  if (scheda === 'spese') {
    const v = d.vsSpese;
    const max = v.punti.reduce((m: number, q: any) => Math.max(m, q.entrate, q.spese ?? 0), 0);
    corpo = v.mesiConSpese === 0 ? <Vuoto>Nel foglio Risparmio non ci sono spese per questo periodo.</Vuoto> : (
      <>
        <div className="grid grid-cols-3 gap-4 mb-4">
          <Numero titolo="Tasso di risparmio" valore={v.tasso === null ? '—' : formatPercent(v.tasso)} nota="di quanto entra resta" />
          <Numero titolo="Spese al mese" valore={v.speseMedie === null ? '—' : formatEuro(v.speseMedie)} nota={`su ${v.mesiConSpese} ${v.mesiConSpese === 1 ? 'mese' : 'mesi'}`} />
          <Numero titolo="Mesi in rosso" valore={String(v.mesiInRosso)} nota="spese sopra le entrate" />
        </div>
        <Legenda voci={[{ nome: 'Entrate', colore: VERDE }, { nome: 'Spese', colore: ARANCIO }, { nome: 'Tasso di risparmio', colore: FUCSIA }]} />
        <Grafico className="flex-1 min-h-[15rem]" data={v.punti} margin={margin}>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="etichetta" minTickGap={isMobile ? 8 : 4} />
          {asseY(max)}
          {/* Tasso di risparmio del mese in sfondo (asse a destra, in %), disegnato prima delle barre */}
          <YAxis {...ASSE_Y} yAxisId="tasso" orientation="right" width={isMobile ? 36 : 44}
            tickFormatter={(p: number) => `${Math.round(p)}%`} />
          <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)' }} content={tooltip(q => [
            { nome: 'Entrate', valore: q.entrate, colore: VERDE },
            { nome: 'Spese', valore: q.spese, colore: ARANCIO },
            { nome: 'Tasso di risparmio', valore: q.tasso, colore: FUCSIA, percentuale: true },
          ])} />
          <Area yAxisId="tasso" type="monotone" dataKey="tasso" name="Tasso di risparmio" stroke={FUCSIA} strokeOpacity={0.55} strokeWidth={2}
            fill={FUCSIA} fillOpacity={0.08} dot={false} activeDot={false} connectNulls isAnimationActive={false} />
          <Bar dataKey="entrate" name="Entrate" fill={VERDE} maxBarSize={22} radius={[4, 4, 0, 0]} />
          <Bar dataKey="spese" name="Spese" fill={ARANCIO} maxBarSize={22} radius={[4, 4, 0, 0]} />
        </Grafico>
        <p className="text-2xs text-ink-soft mt-2">Tutte le entrate del periodo, senza i filtri categoria e conto; spese dal foglio Risparmio.</p>
      </>
    );
  } else if (scheda === 'stipendio') {
    const f = d.fonte;
    const regolarita = !f ? '' : f.cv < 0.1 ? 'molto regolare' : f.cv < 0.25 ? 'abbastanza regolare' : 'variabile';
    const max = f ? f.serie.reduce((m: number, q: any) => Math.max(m, q.valore), 0) : 0;
    corpo = !f ? <Vuoto>Nessuna entrata nel periodo.</Vuoto> : (
      <>
        <div className="grid grid-cols-3 gap-4 mb-4">
          <Numero titolo="Fonte principale" valore={f.categoria} nota={`${formatPercent(f.quota)} del totale`} />
          <Numero titolo="Regolarità" valore={regolarita} nota={`media ${formatEuro(f.media)} al mese`} />
          <Numero titolo="Dal primo all'ultimo" valore={f.primo !== null && f.ultimo !== null ? `${formatEuro(f.primo)} → ${formatEuro(f.ultimo)}` : '—'} nota="cifra mensile" />
        </div>
        <Grafico className="flex-1 min-h-[15rem]" data={f.serie} margin={margin}>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="etichetta" minTickGap={isMobile ? 8 : 4} />
          {asseY(max)}
          <Tooltip content={tooltip(q => [{ nome: f.categoria, valore: q.valore, colore: VERDE }])} />
          <Line type="monotone" dataKey="valore" name={f.categoria} stroke={VERDE} strokeWidth={2.5} dot={{ r: 3, fill: '#fff', stroke: VERDE, strokeWidth: 1.5 }} />
        </Grafico>
      </>
    );
  } else if (scheda === 'anno') {
    const a = d.sullAnno;
    const max = a.punti.reduce((m: number, q: any) => Math.max(m, q.corrente, q.prima), 0);
    corpo = !a.haPrima ? <Vuoto>Non ci sono entrate nello stesso periodo dell'anno prima.</Vuoto> : (
      <>
        <div className="grid grid-cols-3 gap-4 mb-4">
          <Numero titolo="Nel periodo" valore={formatEuro(a.corrente)} />
          <Numero titolo="Un anno prima" valore={formatEuro(a.prima)} />
          <Numero titolo="Differenza" valore={`${a.differenza >= 0 ? '+' : '−'}${formatEuro(Math.abs(a.differenza))}`}
            nota={a.percentuale === null ? undefined : formatPercent(a.percentuale, { signed: true })} />
        </div>
        <Legenda voci={[{ nome: 'Quest\'anno', colore: VERDE }, { nome: 'Un anno prima', colore: GRIGIO }]} />
        <Grafico className="flex-1 min-h-[15rem]" data={a.punti} margin={margin}>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="etichetta" minTickGap={isMobile ? 8 : 4} />
          {asseY(max)}
          <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)' }} content={tooltip(q => [
            { nome: 'Quest\'anno', valore: q.corrente, colore: VERDE },
            { nome: 'Un anno prima', valore: q.prima, colore: GRIGIO },
          ])} />
          <Bar dataKey="prima" name="Un anno prima" fill={GRIGIO} maxBarSize={22} radius={[4, 4, 0, 0]} />
          <Bar dataKey="corrente" name="Quest'anno" fill={VERDE} maxBarSize={22} radius={[4, 4, 0, 0]} />
        </Grafico>
      </>
    );
  } else {
    const f = d.fuoriNorma;
    const riga = (e: any, i: number) => (
      <li key={e.id || i}>
        <button type="button" onClick={() => onSelectCategoria(e.categoria || 'Altro')} title="Filtra per questa categoria"
          className="w-full flex items-center gap-3 text-xs px-2 py-1.5 rounded-lg cursor-pointer hover:bg-canvas dark:hover:bg-[rgb(255_255_255/0.05)]">
          <span className="text-ink-soft font-mono whitespace-nowrap">{e.data || e.etichettaMese}</span>
          <span className="font-semibold text-ink truncate flex-1 text-left">{e.categoria || 'Altro'}{e.descrizione ? <span className="text-ink-soft font-normal"> · {e.descrizione}</span> : null}</span>
          <span className="font-extrabold text-up font-mono whitespace-nowrap">{formatEuro(e.importo)}</span>
        </button>
      </li>
    );
    corpo = f.grandi.length === 0 ? <Vuoto>Nessuna entrata nel periodo.</Vuoto> : (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <p className="text-2xs font-bold uppercase tracking-wider text-ink-soft mb-1">Una tantum</p>
          {!f.valido ? <p className="text-xs text-ink-soft">Servono almeno 3 mesi con entrate per capire cosa è fuori dal normale.</p>
            : f.unaTantum.length === 0 ? <p className="text-xs text-ink-soft">Niente di insolito: ogni categoria entra con regolarità.</p>
            : <ul className="space-y-0.5">{f.unaTantum.map(riga)}</ul>}
        </div>
        <div>
          <p className="text-2xs font-bold uppercase tracking-wider text-ink-soft mb-1">Le più grandi</p>
          <ul className="space-y-0.5">{f.grandi.map(riga)}</ul>
        </div>
      </div>
    );
  }

  return (
    <section className="bg-white p-6 rounded-3xl border border-hairline shadow-sm text-left transition-all duration-300 hover:shadow-md min-w-0 h-full flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="font-bold text-ink font-display text-base flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-emerald-600 shrink-0" />
            Approfondimenti
          </h2>
          <p className="text-xs text-ink-soft mt-1">{d.etichettaPeriodo}</p>
        </div>
        <div role="group" aria-label="Approfondimento" className="flex bg-canvas p-1 rounded-xl gap-0.5 border border-hairline select-none max-w-full overflow-x-auto">
          {(Object.keys(SCHEDE) as Scheda[]).map(s => (
            <button key={s} type="button" onClick={() => setScheda(s)} aria-pressed={scheda === s}
              className={`text-3xs px-3 py-1.5 font-extrabold rounded-lg transition-all cursor-pointer whitespace-nowrap ${scheda === s ? 'bg-emerald-600 text-white shadow-sm' : 'text-ink-soft hover:text-emerald-600'}`}>
              {SCHEDE[s]}
            </button>
          ))}
        </div>
      </div>
      {corpo}
    </section>
  );
}
