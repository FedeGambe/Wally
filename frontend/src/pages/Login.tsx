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
 */
import React, { useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { googleSignIn } from '../lib/googleAuth';

interface LoginProps {
  onLogin: (email: string, token: string, photo?: string | null, name?: string | null) => void;
  onDemo: () => void;
}

// Le cinque barre del logo (stesse coordinate di public/icon/app-icon-solo.png), bianche.
// `y` = bordo in alto, `taglio` = dove finisce la parte chiara, `fondo` = bordo in basso.
const BARRE = [
  { x: 268, y: 320, taglio: 423, fondo: 625 },
  { x: 423, y: 383, taglio: 567, fondo: 895 },
  { x: 586, y: 228, taglio: 403, fondo: 989 },
  { x: 748, y: 320, taglio: 567, fondo: 895 },
  { x: 910, y: 253, taglio: 360, fondo: 692 },
];

// Parallelogramma largo 102 col lato destro più basso di 63, come nel logo.
const barra = (x: number, alto: number, basso: number) =>
  `${x},${alto} ${x + 102},${alto + 63} ${x + 102},${basso + 63} ${x},${basso}`;

export default function Login({ onLogin, onDemo }: LoginProps) {
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [errMessage, setErrMessage] = useState<string | null>(null);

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
        setErrMessage('Autenticazione annullata.');
      }
    } catch (err: any) {
      console.error(err);
      setErrMessage(`Errore di login: ${err?.message || 'Sconosciuto'}`);
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Sempre in versione scura, sullo sfondo dell'app (disegnato da App.tsx): la classe `dark` qui fa valere i token del tema scuro
  // anche se l'utente ha scelto quello chiaro per l'app.
  return (
    <MotionConfig reducedMotion="user">
      <main className="dark min-h-dvh text-slate-50 flex flex-col items-center gap-6 md:gap-10 px-6 py-6">
        {/* mt-auto qui e nel footer: contenuto centrato, footer in fondo alla pagina */}
        <p className="mt-auto inline-flex items-center gap-2 bg-accent/10 border border-accent/20 px-3.5 py-1.5 rounded-full text-accent text-sm font-semibold">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          Accesso Riservato Privato
        </p>
        <svg
          viewBox="268 228 744 824"
          aria-hidden="true"
          className="h-[22dvh] md:h-[29dvh] w-auto shrink-0"
        >
          {BARRE.map((b, i) => (
            <motion.g
              key={b.x}
              initial={{ opacity: 0, y: i % 2 ? -120 : 120 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
            >
              <polygon points={barra(b.x, b.y, b.fondo)} fill="#fff" fillOpacity={0.7} />
              <polygon points={barra(b.x, b.taglio, b.fondo)} fill="#fff" />
            </motion.g>
          ))}
        </svg>

        <div className="w-full max-w-sm text-center">
          {/* pl = tracking: compensa lo spazio dopo l'ultima lettera, così la scritta è centrata davvero */}
          <h1 className="text-6xl md:text-7xl font-semibold font-logo tracking-[0.12em] pl-[0.12em] leading-none">
            WALLY
          </h1>
          <p className="mt-3 text-lg md:text-xl font-display text-slate-300 text-balance">Sai sempre dove sono i tuoi soldi.</p>

          <div className="mt-8 space-y-3">
            {errMessage && (
              <div role="alert" className="p-3 bg-down/15 border border-down/30 text-down text-sm rounded-xl">
                {errMessage}
              </div>
            )}

            <button
              type="button"
              onClick={handleLoginClick}
              disabled={isLoggingIn}
              className="w-full bg-accent-strong hover:brightness-110 disabled:opacity-50 text-white text-sm font-semibold py-3.5 px-4 rounded-xl transition flex items-center justify-center gap-2.5 cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {isLoggingIn ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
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

            {/* Attiva/disattiva subito il flag "sf_device_remembered" in localStorage (spuntata di
                default): se deselezionata, ripulisce anche email/token/timestamp del dispositivo. */}
            <label className="flex items-center justify-center gap-2.5 min-h-9 pt-2 text-sm text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                defaultChecked
                onChange={(e) => {
                  if (e.target.checked) {
                    localStorage.setItem('sf_device_remembered', 'true');
                  } else {
                    localStorage.removeItem('sf_device_remembered');
                    localStorage.removeItem('sf_device_remembered_email');
                    localStorage.removeItem('sf_device_remembered_token');
                    localStorage.removeItem('sf_device_remember_time');
                  }
                }}
                className="w-4.5 h-4.5 shrink-0 accent-accent-strong cursor-pointer"
              />
              Ricorda questo dispositivo
            </label>
          </div>
        </div>

        <footer className="mt-auto text-center text-xs text-slate-400 space-y-1">
          <p>© {new Date().getFullYear()} Federico Gamberini</p>
          <p>Vercel Host Prerendered · Google Sheets TLS 1.3</p>
        </footer>
      </main>
    </MotionConfig>
  );
}
