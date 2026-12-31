import React, { useEffect, useId, useState } from 'react';
import { Calendar, CreditCard, ArrowRight } from 'lucide-react';
import { useFinanceData } from '../../context/FinanceDataContext';
import { useDatiBase } from '../../hooks/useDatiBase';
import { useSaveAndPush } from '../../hooks/useSaveAndPush';
import { saveToLocalStorage, Trasferimento } from '../../data/mockData';
import { MESI_ITALIANI } from '../../utils/date';
import CampiMancanti from '../CampiMancanti';
import PiedeModulo from '../PiedeModulo';
import DropdownMenu from '../DropdownMenu';
import AmountHero from '../AmountHero';
import ContantiBreakdown, { EMPTY_CONTANTI_COUNTS, contantiTotal, type ContantiCounts } from '../ContantiBreakdown';

interface AggiungiTrasferimentoFormProps {
  onSaved: () => void;
  /** Valori di partenza (es. da un movimento bancario da confermare). */
  iniziale?: { meseIdx?: number; anno?: number; contoOrdinante?: string; contoBeneficiario?: string; importo?: number };
}

/** Voce dei menu conto per lasciarlo vuoto: basta uno dei due conti. */
const NESSUNO = 'Nessuno';

/**
 * Form "Aggiungi Trasferimento". Basta uno dei due conti (es. soldi arrivati
 * da fuori o usciti verso un conto che non è in app); l'altro può restare
 * "Nessuno" e nel foglio la cella resta vuota.
 * Resta un log puro dei movimenti tra conti: NON aggiorna i saldi mostrati in
 * Patrimonio (che restano uno snapshot letto dal foglio Google) — decisione
 * presa per evitare doppio conteggio finché non si definisce una logica di
 * sincronizzazione tra le due cose.
 */
export default function AggiungiTrasferimentoForm({ onSaved, iniziale }: AggiungiTrasferimentoFormProps) {
  const categoriaId = useId();
  const importoId = useId();
  const { data } = useFinanceData();
  const { conti } = useDatiBase();
  const { appendAndPush, isSaving, error } = useSaveAndPush();

  const oggi = new Date();
  const meseDiversoIniziale = iniziale?.meseIdx !== undefined
    && (iniziale.meseIdx !== oggi.getMonth() || (iniziale.anno ?? oggi.getFullYear()) !== oggi.getFullYear());
  const [useMeseDiverso, setUseMeseDiverso] = useState(meseDiversoIniziale);
  const [meseIdx, setMeseIdx] = useState(iniziale?.meseIdx ?? oggi.getMonth());
  const [anno, setAnno] = useState(iniziale?.anno ?? oggi.getFullYear());
  const [categoria, setCategoria] = useState('Trasferimento');
  // Da un movimento della banca il lato che la banca non conosce resta
  // "Nessuno": prima diventava il primo conto della lista (Contanti) e
  // l'importo si azzerava, ricalcolato dalle banconote ancora a zero.
  const [contoOrdinante, setContoOrdinante] = useState(iniziale ? (iniziale.contoOrdinante || '') : (conti[0] || ''));
  const [contoBeneficiario, setContoBeneficiario] = useState(iniziale ? (iniziale.contoBeneficiario || '') : (conti[1] || conti[0] || ''));
  const [importo, setImporto] = useState(iniziale?.importo ? String(iniziale.importo) : '');
  const [contantiCounts, setContantiCounts] = useState<ContantiCounts>(EMPTY_CONTANTI_COUNTS);

  const coinvolgeContanti = (contoBeneficiario === 'Contanti' || contoOrdinante === 'Contanti') && contoOrdinante !== contoBeneficiario;

  // L'Importo deve corrispondere alla composizione di banconote scelta: lo
  // ricalcoliamo automaticamente ogni volta che il trasferimento coinvolge
  // Contanti (anche appena selezionato, per non lasciare visibile un importo
  // digitato a mano prima del cambio conto). Il campo Importo diventa di sola
  // lettura in quel caso (vedi JSX più sotto).
  // Con un importo già dato (movimento della banca) lo si tiene finché non si
  // indica almeno una banconota.
  useEffect(() => {
    if (!coinvolgeContanti) return;
    const totale = contantiTotal(contantiCounts);
    if (totale > 0 || !iniziale?.importo) setImporto(String(totale));
  }, [coinvolgeContanti, contantiCounts, iniziale?.importo]);

  const contiUguali = Boolean(contoOrdinante) && contoOrdinante === contoBeneficiario;
  const isValid = Boolean((contoOrdinante || contoBeneficiario) && !contiUguali && Number(importo) > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    const nuovoTrasferimento: Trasferimento = {
      id: `manual-${Date.now()}`,
      mese: MESI_ITALIANI[useMeseDiverso ? meseIdx : oggi.getMonth()],
      anno: useMeseDiverso ? anno : oggi.getFullYear(),
      categoria: categoria.trim() || 'Trasferimento',
      contoOrdinante,
      contoBeneficiario,
      importo: Number(importo)
    };

    // Trasferimento che coinvolge Contanti: se Contanti è il beneficiario le
    // banconote entrano nel portafoglio (delta positivo, es. prelievo
    // bancomat), se è l'ordinante escono (delta negativo, es. versamento in
    // banca). Non può essere entrambi: la validazione sopra impone conti diversi.
    const segno = contoBeneficiario === 'Contanti' ? 1 : contoOrdinante === 'Contanti' ? -1 : 0;
    const contantiDelta = segno !== 0
      ? Object.fromEntries(Object.entries(contantiCounts).filter(([, n]) => n > 0).map(([denom, n]) => [denom, n * segno]))
      : undefined;

    const ok = await appendAndPush(() => {
      saveToLocalStorage({ trasferimenti: [...data.trasferimenti, nuovoTrasferimento] });
    }, [{ tabTitle: 'Trasferimenti', record: nuovoTrasferimento }], contantiDelta && Object.keys(contantiDelta).length > 0 ? contantiDelta : undefined);
    if (ok) onSaved();
  };

  const inputClass = "w-full px-3 py-2.5 rounded-xl text-sm bg-canvas dark:bg-white/5 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-accent [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:m-0";
  const labelClass = "block text-2xs font-bold text-ink-soft uppercase mb-1.5 tracking-wider";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <AmountHero
        id={importoId}
        label="Importo"
        value={importo}
        onChange={setImporto}
        readOnly={coinvolgeContanti}
        readOnlyNote="Calcolato dalle banconote indicate qui sotto"
      />

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className={labelClass}>Mese</label>
          <label className="flex items-center gap-1.5 text-2xs font-semibold text-ink-soft cursor-pointer select-none">
            <input type="checkbox" checked={useMeseDiverso} onChange={e => setUseMeseDiverso(e.target.checked)} className="cursor-pointer" />
            Mese diverso da quello corrente
          </label>
        </div>
        {useMeseDiverso ? (
          <div className="grid grid-cols-2 gap-3">
            <DropdownMenu
              icon={Calendar}
              label="Mese"
              accent="teal"
              fullWidth
              hideLabel
              borderless
              value={MESI_ITALIANI[meseIdx]}
              displayValue={MESI_ITALIANI[meseIdx]}
              options={MESI_ITALIANI}
              onSelect={m => setMeseIdx(MESI_ITALIANI.indexOf(m))}
            />
            <input type="number" value={anno} onChange={e => setAnno(Number(e.target.value))} aria-label="Anno" className={inputClass} />
          </div>
        ) : (
          <div className={`${inputClass} bg-canvas dark:bg-white/10 text-ink-soft dark:text-slate-400`}>
            {MESI_ITALIANI[oggi.getMonth()]} {oggi.getFullYear()}
          </div>
        )}
      </div>

      <div>
        <label htmlFor={categoriaId} className={labelClass}>Categoria</label>
        <input
          id={categoriaId}
          type="text"
          value={categoria}
          onChange={e => setCategoria(e.target.value)}
          placeholder="Trasferimento"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Conto Ordinante</label>
        <DropdownMenu
          icon={CreditCard}
          label="Conto Ordinante"
          accent="teal"
          fullWidth
          hideLabel
          borderless
          value={contoOrdinante || NESSUNO}
          displayValue={contoOrdinante || NESSUNO}
          options={[NESSUNO, ...conti]}
          onSelect={c => setContoOrdinante(c === NESSUNO ? '' : c)}
        />
      </div>

      <div>
        <label className={labelClass}>Conto Beneficiario</label>
        <DropdownMenu
          icon={ArrowRight}
          label="Conto Beneficiario"
          accent="teal"
          fullWidth
          hideLabel
          borderless
          value={contoBeneficiario || NESSUNO}
          displayValue={contoBeneficiario || NESSUNO}
          options={[NESSUNO, ...conti]}
          onSelect={c => setContoBeneficiario(c === NESSUNO ? '' : c)}
        />
        {contiUguali && (
          <p className="text-2xs text-down font-semibold mt-1">Conto ordinante e beneficiario devono essere diversi.</p>
        )}
        {!contoOrdinante && !contoBeneficiario && (
          <p className="text-2xs text-down font-semibold mt-1">Scegli almeno uno dei due conti.</p>
        )}
      </div>

      {coinvolgeContanti && (
        <ContantiBreakdown
          value={contantiCounts}
          onChange={setContantiCounts}
          hint={contoBeneficiario === 'Contanti' ? 'Banconote entrate nel portafoglio' : 'Banconote uscite dal portafoglio'}
        />
      )}

      <PiedeModulo>
        {error && <p className="text-xs text-down font-semibold">{error}</p>}
        <CampiMancanti campi={[[Number(importo) > 0, 'importo'], [contoOrdinante || contoBeneficiario, 'almeno un conto'], [!contiUguali, 'due conti diversi']]} />
        <button
          type="submit"
          disabled={!isValid || isSaving}
          className="w-full py-3 bg-accent-strong hover:brightness-110 text-white font-bold text-sm rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isSaving ? 'Salvataggio...' : 'Aggiungi Trasferimento'}
        </button>
      </PiedeModulo>
    </form>
  );
}
