import React from 'react';
import StatoVuoto from '../StatoVuoto';
import EntrateApprofondimentiCard from '../entrate/EntrateApprofondimentiCard';
import { FILTRI_ENTRATE_VUOTI, type FiltriEntrate, type PuntoEntrate, type useAnalisiEntrateData } from '../../hooks/useAnalisiEntrateData';
import { formatEuro } from '../../utils/format';
import { CARD_TELEFONO, COLORI_BARRE, CifraEroe, CifreEroe, EROE, ElencoCategorie, Titolo, Variazione } from './comuni';
import { AndamentoPeriodo, FiltriPeriodo } from './periodo';

// La voce più grande è verde come la pagina, poi gli altri colori.
const COLORI = [2, 0, 4, 1, 3, 7, 6, 5, 8, 9, 10, 11].map(i => COLORI_BARRE[i]);
const stipendio = (p: PuntoEntrate) => Object.entries(p.cat).reduce((s, [nome, v]) => (/stipendio/i.test(nome) ? s + v : s), 0);
const SERIE = [
  { nome: 'Stipendio', colore: '#059669', valore: stipendio },
  { nome: 'Altre entrate', colore: '#6ee7b7', valore: (p: PuntoEntrate) => p.totale - stipendio(p) },
];

/** "Analisi periodo" di Entrate, solo su telefono. Niente elenco dei movimenti: quello sta nel mese. */
export default function AnalisiEntrateTelefono({ d, opzioni }: {
  d: ReturnType<typeof useAnalisiEntrateData>; opzioni: { categoria: string[]; conto: string[] };
}) {
  const { filtri, setFiltri, numeroMesi } = d;
  const set = (patch: Partial<FiltriEntrate>) => setFiltri({ ...filtri, ...patch });
  const scegli = (nome: string) => set({ categoria: filtri.categoria === nome ? '' : nome });
  const voci = d.perCategoria.map((c, i) => ({ nome: c.name, valore: c.value, colore: COLORI[i % COLORI.length] }));

  return (
    <div className="space-y-4">
      <FiltriPeriodo p={d} accent="emerald" testo={filtri.testo} onTesto={testo => set({ testo })} onAzzera={() => setFiltri(FILTRI_ENTRATE_VUOTI)}
        menu={[
          { nome: 'Categoria', valore: filtri.categoria, opzioni: opzioni.categoria, onScegli: v => set({ categoria: v }) },
          { nome: 'Conto', valore: filtri.conto, opzioni: opzioni.conto, onScegli: v => set({ conto: v }) },
        ]} />

      <section className={`rounded-3xl border p-5 text-left text-white light:text-ink ${EROE.entrate}`}>
        <h2 className="text-base font-bold font-display">Entrato nel periodo</h2>
        <p className="text-xs text-white/85 light:text-ink-soft">{d.etichettaPeriodo}</p>
        <CifraEroe valore={d.totale} />
        {!!d.precedente?.totale && (
          <p className="mt-2.5 text-sm">
            <Variazione ora={d.totale} prima={d.precedente.totale} suBene /> {numeroMesi === 1 ? 'sul mese prima' : `sui ${numeroMesi} mesi prima`}
          </p>
        )}
        <CifreEroe voci={[
          ['Media al mese', formatEuro(d.mediaMensile)],
          [d.mesePiuAlto ? `Mese più alto, ${d.mesePiuAlto.etichetta}` : 'Mese più alto', d.mesePiuAlto ? formatEuro(d.mesePiuAlto.totale) : '—'],
        ]} />
      </section>

      <AndamentoPeriodo punti={d.andamento} serie={SERIE} media={d.mediaMensile} accento="emerald" piuAnni={d.piuAnni} raggruppa={d.raggruppa} onRaggruppa={d.setRaggruppa} />

      <section className={CARD_TELEFONO}>
        <Titolo>Da dove arrivano</Titolo>
        {voci.length === 0 ? <StatoVuoto>Nessuna entrata con questi filtri.</StatoVuoto> : (
          <ElencoCategorie voci={voci} conQuota classeAltre="text-up" scelta={filtri.categoria} onScegli={scegli} />
        )}
      </section>

      <EntrateApprofondimentiCard d={d} onSelectCategoria={scegli} />
    </div>
  );
}
