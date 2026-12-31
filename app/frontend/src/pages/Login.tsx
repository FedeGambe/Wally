/**
 * Pagina "Login": schermata di accesso mostrata quando l'utente non è ancora autenticato.
 * Non gestisce sessione/token: al click su "Accedi con Google" chiama googleSignIn()
 * (src/lib/googleAuth.ts, basato su Firebase Auth con provider Google) e, se l'accesso va a buon
 * fine, passa email/token/foto/nome al callback onLogin ricevuto da App.tsx, che è il vero
 * proprietario dello stato di autenticazione (dove viene anche eventualmente salvato il
 * "ricorda dispositivo"). NON dura 7 giorni a prescindere: il token OAuth scade dopo ~1 ora,
 * e viene rinnovato in silenzio SOLO quando l'utente interagisce con l'app (click — vedi
 * l'effect in App.tsx che chiama silentTokenRefresh). Se il dispositivo resta inattivo/la
 * scheda chiusa per più di ~50 minuti, al ritorno serve un nuovo click di login (vedi
 * googleAuth.ts per i dettagli e il perché).
 *
 * In alternativa si entra con Face ID o impronta (src/lib/passkey.ts), dopo averli attivati una
 * volta in Impostazioni: lì la sessione dura 12 ore e Google non serve.
 */
import React, { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Fingerprint, ShieldCheck } from 'lucide-react';
import LogoWally from '../components/LogoWally';
import { googleSignIn } from '../lib/googleAuth';
import { entraConPasskey, messaggioPasskey, passkeyAttiva, passkeyDisponibile, preparaIngresso } from '../lib/passkey';
import { dispositivoRicordato, ricordaDispositivo } from '../lib/datiLocali';

interface LoginProps {
  onLogin: (email: string, token: string, photo?: string | null, name?: string | null) => void;
  onDemo: () => void;
}

const PRINCIPALE = 'bg-accent-strong hover:brightness-110 text-white';
const SECONDARIO = 'border border-white/15 text-slate-50 hover:bg-white/5';

export default function Login({ onLogin, onDemo }: LoginProps) {
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [errMessage, setErrMessage] = useState<string | null>(null);

  // Dove la passkey è già stata usata il suo pulsante è quello in evidenza, altrove lo è Google.
  const [prima] = useState(() => passkeyDisponibile() && passkeyAttiva());
  useEffect(() => { if (passkeyDisponibile()) preparaIngresso(); }, []);

  const handlePasskeyClick = async () => {
    setIsLoggingIn(true);
    setErrMessage(null);
    try {
      const s = await entraConPasskey();
      onLogin(s.email, s.token);
    } catch (e) {
      setErrMessage(messaggioPasskey(e));
      preparaIngresso();
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Avvia il popup di login Google (Firebase). googleSignIn() ritorna null se l'utente chiude/annulla
  // il popup (non è un errore), altrimenti restituisce l'utente Firebase + l'accessToken OAuth di
  // Google necessario per leggere/scrivere lo spreadsheet (vedi googleAuth.ts: questo token scade
  // dopo ~1h e viene ri-verificato altrove con una finestra di validità di 50 minuti).
  const handleLoginClick = async () => {
    setIsLoggingIn(true);
    setErrMessage(null);
    try {
      const res = await googleSignIn();
      if (res) {
        onLogin(
          res.user.email || '',
          res.accessToken,
          res.user.photoURL,
          res.user.displayName
        );
      } else {
        setErrMessage('Accesso annullato.');
      }
    } catch (err: any) {
      console.error(err);
      setErrMessage(`Non sono riuscito a farti entrare: ${err?.message || 'riprova'}`);
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Sempre in versione scura, sul motivo animato di marca: la classe `dark` qui fa valere i token del tema scuro
  // anche se l'utente ha scelto quello chiaro per l'app.
  return (
    <MotionConfig reducedMotion="user">
      <main className="dark relative min-h-dvh text-slate-50 flex flex-col items-center gap-6 md:gap-10 px-6 py-6">
        <img src="/icon/sfondo.svg" alt="" className="fixed inset-0 -z-10 w-full h-full object-cover object-bottom" />
        {/* mt-auto qui e nel footer: contenuto centrato, footer in fondo alla pagina */}
        <p className="mt-auto inline-flex items-center gap-2 bg-accent/10 border border-accent/20 px-3.5 py-1.5 rounded-full text-accent text-sm font-semibold">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          Accesso Riservato Privato
        </p>
        {/* Logo verticale completo: le barre entrano, si riempiono, poi sale il nome (brand) */}
        <h1 className="shrink-0">
          <img src="/icon/intro.svg" alt="Wally" className="h-[30dvh] md:h-[38dvh] w-auto" />
        </h1>

        <div className="w-full max-w-sm text-center">
          <p className="text-lg md:text-xl font-display text-slate-300 text-balance">Sai sempre dove sono i tuoi soldi.</p>

          <div className="mt-8 space-y-3">
            {errMessage && (
              <div role="alert" className="p-3 bg-down/15 border border-down/30 text-down text-sm rounded-xl">
                {errMessage}
              </div>
            )}

            {passkeyDisponibile() && (
              <button
                type="button"
                onClick={handlePasskeyClick}
                disabled={isLoggingIn}
                className={`w-full disabled:opacity-50 text-sm font-semibold py-3.5 px-4 rounded-xl transition flex items-center justify-center gap-2.5 cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${prima ? PRINCIPALE : SECONDARIO}`}
              >
                <Fingerprint className="w-4.5 h-4.5" aria-hidden="true" />
                Entra con Face ID o impronta
              </button>
            )}

            <button
              type="button"
              onClick={handleLoginClick}
              disabled={isLoggingIn}
              className={`w-full disabled:opacity-50 text-sm font-semibold py-3.5 px-4 rounded-xl transition flex items-center justify-center gap-2.5 cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${prima ? SECONDARIO : PRINCIPALE}`}
            >
              {isLoggingIn ? (
                <>
                  <LogoWally animazione="caricamento" className="h-5 w-auto" />
                  <span>Accesso in corso...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 fill-current" aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  <span>Accedi con Google</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onDemo}
              className="w-full py-3.5 px-4 rounded-xl border border-white/15 text-sm font-semibold text-slate-50 hover:bg-white/5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Entra in demo (dati fittizi)
            </button>

            {/* Se deselezionata il token non viene mai scritto in localStorage: la sessione
                finisce al primo reload (vedi storeSignInResult in googleAuth.ts). */}
            <label className="flex items-center justify-center gap-2.5 min-h-9 pt-2 text-sm text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                defaultChecked={dispositivoRicordato()}
                onChange={(e) => ricordaDispositivo(e.target.checked)}
                className="w-4.5 h-4.5 shrink-0 accent-accent-strong cursor-pointer"
              />
              Ricorda questo dispositivo
            </label>
          </div>
        </div>

        <footer className="mt-auto text-center text-xs text-slate-400 space-y-1">
          <p>© {new Date().getFullYear()} Federico Gamberini</p>
          <p className="max-md:hidden">Vercel Host Prerendered · Google Sheets TLS 1.3</p>
        </footer>
      </main>
    </MotionConfig>
  );
}
