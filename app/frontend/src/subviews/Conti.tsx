import InvestimentiResoconto from '../components/investimenti/InvestimentiResoconto';
import DettaglioConto from '../components/investimenti/DettaglioConto';

export type ContoAttivo = 'resoconto' | 'scalable' | 'trade';

const SCHEDE: [ContoAttivo, string][] = [['resoconto', 'Resoconto'], ['scalable', 'Scalable Capital'], ['trade', 'Trade Republic']];

/**
 * Sotto-vista "Conti" della pagina Investimenti: Resoconto (i due broker a confronto) e una scheda
 * per ciascun conto (DettaglioConto). Gli interessi sulla liquidità sono in Patrimonio.
 */
export default function Conti({ activeConto, setActiveConto, scalableMensile, tradeMensile }: {
  activeConto: ContoAttivo;
  setActiveConto: (conto: ContoAttivo) => void;
  /** Tutte le righe mensili dei due broker */
  scalableMensile: any[];
  tradeMensile: any[];
}) {
  return (
    <div className="space-y-6 text-left animate-fadeIn">
      <div className="flex border-b border-hairline dark:border-slate-800/60 gap-6 mb-6 select-none outline-hidden overflow-x-auto">
        {SCHEDE.map(([id, etichetta]) => (
          <button
            key={id}
            onClick={() => setActiveConto(id)}
            className={`pb-3 text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeConto === id
                ? 'border-sky-600 text-sky-600 dark:text-sky-400 dark:border-sky-400'
                : 'border-transparent text-ink-soft hover:text-ink dark:hover:text-slate-200'
            }`}
          >
            {etichetta}
          </button>
        ))}
      </div>

      {activeConto === 'resoconto'
        ? <InvestimentiResoconto scalableMensile={scalableMensile} tradeMensile={tradeMensile} />
        : <DettaglioConto key={activeConto} conto={activeConto} mensile={activeConto === 'trade' ? tradeMensile : scalableMensile} />}
    </div>
  );
}
