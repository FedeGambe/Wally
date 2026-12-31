import React, { useState } from 'react';
import { Area, CartesianGrid, Cell, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChevronDown } from 'lucide-react';
import EuroAmount from '../EuroAmount';
import StatoVuoto from '../StatoVuoto';
import { ASSE_X, ASSE_Y, GRIGLIA, Grafico, Legenda, Suggerimento } from '../grafici/struttura';
import { parseMeseStringToMonthYear, type useInvestimentiData } from '../../hooks/useInvestimentiData';
import { chiaveMese, meseCorrenteChiave } from '../../hooks/usePeriodoAnalisi';
import { MESI_ITALIANI, aMese, toMeseCompatto } from '../../utils/date';
import { formatAxisCompact, formatEuro, formatPercent } from '../../utils/format';
import { COLORI_ASSET } from '../../utils/cruscottoInvestimenti';
import { CARD_TELEFONO, CifraEroe, CifreEroe, EROE, RigaApribile, Titolo } from './comuni';
import { BarraTipi, Esito, Guadagno, MenuPeriodo, Pallino, coloreSegno, euroSegno, ultimi, type Periodo } from './investimenti';

const VALORE = '#38bdf8', VERSATO = '#94a3b8';
const TIPI = [['Azioni', 'azioni'], ['Obbligazioni', 'obbligazioni'], ['Monetari', 'monetari']] as const;
const mese = (m?: string) => { const p = parseMeseStringToMonthYear(m || ''); return p ? aMese(MESI_ITALIANI[p.month - 1]) : 'nel mese'; };

/** Cruscotto da telefono: portafoglio, valore e versato nel tempo, dove hai investito, anno per anno. */
export default function CruscottoTelefono({ d, anno }: { d: ReturnType<typeof useInvestimentiData>; anno: string }) {
  const [periodo, setPeriodo] = useState<Periodo>('12');
  const [tipo, setTipo] = useState('');
  const [annoAperto, setAnnoAperto] = useState<number | null>(null);

  const ultimo = d.lastValidRendimento;
  if (!ultimo) return <div className={CARD_TELEFONO}><StatoVuoto>Negli investimenti non c'è ancora niente.</StatoVuoto></div>;

  // Finché manca la verifica del mese il valore di oggi è una stima.
  const p = parseMeseStringToMonthYear(d.activeRendimenti[d.activeRendimenti.length - 1]?.mese || '');
  const stima = !p || chiaveMese(p.year, p.month - 1) < meseCorrenteChiave();
  const versatoAnno = (r: any) => TIPI.reduce((s, [, k]) => s + Number(r[`${k}InvestitoAnno`] || 0), 0);

  const punti = ultimi(d.chartData, periodo).map((r: any) => ({ ...r, etichetta: toMeseCompatto(r.mese) }));
  const massimo = punti.reduce((m: number, r: any) => Math.max(m, r.valoreAttualePortafoglio, r.importoInvestitoCumulato), 0);

  const { macroData, detailData } = d.nestedPieData;
  const quota = (v: number) => (d.totalAssetAllocation > 0 ? formatPercent(v / d.totalAssetAllocation * 100) : '');
  const scegliTipo = (t: string) => setTipo(x => (x === t ? '' : t));
  const alCentro = tipo ? macroData.find((m: any) => m.name === tipo)?.value ?? 0 : d.totalAssetAllocation;
  const commissioni = Number(d.CRUSCOTTO_GENERALE.commissioniCum || 0);

  // Valore a fine anno: l'ultimo mese con un portafoglio. Gli anni senza restano fuori.
  const anni = d.cruscottoRows.flatMap((r: any) => {
    const fine = d.activeRendimenti.filter((x: any) => parseMeseStringToMonthYear(x.mese)?.year === Number(r.anno)).pop();
    return fine ? [{ r, anno: Number(r.anno), valore: Number(fine.valoreAttualePortafoglio), guadagno: Number(r.rendimentoAnnualeEuro || 0) }] : [];
  });

  return (
    <div className="space-y-4 text-left">
      <section className={`rounded-3xl border p-5 text-white light:text-ink ${EROE.investimenti}`}>
        <h2 className="text-base font-bold font-display">Portafoglio{stima && ' (stima)'}</h2>
        {stima ? <span className="flex items-baseline gap-1.5"><span className="text-3xl font-bold">~</span><CifraEroe valore={d.portafoglioStimatoAttuale} /></span> : <CifraEroe valore={d.portafoglioStimatoAttuale} />}
        <div className="mt-2.5 text-sm">
          <strong className="font-bold tabular-nums">{euroSegno(Number(d.CRUSCOTTO_GENERALE.rendimentoCumulativoEuro || 0))}</strong> {Number(d.CRUSCOTTO_GENERALE.rendimentoCumulativoEuro) < 0 ? 'persi' : 'guadagnati'} <Esito perc={ultimo.rendimentoCumulativoPerc} />
          <span className="block mt-0.5">su <span className="tabular-nums">{formatEuro(d.investitoMeseCorrente)}</span> versati</span>
        </div>
        <CifreEroe voci={[
          [`Guadagno ${mese(ultimo.mese)}`, <><Guadagno v={Number(ultimo.rendimentoMensileEuro || 0)} /><span className="block mt-1.5"><Esito perc={ultimo.rendimentoMensilePerc} /></span></>],
          [`Versato ${mese(d.meseContributo)}`, <EuroAmount value={d.contributoMeseCorrente} />],
          [`Guadagno nel ${anno}`, <><Guadagno v={Number(d.CRUSCOTTO_ANNO.rendimentoAnnualeEuro || 0)} /><span className="block mt-1.5"><Esito perc={d.calculatedRendimentoAnnuo} /></span></>],
          [`Versato nel ${anno}`, <EuroAmount value={versatoAnno(d.CRUSCOTTO_ANNO)} />],
        ]} />
      </section>

      <section className={CARD_TELEFONO}>
        <Titolo destra={<MenuPeriodo valore={periodo} onChange={setPeriodo} />}>Valore e versato</Titolo>
        <Grafico className="h-56 mt-4" data={punti} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid {...GRIGLIA} />
          <XAxis {...ASSE_X} dataKey="etichetta" minTickGap={16} />
          <YAxis {...ASSE_Y} width={52} domain={['auto', 'auto']} tickFormatter={(v: number) => formatAxisCompact(v, massimo)} />
          <Tooltip content={({ active, payload }: any) => {
            if (!active || !payload?.length) return null;
            const r = payload[0].payload, stimato = stima && r === punti[punti.length - 1];
            return <Suggerimento titolo={`${r.etichetta}${stimato ? ' (stima)' : ''}`} righe={[
              { nome: 'Valore', valore: `${stimato ? '~ ' : ''}${formatEuro(r.valoreAttualePortafoglio)}`, colore: VALORE },
              { nome: 'Versato', valore: formatEuro(r.importoInvestitoCumulato), colore: VERSATO },
              { nome: 'Guadagno', valore: euroSegno(r.valoreAttualePortafoglio - r.importoInvestitoCumulato) },
            ]} />;
          }} />
          <Area type="monotone" dataKey="valoreAttualePortafoglio" stroke={VALORE} strokeWidth={2.5} fill={VALORE} fillOpacity={0.12} dot={false} />
          <Line type="monotone" dataKey="importoInvestitoCumulato" stroke={VERSATO} strokeWidth={2.5} strokeDasharray="5 5" dot={false} />
        </Grafico>
        <Legenda className="mt-3" voci={[{ nome: 'Valore', colore: VALORE }, { nome: 'Versato', colore: VERSATO, forma: 'tratteggio' }]} />
      </section>

      {macroData.length > 0 && (
        <section className={CARD_TELEFONO}>
          <Titolo>Dove hai investito</Titolo>
          <p className="mt-0.5 text-xs text-ink-soft">Dentro i tipi, fuori i singoli strumenti. Tocca una fetta per vederli.</p>
          <div className="relative h-62 mt-3">
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs font-semibold text-ink-soft">{tipo || 'Versato'}</span>
              <span className="mt-0.5 text-base font-bold font-display tabular-nums text-ink">{formatEuro(alCentro)}</span>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                {([[macroData, 64, 86, 'name'], [detailData, 91, 115, 'tipo']] as const).map(([fette, dentro, fuori, campo]) => (
                  <Pie key={campo} data={fette as any[]} dataKey="value" innerRadius={dentro} outerRadius={fuori} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}
                    onClick={(f: any) => scegliTipo((f.payload ?? f)[campo])}>
                    {(fette as any[]).map((f, i) => <Cell key={i} fill={f.color} opacity={!tipo || f[campo] === tipo ? 1 : 0.25} className="cursor-pointer outline-hidden" />)}
                  </Pie>
                ))}
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 divide-y divide-hairline dark:divide-white/10">
            {macroData.map((m: any) => (
              <li key={m.name}>
                <RigaApribile aperta={tipo === m.name} onApri={() => scegliTipo(m.name)}
                  importo={<span className="max-[374px]:text-xs">{formatEuro(m.value)} <span className="ml-1 text-xs font-medium text-ink-soft">{quota(m.value)}</span></span>}>
                  <span className="flex items-center gap-2 max-[374px]:gap-1.5 min-w-0 flex-1 max-[374px]:text-xs text-sm font-semibold text-ink"><Pallino colore={m.color} />{m.name}</span>
                </RigaApribile>
                {tipo === m.name && (
                  <ul className="pb-3 pl-4 space-y-2">
                    {detailData.filter((s: any) => s.tipo === m.name).map((s: any) => (
                      <li key={s.name} className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="min-w-0 text-ink">{s.name}</span>
                        <span className="shrink-0 font-semibold text-ink tabular-nums">{formatEuro(s.value)} <span className="ml-1 text-xs font-medium text-ink-soft">{quota(s.value)}</span></span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          {commissioni > 0 && <p className="mt-2 text-xs text-ink-soft">Nel totale ci sono anche <span className="tabular-nums">{formatEuro(commissioni)}</span> di commissioni.</p>}
        </section>
      )}

      {anni.length > 0 && (
        <section className={CARD_TELEFONO}>
          <Titolo>Anno per anno</Titolo>
          <ul className="mt-2 divide-y divide-hairline dark:divide-white/10">
            {anni.map(({ r, anno: a, valore, guadagno }) => (
              <li key={a}>
                <button type="button" aria-expanded={annoAperto === a} onClick={() => setAnnoAperto(x => (x === a ? null : a))} className="flex items-center gap-3 w-full py-2.5 text-left cursor-pointer">
                  <span className="flex-1 text-sm font-semibold text-ink">{a}<span className="block text-xs font-normal text-ink-soft">{a === new Date().getFullYear() ? 'fino a oggi' : 'a fine anno'}</span></span>
                  <span className="text-right text-sm font-semibold text-ink tabular-nums">{formatEuro(valore)}<span className={`block text-xs ${coloreSegno(guadagno)}`}>{euroSegno(guadagno)}</span></span>
                  <ChevronDown className={`w-4 h-4 shrink-0 text-ink-soft transition-transform motion-reduce:transition-none ${annoAperto === a ? 'rotate-180' : ''}`} />
                </button>
                {annoAperto === a && (
                  <div className="pb-3.5 text-sm">
                    <p className="flex justify-between gap-3 mb-2.5 text-ink-soft">Versato nell'anno <span className="font-semibold text-ink tabular-nums">{formatEuro(versatoAnno(r))}</span></p>
                    <BarraTipi tipi={TIPI.map(([nome, k]) => ({ tipo: nome, colore: COLORI_ASSET[nome], valore: Number(r[`${k}InvestitoAnno`] || 0) }))} />
                    <table className="w-full mt-2 tabular-nums">
                      <thead><tr className="text-xs text-ink-soft"><th scope="col"><span className="sr-only">Tipo</span></th><th scope="col" className="py-1 pl-3 text-right font-medium">Nell'anno</th><th scope="col" className="py-1 pl-3 text-right font-medium">In tutto</th></tr></thead>
                      <tbody>
                        {TIPI.filter(([, k]) => Number(r[`${k}InvestitoAnno`]) || Number(r[`${k}InvestitoCum`])).map(([nome, k]) => (
                          <tr key={k}>
                            <th scope="row" className="py-1 text-left font-medium text-ink whitespace-nowrap"><span className="inline-flex items-center gap-2"><Pallino colore={COLORI_ASSET[nome]} />{nome}</span></th>
                            <td className="py-1 pl-3 text-right text-ink">{formatEuro(r[`${k}InvestitoAnno`] || 0)}</td>
                            <td className="py-1 pl-3 text-right text-ink">{formatEuro(r[`${k}InvestitoCum`] || 0)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
