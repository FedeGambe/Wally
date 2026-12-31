import CampiMancanti from '../CampiMancanti';
import PiedeModulo from '../PiedeModulo';
import React, { useState } from 'react';
import { Landmark, LineChart, Layers } from 'lucide-react';
import { useFinanceData } from '../../context/FinanceDataContext';
import { ASSET_CLASS, BROKER_INVESTIMENTI, importoGiaInserito, meseLabelBroker, strumentiBroker } from '../../utils/investimentiRicorrenti';
import { formatEuro } from '../../utils/format';
import { MESI_ITALIANI } from '../../utils/date';
import { useDatiBase } from '../../hooks/useDatiBase';
import { useSaveAndPush } from '../../hooks/useSaveAndPush';
import { saveToLocalStorage, Trasferimento } from '../../data/mockData';
import DropdownMenu from '../DropdownMenu';

interface AggiungiInvestimentoUnaTantumFormProps {
  onSaved: () => void;
}


const OPERAZIONI = ['Acquisto', 'Vendita', 'Ribilanciamento'] as const;
type Operazione = typeof OPERAZIONI[number];

/**
 * Investimento una tantum fuori dai preset (Aggiungi Dato → Investimento Una
 * Tantum): broker + strumento + importo, scritto nella riga del mese corrente
 * del tab broker. Se la cella ha già un importo (es. il ricorrente del mese)
 * l'una tantum si accoda, non lo sostituisce.
 * Con "Strumento nuovo" crea prima la colonna dello strumento nel tab
 * (addStrumentoBrokerColumn), con nome e asset class.
 *
 * Vendita: scrive l'incasso netto col segno meno sullo strumento (regola in
 * docs/guide/CALCOLI-PATRIMONIO.md §4). Ribilanciamento: meno su quello
 * venduto e più su quello comprato, in una sola scrittura. Se l'incasso va in
 * banca si aggiunge anche la riga in Trasferimenti.
 */
export default function AggiungiInvestimentoUnaTantumForm({ onSaved }: AggiungiInvestimentoUnaTantumFormProps) {
  const { data, accessToken, spreadsheetId, refreshData } = useFinanceData();
  const [broker, setBroker] = useState('');
  const [strumento, setStrumento] = useState('');
  const [importo, setImporto] = useState('');
  const [nuovo, setNuovo] = useState(false);
  const [assetClass, setAssetClass] = useState('Azioni');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [operazione, setOperazione] = useState<Operazione>('Acquisto');
  const [daComprare, setDaComprare] = useState('');
  const [importoAcquisto, setImportoAcquisto] = useState('');
  const [sposta, setSposta] = useState(false);
  const [contoDa, setContoDa] = useState<string | null>(null);
  const [contoA, setContoA] = useState('');
  const { conti } = useDatiBase();
  const { appendAndPush } = useSaveAndPush();

  const oggi = new Date();
  const meseLabel = meseLabelBroker(oggi);
  const strumentiDisponibili = broker ? strumentiBroker(data, broker) : [];
  const giaPresente = !nuovo && broker && strumento ? importoGiaInserito(data, broker, strumento, meseLabel) : 0;
  const nomeGiaEsistente = nuovo && strumentiDisponibili.some(n => n.trim().toLowerCase() === strumento.trim().toLowerCase());
  const vendita = operazione === 'Vendita';
  const ribilancia = operazione === 'Ribilanciamento';
  const incasso = Number(importo) || 0;
  // Vuoto = si ricompra tutto l'incasso.
  const acquisto = Number(importoAcquisto || importo) || 0;
  // Soldi della vendita che restano liquidi (negativo: ce ne metti di tuoi).
  const liberati = Math.round((incasso - (ribilancia ? acquisto : 0)) * 100) / 100;
  const puoSpostare = (vendita || ribilancia) && liberati > 0;
  const ordinante = contoDa ?? conti.find(c => c === broker) ?? '';
  const trasferisci = puoSpostare && sposta;
  const isValid = broker && strumento.trim() && incasso > 0 && !nomeGiaEsistente
    && (!ribilancia || (daComprare && daComprare !== strumento && acquisto > 0))
    && (!trasferisci || (contoA && contoA !== ordinante));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    if (!spreadsheetId) {
      setError('Manca il foglio Google: collegalo da Impostazioni.');
      return;
    }
    if (!accessToken) {
      setError('L\'accesso a Google è scaduto: esci, rientra e riprova.');
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const { writeInvestimentiRicorrentiToSheet, addStrumentoBrokerColumn } = await import('../../lib/sheetsService');
      if (nuovo) {
        await addStrumentoBrokerColumn(accessToken, spreadsheetId, broker, strumento.trim(), assetClass, meseLabel, incasso);
      } else {
        const voci = [{ strumento: strumento.trim(), importo: vendita || ribilancia ? -incasso : incasso }];
        if (ribilancia) voci.push({ strumento: daComprare, importo: acquisto });
        await writeInvestimentiRicorrentiToSheet(accessToken, spreadsheetId, broker, meseLabel, voci, true);
      }
    } catch (err: any) {
      setError(err?.message || 'Non sono riuscito a scrivere sul foglio Google. Riprova.');
      setIsSaving(false);
      return;
    }
    if (trasferisci) {
      const trasferimento: Trasferimento = {
        id: `manual-${Date.now()}`,
        mese: MESI_ITALIANI[oggi.getMonth()],
        anno: oggi.getFullYear(),
        categoria: 'Vendita investimento',
        contoOrdinante: ordinante,
        contoBeneficiario: contoA,
        importo: liberati
      };
      // Se la riga non arriva sul foglio ci pensa il toast di useSaveAndPush.
      await appendAndPush(() => {
        saveToLocalStorage({ trasferimenti: [...data.trasferimenti, trasferimento] });
      }, [{ tabTitle: 'Trasferimenti', record: trasferimento }]);
    }
    await refreshData();
    setIsSaving(false);
    onSaved();
  };

  const inputClass = "w-full px-3 py-2.5 rounded-xl text-sm bg-canvas dark:bg-white/5 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500";

  const menuStrumento = (label: string, value: string, onSelect: (v: string) => void, options: string[]) => (
    <DropdownMenu icon={LineChart} label={label} accent="sky" fullWidth hideLabel
      placeholder={`${label}...`} value={value} displayValue={value} options={options} onSelect={onSelect} />
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5">
      <div>
        <p className="text-sm font-bold text-ink dark:text-slate-200">{MESI_ITALIANI[oggi.getMonth()]} {oggi.getFullYear()}</p>
        <p className="text-2xs text-ink-soft uppercase tracking-wider font-bold">Operazione fuori dai ricorrenti</p>
      </div>
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-canvas dark:bg-white/5 text-xs font-bold">
        {OPERAZIONI.map(o => (
          <button
            key={o}
            type="button"
            onClick={() => { setOperazione(o); setNuovo(false); setStrumento(''); setDaComprare(''); setSposta(false); }}
            className={`py-1.5 rounded-lg transition-all cursor-pointer ${operazione === o ? 'bg-white dark:bg-white/15 text-ink dark:text-slate-100 shadow-sm' : 'text-ink-soft'}`}
          >
            {o}
          </button>
        ))}
      </div>
      <DropdownMenu
        icon={Landmark}
        label="Broker"
        accent="sky"
        fullWidth
        hideLabel
        placeholder="Broker..."
        value={broker}
        displayValue={broker}
        options={[...BROKER_INVESTIMENTI]}
        onSelect={b => { setBroker(b); setStrumento(''); setDaComprare(''); setContoDa(null); }}
      />
      {broker && operazione === 'Acquisto' && (
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-canvas dark:bg-white/5 text-xs font-bold">
          {[false, true].map(valore => (
            <button
              key={String(valore)}
              type="button"
              onClick={() => { setNuovo(valore); setStrumento(''); }}
              className={`py-1.5 rounded-lg transition-all cursor-pointer ${nuovo === valore ? 'bg-white dark:bg-white/15 text-ink dark:text-slate-100 shadow-sm' : 'text-ink-soft'}`}
            >
              {valore ? 'Strumento nuovo' : 'Strumento esistente'}
            </button>
          ))}
        </div>
      )}
      {nuovo ? (
        <>
          <input
            value={strumento}
            onChange={e => setStrumento(e.target.value)}
            placeholder="Nome dello strumento (es. MSCI EM)"
            aria-label="Nome dello strumento nuovo"
            className={inputClass}
          />
          <DropdownMenu
            icon={Layers}
            label="Asset class"
            accent="sky"
            fullWidth
            hideLabel
            value={assetClass}
            displayValue={assetClass}
            options={ASSET_CLASS}
            onSelect={setAssetClass}
          />
        </>
      ) : !broker ? null : strumentiDisponibili.length === 0 ? (
        <input
          value={strumento}
          onChange={e => setStrumento(e.target.value)}
          placeholder="Nome colonna ETF (riga 1 del tab)"
          aria-label="Strumento"
          className={inputClass}
        />
      ) : (
        menuStrumento(operazione === 'Acquisto' ? 'Strumento' : 'Strumento da vendere', strumento, setStrumento, strumentiDisponibili)
      )}
      <input
        type="number"
        step="0.01"
        min="0.01"
        value={importo}
        onChange={e => setImporto(e.target.value)}
        placeholder={operazione === 'Acquisto' ? 'Importo (€)' : 'Incasso netto della vendita (€)'}
        aria-label={operazione === 'Acquisto' ? 'Importo investimento' : 'Incasso netto della vendita'}
        className={inputClass}
      />
      {ribilancia && broker && (
        <>
          {menuStrumento('Strumento da comprare', daComprare, setDaComprare, strumentiDisponibili.filter(n => n !== strumento))}
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={importoAcquisto}
            onChange={e => setImportoAcquisto(e.target.value)}
            placeholder={incasso > 0 ? `Importo acquisto (vuoto = ${formatEuro(incasso)})` : 'Importo acquisto (€)'}
            aria-label="Importo acquisto"
            className={inputClass}
          />
        </>
      )}
      {(vendita || ribilancia) && incasso > 0 && (
        <p className="text-2xs text-ink-soft">
          {liberati > 0 && <>La liquidità sale di {formatEuro(liberati)}.</>}
          {liberati === 0 && <>Vendi e ricompri la stessa cifra: la liquidità non cambia.</>}
          {liberati < 0 && <>Compri più di quanto vendi: {formatEuro(-liberati)} escono dalla liquidità.</>}
        </p>
      )}
      {puoSpostare && (
        <>
          <label className="flex items-center gap-2 text-xs font-bold text-ink dark:text-slate-200 cursor-pointer">
            <input type="checkbox" checked={sposta} onChange={e => setSposta(e.target.checked)} />
            Sposta {formatEuro(liberati)} su un altro conto
          </label>
          {sposta && (
            <div className="grid grid-cols-2 gap-2">
              <DropdownMenu icon={Landmark} label="Da" accent="sky" fullWidth placeholder="Nessuno"
                value={ordinante} displayValue={ordinante} options={conti} onSelect={setContoDa} />
              <DropdownMenu icon={Landmark} label="A" accent="sky" fullWidth placeholder="Conto..."
                value={contoA} displayValue={contoA} options={conti.filter(c => c !== ordinante)} onSelect={setContoA} />
            </div>
          )}
        </>
      )}
      {operazione === 'Acquisto' && giaPresente !== 0 && (
        <p className="text-2xs text-ink-soft">
          Questo mese ci sono già {formatEuro(giaPresente)}: l'importo si somma
          {Number(importo) > 0 && <> (totale {formatEuro(giaPresente + Number(importo))})</>}.
        </p>
      )}
      {nuovo && broker && strumento.trim() && (
        nomeGiaEsistente ? (
          <p className="text-2xs text-down">"{strumento.trim()}" esiste già nel tab {broker}: usa "Strumento esistente".</p>
        ) : (
          <p className="text-2xs text-ink-soft">
            Verrà aggiunta la colonna "{strumento.trim()}" ({assetClass}) nel tab {broker}, dentro le colonne
            sommate da "Importo investito Mensile", con l'importo nella riga di questo mese.
          </p>
        )
      )}
      <PiedeModulo>
        {error && <p className="text-xs text-down font-semibold">{error}</p>}
        <CampiMancanti campi={[[broker, 'broker'], [strumento.trim(), 'strumento'], [!nomeGiaEsistente, 'un nome non già usato'], [incasso > 0, 'importo'], [!ribilancia || (daComprare && daComprare !== strumento), 'strumento da comprare'], [!ribilancia || acquisto > 0, 'importo da comprare'], [!trasferisci || (contoA && contoA !== ordinante), 'conto di arrivo']]} />
        <button
          type="submit"
          disabled={!isValid || isSaving}
          className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isSaving ? 'Salvataggio...' : vendita ? 'Registra vendita' : ribilancia ? 'Registra ribilanciamento' : nuovo ? 'Crea strumento e aggiungi' : 'Aggiungi investimento'}
        </button>
      </PiedeModulo>
    </form>
  );
}
