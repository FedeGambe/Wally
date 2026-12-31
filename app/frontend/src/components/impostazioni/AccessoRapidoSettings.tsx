import React, { useCallback, useEffect, useState } from 'react';
import { Fingerprint, Trash2 } from 'lucide-react';
import { useFinanceData } from '../../context/FinanceDataContext';
import {
  elencoPasskey, eSessionePasskey, messaggioPasskey, passkeyDisponibile, preparaRegistrazione, registraPasskey, togliPasskey,
  type DispositivoPasskey
} from '../../lib/passkey';

/**
 * Card "Face ID e impronta" di Impostazioni: attiva l'accesso senza Google su
 * questo dispositivo e mostra quelli già attivi, da togliere se se ne perde uno.
 * `compatto`: dentro una voce dell'elenco su telefono, senza card né titolo.
 */
export default function AccessoRapidoSettings({ compatto = false }: { compatto?: boolean }) {
  const { accessToken } = useFinanceData();
  const [dispositivi, setDispositivi] = useState<DispositivoPasskey[] | null>(null);
  const [messaggio, setMessaggio] = useState<{ testo: string; errore: boolean } | null>(null);
  const [inCorso, setInCorso] = useState(false);
  const [daTogliere, setDaTogliere] = useState<string | null>(null);
  const conGoogle = !!accessToken && !eSessionePasskey(accessToken);

  const carica = useCallback(async () => {
    if (!accessToken) return;
    if (conGoogle && passkeyDisponibile()) preparaRegistrazione(accessToken);
    try {
      setDispositivi(await elencoPasskey(accessToken));
    } catch (e) {
      setMessaggio({ testo: messaggioPasskey(e) || '', errore: true });
    }
  }, [accessToken, conGoogle]);
  useEffect(() => { carica(); }, [carica]);

  const esegui = async (lavoro: () => Promise<unknown>, fatto: string) => {
    setInCorso(true);
    setMessaggio(null);
    try {
      await lavoro();
      setMessaggio({ testo: fatto, errore: false });
    } catch (e) {
      const testo = messaggioPasskey(e);
      if (testo) setMessaggio({ testo, errore: true });
    } finally {
      setInCorso(false);
      setDaTogliere(null);
    }
  };

  const attiva = () => esegui(async () => {
    await registraPasskey(accessToken!);
    await carica();
  }, 'Attivato: la prossima volta entri senza Google.');

  // L'elenco si aggiorna qui, senza richiederlo: togliendo il dispositivo con cui si è entrati la sessione non vale più.
  const togli = (id: string) => esegui(async () => {
    await togliPasskey(accessToken!, id);
    setDispositivi(d => d && d.filter(x => x.id !== id));
  }, 'Dispositivo tolto.');

  return (
    <div className={compatto ? '' : 'bg-white dark:bg-white/5 p-6 rounded-3xl border border-hairline dark:border-white/10 shadow-sm'}>
      {!compatto && (
        <div className="flex items-center gap-2 mb-1">
          <Fingerprint className="w-5 h-5 text-accent" />
          <h2 className="font-bold text-lg font-display text-ink dark:text-slate-100">Face ID e impronta</h2>
        </div>
      )}
      <p className="text-xs text-ink-soft mb-4 leading-relaxed">
        Entri in Wally con il volto o l'impronta, senza passare da Google, e resti dentro per 12 ore.
        Il volto e l'impronta non escono mai dal dispositivo.
      </p>

      {!accessToken ? (
        <p className="text-sm text-ink-soft">Si attiva dopo l'accesso con Google.</p>
      ) : (
        <>
          {dispositivi && dispositivi.length > 0 && (
            <ul className="mb-4 space-y-2">
              {dispositivi.map(d => (
                <li key={d.id} className="flex items-center gap-3 p-4 rounded-2xl border border-hairline dark:border-white/10">
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-bold text-ink dark:text-slate-200">{d.dispositivo}</span>
                    <span className="block text-xs text-ink-soft">
                      Attivo dal {d.creataIl.split('-').reverse().join('/')}
                      {d.sito !== window.location.hostname && `, su ${d.sito}`}
                    </span>
                  </span>
                  {daTogliere === d.id ? (
                    <button type="button" disabled={inCorso} onClick={() => togli(d.id)}
                      className="min-h-11 px-3 rounded-xl bg-down/15 text-down text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0">
                      Conferma: togli
                    </button>
                  ) : (
                    <button type="button" disabled={inCorso} onClick={() => setDaTogliere(d.id)} aria-label={`Togli ${d.dispositivo}`}
                      className="w-11 h-11 rounded-xl text-ink-soft hover:text-down flex items-center justify-center cursor-pointer disabled:opacity-50 shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {!passkeyDisponibile() ? (
            <p className="text-sm text-ink-soft">Questo browser non permette l'accesso con volto o impronta.</p>
          ) : conGoogle ? (
            <button type="button" disabled={inCorso} onClick={() => attiva()}
              className="w-full min-h-11 px-4 py-2.5 rounded-xl bg-accent-strong text-white text-sm font-bold cursor-pointer hover:opacity-90 disabled:opacity-50">
              {inCorso ? 'Un momento…' : 'Attiva su questo dispositivo'}
            </button>
          ) : (
            <p className="text-xs text-ink-soft">Per aggiungere un altro dispositivo, su quello entra con Google e torna qui.</p>
          )}
        </>
      )}
      {messaggio && messaggio.testo && (
        <p role="status" className={`mt-3 text-xs font-semibold ${messaggio.errore ? 'text-down' : 'text-up'}`}>{messaggio.testo}</p>
      )}
    </div>
  );
}
