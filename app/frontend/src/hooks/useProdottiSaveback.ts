import { useEffect, useState } from 'react';
import { useFinanceData } from '../context/FinanceDataContext';

/**
 * Strumenti Trade Republic in cui può andare il saveback, letti dal foglio, e
 * quello scelto (di default l'ultimo usato). `prodotti` è null finché non
 * arrivano o se la lettura fallisce: in quel caso `errore` dice perché.
 */
export function useProdottiSaveback() {
  const { accessToken, spreadsheetId } = useFinanceData();
  const [prodotti, setProdotti] = useState<string[] | null>(null);
  const [prodotto, setProdotto] = useState('');
  const [errore, setErrore] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken || !spreadsheetId) return;
    let attivo = true;
    setErrore(null);
    import('../lib/sheetsService')
      .then(({ fetchProdottiSaveback }) => fetchProdottiSaveback(accessToken, spreadsheetId))
      .then(({ prodotti, ultimo }) => {
        if (!attivo) return;
        setProdotti(prodotti);
        setProdotto(ultimo && prodotti.includes(ultimo) ? ultimo : '');
      })
      .catch((e: any) => {
        if (!attivo) return;
        setProdotti(null);
        setErrore(e?.message || 'Non sono riuscito a leggere gli strumenti dal foglio Google.');
      });
    return () => { attivo = false; };
  }, [accessToken, spreadsheetId]);

  return { prodotti, prodotto, setProdotto, errore };
}
