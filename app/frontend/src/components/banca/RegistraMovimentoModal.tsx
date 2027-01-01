import React, { useState } from 'react';
import { Check, ArrowDownRight, ArrowUpRight, ArrowLeftRight, LineChart } from 'lucide-react';
import Modal from '../Modal';
import AggiungiUscitaForm from '../uscite/AggiungiUscitaForm';
import AggiungiEntrataForm from '../entrate/AggiungiEntrataForm';
import AggiungiTrasferimentoForm from '../trasferimenti/AggiungiTrasferimentoForm';
import RegistraSavebackForm from './RegistraSavebackForm';
import { formatEuro } from '../../utils/format';
import type { MovimentoDaConfermare } from '../../hooks/useMovimentiBanca';

type Tipo = 'uscita' | 'entrata' | 'trasferimento' | 'saveback';

interface RegistraMovimentoModalProps {
  movimento: MovimentoDaConfermare | null;
  onClose: () => void;
  onRegistrato: (m: MovimentoDaConfermare) => void | Promise<void>;
}

// Colori del tipo selezionato: gli stessi del pulsante "Aggiungi" di ogni modulo.
const TIPI: { id: Tipo; label: string; icon: React.ComponentType<{ className?: string }>; attivo: string }[] = [
  { id: 'uscita', label: 'Uscita', icon: ArrowDownRight, attivo: 'bg-orange-700 text-white' },
  { id: 'entrata', label: 'Entrata', icon: ArrowUpRight, attivo: 'bg-emerald-400 text-slate-950' },
  { id: 'trasferimento', label: 'Trasferimento', icon: ArrowLeftRight, attivo: 'bg-accent-strong text-white' },
  { id: 'saveback', label: 'Saveback', icon: LineChart, attivo: 'bg-sky-700 text-white' }
];

/**
 * Registra un movimento bancario "da confermare" con gli STESSI moduli di
 * "Aggiungi Dato", precompilati con data, conto e importo della banca: resta
 * da scegliere categoria e descrizione. Il tipo proposto segue il segno (o la
 * regola che l'ha riconosciuto, es. Stipendio → Entrata) e si può cambiare.
 * Gli accrediti di Trade Republic possono essere anche un Saveback, che va
 * negli investimenti e non tra le entrate.
 * Se sembra già inserito a mano, prima mostra il record trovato accanto al
 * movimento: "È la stessa" lo segna senza aggiungere niente, altrimenti si
 * passa ai moduli.
 */
export default function RegistraMovimentoModal({ movimento, onClose, onRegistrato }: RegistraMovimentoModalProps) {
  return (
    <Modal isOpen={Boolean(movimento)} onClose={onClose} title={movimento?.giaInserito ? 'Già inserito?' : 'Registra movimento'} borderless fullScreenOnMobile>
      {/* key: il contenuto riparte da zero per ogni movimento aperto */}
      {movimento && <Contenuto key={movimento.movimento.id} m={movimento} onRegistrato={() => onRegistrato(movimento)} />}
    </Modal>
  );
}

function Contenuto({ m, onRegistrato }: { m: MovimentoDaConfermare; onRegistrato: () => void | Promise<void> }) {
  const { movimento, proposta } = m;
  // L'altro lato di un trasferimento: dalla regola se lo sa, altrimenti dal
  // conto nominato nella causale (es. "... PER Accredito Scalable").
  const altroConto = (proposta?.tipo === 'trasferimento'
    ? (movimento.importo < 0 ? proposta.contoBeneficiario : proposta.contoOrdinante)
    : '') || m.contoNellaCausale;
  const tipoProposto: Tipo = proposta?.tipo === 'trasferimento' ? 'trasferimento'
    : proposta?.tipo === 'entrata' || movimento.importo > 0 ? 'entrata' : 'uscita';
  const [tipo, setTipo] = useState<Tipo>(tipoProposto);

  const [confronto, setConfronto] = useState(Boolean(m.giaInserito));

  const [anno, mese] = movimento.data.split('-').map(Number);
  const importo = Math.abs(movimento.importo);
  // La banca non dà la causale: che sia un saveback lo sa solo l'utente.
  const puoEssereSaveback = movimento.conto === 'Trade Republic' && movimento.importo > 0;
  const tipi = TIPI.filter(t => t.id !== 'saveback' || puoEssereSaveback);

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-2xl bg-canvas dark:bg-white/5 text-xs text-ink-soft leading-relaxed">
        <div className="flex items-center justify-between gap-3 mb-1">
          <span className="font-bold text-ink dark:text-slate-200">
            {movimento.conto} · {m.dataProbabile.split('-').reverse().join('/')}
            {m.dataProbabile !== movimento.data && (
              <span className="font-normal"> (in banca il {movimento.data.split('-').reverse().join('/')})</span>
            )}
          </span>
          <span className={`font-bold ${movimento.importo < 0 ? 'text-down' : 'text-up'}`}>{formatEuro(movimento.importo)}</span>
        </div>
        {movimento.descrizione || 'La banca non indica la causale (pagamento con carta).'}
      </div>

      {confronto ? <Confronto m={m} onStessa={onRegistrato} onDiversa={() => setConfronto(false)} /> : <>
      <div className={`grid gap-2 ${puoEssereSaveback ? 'grid-cols-2' : 'grid-cols-3'}`} role="tablist">
        {tipi.map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tipo === t.id}
              onClick={() => setTipo(t.id)}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                tipo === t.id ? t.attivo : 'bg-canvas dark:bg-white/10 text-ink-soft hover:text-ink dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tipo === 'uscita' && (
        <AggiungiUscitaForm
          onSaved={onRegistrato}
          iniziale={{ data: m.dataProbabile, conto: movimento.conto, importo, descrizione: m.descrizioneBreve }}
        />
      )}
      {tipo === 'entrata' && (
        <AggiungiEntrataForm
          onSaved={onRegistrato}
          iniziale={{ meseIdx: mese - 1, anno, conto: movimento.conto, importo, categoria: proposta?.tipo === 'entrata' ? proposta.categoria : undefined }}
        />
      )}
      {tipo === 'trasferimento' && (
        <AggiungiTrasferimentoForm
          onSaved={onRegistrato}
          iniziale={{
            meseIdx: mese - 1,
            anno,
            importo,
            // Il lato noto è il conto del movimento; l'altro è altroConto, se si sa.
            contoOrdinante: movimento.importo < 0 ? movimento.conto : altroConto,
            contoBeneficiario: movimento.importo > 0 ? movimento.conto : altroConto
          }}
        />
      )}
      {tipo === 'saveback' && (
        <RegistraSavebackForm onSaved={onRegistrato} iniziale={{ meseIdx: mese - 1, anno, importo }} />
      )}
      </>}
    </div>
  );
}

/** Il record inserito a mano che sembra già questo movimento, e la scelta. */
function Confronto({ m, onStessa, onDiversa }: { m: MovimentoDaConfermare; onStessa: () => void; onDiversa: () => void }) {
  const r = m.recordInserito;
  const entrata = m.movimento.importo > 0;
  const righe: [string, string | undefined][] = r ? [
    [r.data ? 'Data' : 'Mese', r.data || [r.mese, r.anno].filter(Boolean).join(' ')],
    ['Categoria', [r.macroCategoria, r.categoria].filter(Boolean).join(' · ')],
    ['Conto', r.conto],
    ['Dettagli', r.dettagli]
  ] : [];
  return (
    <>
      <section className="p-4 rounded-2xl bg-orange-50 dark:bg-orange-500/10">
        <h3 className="text-xs font-semibold text-orange-700 dark:text-orange-400">{entrata ? 'Entrata' : 'Spesa'} già in Wally</h3>
        <div className="mt-1 flex items-baseline justify-between gap-3 text-base font-bold text-ink dark:text-slate-100">
          <span className="min-w-0 break-words">{r?.descrizione || r?.categoria || m.giaInserito}</span>
          {r?.importo !== undefined && <span className="shrink-0 tabular-nums">{formatEuro(r.importo)}</span>}
        </div>
        <dl className="mt-3 space-y-1.5 text-sm">
          {righe.filter(([, valore]) => valore).map(([nome, valore]) => (
            <div key={nome} className="flex justify-between gap-3">
              <dt className="text-ink-soft dark:text-slate-400">{nome}</dt>
              <dd className="min-w-0 text-right font-semibold text-ink dark:text-slate-200 break-words">{valore}</dd>
            </div>
          ))}
        </dl>
      </section>
      <p className="text-xs text-ink-soft dark:text-slate-400">
        Abbinata perché ha lo stesso conto, lo stesso importo e {entrata ? 'un mese uguale o vicino' : 'una data vicina'}.
      </p>
      <div className="grid gap-2">
        <button type="button" onClick={onStessa} className="flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-xl bg-orange-700 hover:bg-orange-800 text-white text-sm font-bold cursor-pointer">
          <Check className="w-4 h-4" strokeWidth={3} />
          È la stessa, non aggiungere niente
        </button>
        <button type="button" onClick={onDiversa} className="min-h-11 px-4 py-2.5 rounded-xl bg-canvas dark:bg-white/10 text-ink dark:text-slate-200 text-sm font-bold cursor-pointer">
          È un'altra, registrala
        </button>
      </div>
    </>
  );
}
