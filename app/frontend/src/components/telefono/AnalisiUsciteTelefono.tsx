import React, { useMemo, useState } from 'react';
import EuroAmount from '../EuroAmount';
import Segmentato from '../Segmentato';
import StatoVuoto from '../StatoVuoto';
import UsciteApprofondimentiCard from '../uscite/UsciteApprofondimentiCard';
import { useFinanceData } from '../../context/FinanceDataContext';
import type { PuntoAndamento, useAnalisiUsciteData } from '../../hooks/useAnalisiUsciteData';
import { chiaveMese } from '../../hooks/usePeriodoAnalisi';
import { aMese, dataTransazioneMs, getMonthIndex } from '../../utils/date';
import { FILTRI_USCITE_VUOTI, type FiltriUscite, filtraUscite } from '../../utils/filtriUscite';
import { formatEuro, formatPercent } from '../../utils/format';
import { spesaEccezionale } from '../../utils/spesaEccezionale';
import { chiaveMeseTransazione } from '../../utils/speseFuoriNorma';
import { CARD_TELEFONO, COLORI_BARRE, CardTipi, CifraEroe, CifreEroe, ElencoCategorie, Titolo, Variazione } from './comuni';
import { AndamentoPeriodo, FiltriPeriodo } from './periodo';

/** "Analisi periodo" di Uscite, solo su telefono. Niente elenco dei movimenti: quello sta nel mese. */
export default function AnalisiUsciteTelefono({ d, opzioni }: {
  d: ReturnType<typeof useAnalisiUsciteData>; opzioni: { macro: string[]; categoria: string[]; conto: string[] };
}) {
  const { data } = useFinanceData();
  const [vista, setVista] = useState<'tipologia' | 'categoria'>('tipologia');
  const { filtri, setFiltri, perTipo: { attuale, prima }, inizio, fine, numeroMesi } = d;
  const set = (patch: Partial<FiltriUscite>) => setFiltri({ ...filtri, ...patch });

  // Entrate del foglio Risparmio, come le percentuali della scheda del mese.
  const entrate = useMemo(() => data.risparmio.reduce((s, r) => {
    const k = chiaveMese(r.anno, getMonthIndex(r.mese));
    return k >= inizio && k <= fine ? s + (Number(r.entrate) || 0) : s;
  }, 0), [data.risparmio, inizio, fine]);
  const quota = (v: number) => (entrate > 0 ? formatPercent(v / entrate * 100) : '—');

  // Solo sul confronto intero: dentro una categoria piccola una spesa pesa quasi sempre più di un quarto.
  const soloTipo = !filtri.macro && !filtri.categoria && !filtri.conto && !filtri.testo;
  const eccezione = useMemo(() => (!soloTipo || !d.precedenteCompleto ? null : spesaEccezionale(d.tutte.filter(t => {
    const k = chiaveMeseTransazione(t);
    return k !== null && k >= inizio - numeroMesi && k < inizio;
  }), attuale.totale)), [soloTipo, d.precedenteCompleto, d.tutte, inizio, numeroMesi, attuale.totale]);
  const quando = (t: { data: string }) => {
    const ms = dataTransazioneMs(t.data);
    if (!ms) return '';
    const mese = new Date(ms).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
    return ` ${aMese(mese)}`;
  };

  const categorie = d.perMacro.filter(m => m.value > 0).map((m, i) => ({ nome: m.name, valore: m.value, colore: COLORI_BARRE[i % COLORI_BARRE.length] }));
  const micro = useMemo(() => {
    const somme = new Map<string, number>();
    if (filtri.macro) filtraUscite(d.transazioniMacro, { ...FILTRI_USCITE_VUOTI, macro: filtri.macro })
      .forEach(t => somme.set(t.categoria || 'Altro', (somme.get(t.categoria || 'Altro') ?? 0) + (Number(t.importo) || 0)));
    return [...somme].sort((a, b) => b[1] - a[1]);
  }, [d.transazioniMacro, filtri.macro]);

  const serie = vista === 'tipologia'
    ? [
        { nome: 'Primarie', colore: '#ea580c', valore: (p: PuntoAndamento) => p.primarie },
        { nome: 'Secondarie', colore: '#fdba74', valore: (p: PuntoAndamento) => p.secondarie },
      ]
    : categorie.map(c => ({ nome: c.nome, colore: c.colore[0], valore: (p: PuntoAndamento) => p.macro[c.nome] || 0 }));

  const mezza = (v: number, primaV?: number) => (
    <>
      <span className="block mt-1.5 mb-2 text-xl font-bold font-display leading-none tabular-nums"><EuroAmount value={v} /></span>
      <Variazione ora={v} prima={primaV} />
      <span className="block mt-2 text-xs text-ink-soft tabular-nums">{formatEuro(v / numeroMesi)} al mese</span>
      {entrate > 0 && <span className="block text-xs text-ink-soft tabular-nums">{quota(v)} delle entrate</span>}
    </>
  );

  return (
    <div className="space-y-4">
      <FiltriPeriodo p={d} accent="orange" testo={filtri.testo} onTesto={testo => set({ testo })} onAzzera={() => setFiltri({ ...FILTRI_USCITE_VUOTI, tipo: filtri.tipo })}
        menu={[
          { nome: 'Categoria', valore: filtri.macro, opzioni: opzioni.macro, onScegli: v => set({ macro: v, categoria: '' }) },
          { nome: 'Voce', valore: filtri.categoria, opzioni: opzioni.categoria, onScegli: v => set({ categoria: v }) },
          { nome: 'Conto', valore: filtri.conto, opzioni: opzioni.conto, onScegli: v => set({ conto: v }) },
        ]} />

      <CardTipi scelto={filtri.tipo} onScegli={tipo => set({ tipo })}
        totale={<>
          <span className="block text-base font-bold font-display">Speso nel periodo</span>
          <span className="block text-xs text-white/85 light:text-ink-soft">{d.etichettaPeriodo}</span>
          <CifraEroe valore={attuale.totale} />
          {!!prima?.totale && (
            <span className="block mt-2.5 text-sm">
              <Variazione ora={attuale.totale} prima={prima.totale} /> {numeroMesi === 1 ? 'sul mese prima' : `sui ${numeroMesi} mesi prima`}
            </span>
          )}
          <CifreEroe voci={[['Media al mese', formatEuro(attuale.totale / numeroMesi)], ['Delle entrate', quota(attuale.totale)]]} />
        </>}
        primarie={mezza(attuale.primarie, prima?.primarie)}
        secondarie={mezza(attuale.secondarie, prima?.secondarie)}
      />

      {eccezione && (
        <p className="px-4 py-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-sm text-ink text-left">
          Il confronto pesa su una spesa sola: {eccezione.spesa.descrizione || eccezione.spesa.categoria}, {formatEuro(eccezione.spesa.importo)}{quando(eccezione.spesa)}.
          Senza, saresti a <strong className="tabular-nums">{formatPercent(eccezione.variazione, { signed: true })}</strong>.
        </p>
      )}

      <AndamentoPeriodo punti={d.andamento} serie={serie} media={d.mediaMensile} accento="orange" piuAnni={d.piuAnni} raggruppa={d.raggruppa} onRaggruppa={d.setRaggruppa}
        controlli={<Segmentato accento="orange" etichetta="Dividi per" attiva={vista} onChange={setVista} voci={[['tipologia', 'Tipologia'], ['categoria', 'Categoria']]} />} />

      <section className={CARD_TELEFONO}>
        <Titolo>Categorie{filtri.tipo && `, ${filtri.tipo}`}</Titolo>
        {categorie.length === 0 ? <StatoVuoto>Nessuna uscita con questi filtri.</StatoVuoto> : (
          <ElencoCategorie voci={categorie} conQuota classeAltre="text-orange-600 dark:text-orange-400" scelta={filtri.macro}
            onScegli={nome => set({ macro: filtri.macro === nome ? '' : nome, categoria: '' })}
            dettaglio={micro.map(([nome, valore]) => (
              <button key={nome} type="button" aria-pressed={filtri.categoria === nome} onClick={() => set({ categoria: filtri.categoria === nome ? '' : nome })}
                className={`flex items-center justify-between gap-3 w-full min-h-11 px-3 rounded-xl text-left text-sm cursor-pointer ${filtri.categoria === nome ? 'bg-orange-500/15 font-semibold text-ink' : 'text-ink-soft'}`}>
                <span className="min-w-0 truncate">{nome}</span><span className="shrink-0 tabular-nums">{formatEuro(valore)}</span>
              </button>
            ))} />
        )}
      </section>

      <UsciteApprofondimentiCard d={d} onFiltra={set} />
    </div>
  );
}
