/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Componente radice dell'app. Contiene due cose distinte:
 *  1) `App`: gestisce login/logout, tema chiaro/scuro, e lo stato di
 *     filtro (anno/mese selezionati) che va passato "a mano" (via props)
 *     alle pagine perché non fa parte di FinanceDataContext (vedi docs/guide/FRONTEND.md).
 *  2) `DashboardShell`: la UI vera e propria una volta loggati (sidebar,
 *     header, pagina attiva). E' un componente separato perché deve stare
 *     DENTRO <FinanceDataProvider> per poter leggere i dati con
 *     useFinanceData() — se il codice fosse tutto in App non potrebbe farlo,
 *     dato che il provider dei dati è renderizzato da App stesso.
 *
 * Per chi non conosce React: uno `useState` crea una variabile di stato che,
 * quando cambia, fa ridisegnare (re-render) il componente; uno `useEffect`
 * esegue del codice quando il componente viene montato o quando cambiano le
 * variabili elencate nell'array delle dipendenze `[...]` alla fine.
 * Vedi docs/guide/GUIDA-REACT-TS.md per una spiegazione più estesa.
 */
import React, { useState, useEffect, useLayoutEffect, useRef, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { CheckCircle2, RefreshCw } from 'lucide-react';

// Components & Views
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import MobileBottomNav from './components/MobileBottomNav';
import type { InvestimentiTab } from './pages/Investimenti';
import Login from './pages/Login';
import Altro from './pages/Altro';
import LogoWally, { CaricamentoWally, COPERTO_MS, TransizioneWally } from './components/LogoWally';
import { EVENTO_SALVATO } from './hooks/useSaveAndPush';
import SheetsModal from './components/SheetsModal';
import RiepilogoMesePopup from './components/panoramica/RiepilogoMesePopup';
import { ErrorBoundary } from './components/ErrorBoundary';
import { usePullToRefresh, PULL_THRESHOLD } from './hooks/usePullToRefresh';

// Pagine caricate on-demand (React.lazy): l'utente vede solo una vista alla volta
// tramite activeView, non serve scaricarle tutte nel bundle iniziale.
const Panoramica = lazy(() => import('./pages/Panoramica'));
const Entrate = lazy(() => import('./pages/Entrate'));
const Uscite = lazy(() => import('./pages/Uscite'));
const Patrimonio = lazy(() => import('./pages/Patrimonio'));
import type { SchedaPatrimonio } from './pages/Patrimonio';
import type { SchedaConsumi } from './pages/AnalisiConsumi';
import type { SchedaPrevisioni } from './components/previsioni/PrevisioniKpiCards';
const Investimenti = lazy(() => import('./pages/Investimenti'));
const AnalisiConsumi = lazy(() => import('./pages/AnalisiConsumi'));
const Previsioni = lazy(() => import('./pages/Previsioni'));
const Impostazioni = lazy(() => import('./pages/Impostazioni'));

import { dimenticaVista, useVistaInCronologia, vistaDaCronologia } from './hooks/useCronologia';
import { useIsMobile } from './hooks/useIsMobile';
import AggiungiDatoBubbles from './components/AggiungiDatoBubbles';
import AggiungiDatoModal, { type TipoDato } from './components/AggiungiDatoModal';
import { initAuth, logout, silentTokenRefresh } from './lib/googleAuth';
import { dimenticaSessionePasskey, eSessionePasskey, sessionePasskey } from './lib/passkey';
import { cancellaDatiSincronizzati } from './lib/datiLocali';
import { getExportableData, isIncognitoModeEnabled } from './data/mockData';
import { FinanceDataProvider, useFinanceData } from './context/FinanceDataContext';
import { MESI_ITALIANI, getMonthIndex } from './utils/date';
import { getThresholdsDelMese } from './utils/thresholds';

// Punti percentuali di scarto (soglia target - quota reale spese totali) oltre i quali,
// nel popup di riepilogo mese, si propone una redistribuzione del margine risparmiato.
const SCARTO_MINIMO_REDISTRIBUZIONE = 9;

/** Scheda aperta in `view` prima di una ricarica (solo telefono). */
function schedaDaCronologia(view: string) {
  const [v, scheda] = vistaDaCronologia()?.split(':') ?? [];
  return v === view ? scheda : undefined;
}

/**
 * Riepilogo del mese precedente: mostrato solo nei primi 5 giorni del mese
 * (finestra "chiusura mese") e solo se non è già stato marcato "visto" per
 * quel mese (flag in localStorage, impostato dal pulsante "Ho visto, chiudi").
 * Calcolato una sola volta all'avvio (lazy useState init in DashboardShell),
 * non ricalcolato ad ogni refresh dati: altrimenti un pull da Sheets a popup
 * già chiuso (ma non "visto") lo farebbe ricomparire a metà sessione.
 */
function computeRiepilogoPrecedente(data: ReturnType<typeof getExportableData>) {
  const oggi = new Date();
  // ponytail: bypass manuale per test in console (localStorage.setItem('sf_debug_riepilogo','true')), non un flag utente
  if (oggi.getDate() > 5 && localStorage.getItem('sf_debug_riepilogo') !== 'true') return null;

  const prev = new Date(oggi.getFullYear(), oggi.getMonth() - 1, 1);
  const anno = prev.getFullYear();
  const meseIdx = prev.getMonth();
  const storageKey = `sf_riepilogo_visto_${anno}-${meseIdx}`;
  const debug = localStorage.getItem('sf_debug_riepilogo') === 'true';
  if (localStorage.getItem(storageKey) === 'true') {
    if (debug) console.log('[riepilogo debug] già segnato visto', storageKey);
    return null;
  }

  const record = data.risparmio.find(r => r.anno === anno && getMonthIndex(r.mese) === meseIdx);
  if (debug) {
    console.log('[riepilogo debug]', {
      cercoAnno: anno, cercoMeseIdx: meseIdx, cercoMese: MESI_ITALIANI[meseIdx],
      trovato: !!record,
      righeRisparmioDisponibili: data.risparmio.map(r => ({ mese: r.mese, anno: r.anno }))
    });
  }
  if (!record) return null;

  // Soglia "spese totali" = primarie + secondarie (stessa fonte usata da Panoramica/Uscite:
  // Soglie utente valide nel mese se presenti, altrimenti default di src/config/targets.ts).
  // Soglie valide nel mese del riepilogo (cambiano nel tempo).
  const thresholds = getThresholdsDelMese([], data.soglie, anno, meseIdx);
  const targetSpeseTotali = thresholds.primarie + thresholds.secondarie;
  // Coercizione a numero di tutti i campi usati, una volta sola qui: un campo mancante/non
  // numerico nella riga del foglio (cella vuota, "N/D"...) altrimenti arriva come NaN/undefined
  // fino a formatEuro nel popup, che lo rende come "***" invece di un importo.
  const entrate = Number(record.entrate) || 0;
  const speseTotali = Number(record.speseTotali) || 0;
  const spesePrimarie = Number(record.spesePrimarie) || 0;
  const speseSecondarie = Number(record.speseSecondarie) || 0;
  const investito = Number(record.investito) || 0;
  const risparmioNetto = Number(record.risparmioNetto) || 0;
  const quotaSpeseTotali = entrate ? (speseTotali / entrate) * 100 : 0;
  const quotaPrimarie = entrate ? (spesePrimarie / entrate) * 100 : 0;
  const quotaSecondarie = entrate ? (speseSecondarie / entrate) * 100 : 0;
  // Margine in euro rispetto alla soglia = soglia% * entrate - uscite reali:
  // positivo = avanzo (speso meno del consentito), negativo = sforato di quel tanto.
  const deltaPrimarie = (entrate * thresholds.primarie / 100) - spesePrimarie;
  const deltaSecondarie = (entrate * thresholds.secondarie / 100) - speseSecondarie;
  // Positivo = si è speso meno del previsto (sotto budget), negativo = sopra budget.
  const scarto = targetSpeseTotali - quotaSpeseTotali;
  // Margine/sforo totale in euro: somma dei due margini primarie+secondarie (equivalente a
  // scarto% * entrate, ma sommando i due delta si evita un secondo calcolo separato).
  const deltaBudgetEuro = deltaPrimarie + deltaSecondarie;
  // Investito/Risparmio: "rispettata" = quota reale >= soglia target (qui più è meglio è,
  // al contrario delle spese).
  const quotaInvestito = entrate ? (investito / entrate) * 100 : 0;
  const quotaRisparmio = entrate ? (risparmioNetto / entrate) * 100 : 0;
  const risparmioOk = quotaRisparmio >= thresholds.risparmio;

  let redistribuzione: { risparmio: number; investito: number; primarie: number } | null = null;
  if (scarto >= SCARTO_MINIMO_REDISTRIBUZIONE && entrate) {
    const margine = entrate * scarto / 100;
    // Investito e primarie arrotondati al multiplo di 5 più vicino (cifre "tonde"),
    // risparmio assorbe il resto per far tornare esattamente il margine totale.
    const roundTo5 = (v: number) => Math.round(v / 5) * 5;
    const investito = roundTo5(margine * 0.35);
    const primarie = roundTo5(margine * 0.15);
    redistribuzione = {
      investito,
      primarie,
      risparmio: margine - investito - primarie,
    };
  }

  return {
    storageKey, mese: MESI_ITALIANI[meseIdx], anno,
    record: { entrate, spesePrimarie, speseSecondarie, investito, risparmioNetto },
    budget: {
      targetSpeseTotali, quotaSpeseTotali, sopraBudget: scarto < 0, deltaEuro: deltaBudgetEuro,
      primarie: { target: thresholds.primarie, quota: quotaPrimarie, deltaEuro: deltaPrimarie },
      secondarie: { target: thresholds.secondarie, quota: quotaSecondarie, deltaEuro: deltaSecondarie },
      investito: { target: thresholds.investiti, quota: quotaInvestito, deltaEuro: investito - (entrate * thresholds.investiti / 100) },
      risparmioOk, quotaRisparmio, targetRisparmio: thresholds.risparmio,
    },
    redistribuzione,
  };
}

export default function App() {
  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);

  // Layout View & Filters State
  const [activeView, setActiveView] = useState(() => vistaDaCronologia()?.split(':')[0] ?? 'panoramica');
  // Incrementato dal pulsante "data odierna" dell'Header: AnalisiConsumi lo usa per saltare all'ultima settimana nei dati
  const [goToTodaySignal, setGoToTodaySignal] = useState(0);
  const [selectedYear, setSelectedYear] = useState(() => {
    const data = getExportableData(isIncognitoModeEnabled());
    const today = new Date();
    const currentYear = today.getFullYear();

    // Check if the current year exists in the data
    const hasCurrentYear = data.risparmio.some(r => r.anno === currentYear);
    if (hasCurrentYear) {
      return currentYear.toString();
    }

    // Otherwise, find the latest year in the data
    if (data.risparmio.length > 0) {
      const maxYear = Math.max(...data.risparmio.map(r => r.anno || 0));
      if (maxYear > 0) return maxYear.toString();
    }

    return '2026'; // Fallback
  });

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const data = getExportableData(isIncognitoModeEnabled());
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = MESI_ITALIANI[today.getMonth()];

    // Check if current month and year exists
    const hasCurrentMonthAndYear = data.risparmio.some(
      r => r.anno === currentYear && r.mese?.toLowerCase().trim() === currentMonth.toLowerCase().trim()
    );
    if (hasCurrentMonthAndYear) {
      return currentMonth;
    }

    // If not, find the latest month available for the resolved year
    const resolvedYear = data.risparmio.some(r => r.anno === currentYear)
      ? currentYear
      : Math.max(...data.risparmio.map(r => r.anno || 0));

    const yearRecords = data.risparmio.filter(r => r.anno === resolvedYear);
    if (yearRecords.length > 0) {
      const lastRecord = yearRecords[yearRecords.length - 1];
      if (lastRecord && lastRecord.mese) {
        return lastRecord.mese.charAt(0).toUpperCase() + lastRecord.mese.slice(1).toLowerCase();
      }
    }

    return 'Giugno'; // Fallback
  });

  // Sidebar Collapsible State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sf_sidebar_collapsed') === 'true';
  });

  const handleSetSidebarCollapsed = (collapsed: boolean) => {
    setIsSidebarCollapsed(collapsed);
    localStorage.setItem('sf_sidebar_collapsed', String(collapsed));
  };

  // Tablet range (md-lg): sidebar defaults collapsed to save space; expanding it
  // opens as a temporary overlay (see Sidebar.tsx) instead of pushing the layout.
  const [isTablet, setIsTablet] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px) and (max-width: 1023px)');
    const applyTabletDefault = () => {
      setIsTablet(mq.matches);
      if (mq.matches) setIsSidebarCollapsed(true);
    };
    applyTabletDefault();
    mq.addEventListener('change', applyTabletDefault);
    return () => mq.removeEventListener('change', applyTabletDefault);
  }, []);

  // Theme State
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('sf_theme') as 'dark' | 'light') || 'dark';
  });

  const toggleTheme = (newTheme: 'dark' | 'light') => {
    setTheme(newTheme);
    localStorage.setItem('sf_theme', newTheme);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Load Auth State Automatically on Load
  useEffect(() => {
    const initialized = localStorage.getItem('sf_spreadsheet_initialized');
    if (!initialized) {
      localStorage.setItem('sf_spreadsheet_id', import.meta.env.VITE_DEFAULT_SPREADSHEET_ID || '');
      const configId = import.meta.env.VITE_DEFAULT_CONFIG_SPREADSHEET_ID;
      if (configId) localStorage.setItem('sf_config_spreadsheet_id', configId);
      localStorage.setItem('sf_spreadsheet_initialized', 'true');
    }

    // Entrato con la passkey: la sessione vale per conto suo, Google qui non serve.
    const sessione = sessionePasskey();
    if (sessione) {
      setUserEmail(sessione.email);
      setAccessToken(sessione.token);
      setIsLoggedIn(true);
      return;
    }

    // Se nel frattempo si entra con la passkey, le risposte tardive di Google non contano.
    const unsubscribe = initAuth(
      (user, token) => {
        if (sessionePasskey()) return;
        setUserEmail(user.email || '');
        setUserPhoto(user.photoURL || localStorage.getItem('sf_device_remembered_photo'));
        setUserDisplayName(user.displayName || localStorage.getItem('sf_device_remembered_name'));
        setAccessToken(token);
        setIsLoggedIn(true);
      },
      () => {
        if (sessionePasskey()) return;
        setIsLoggedIn(false);
        setAccessToken(null);
        setUserPhoto(null);
        setUserDisplayName(null);
      }
    );
    return () => unsubscribe();
  }, []);

  // Ingresso scelto dall'utente: la schermata cambia mentre le barre coprono tutto.
  const [inTransizione, setInTransizione] = useState(false);
  const entra = () => {
    setInTransizione(true);
    setTimeout(() => setIsLoggedIn(true), COPERTO_MS);
  };

  const handleLogin = (email: string, token: string, photo?: string | null, name?: string | null) => {
    setUserEmail(email);
    setAccessToken(token);
    setUserPhoto(photo || localStorage.getItem('sf_device_remembered_photo'));
    setUserDisplayName(name || localStorage.getItem('sf_device_remembered_name'));
    entra();
  };

  // Demo: entra senza Google, con i dati fittizi (forceIncognito sul provider, nessuna sync).
  const handleDemo = () => {
    setUserEmail('demo');
    setIsDemo(true);
    entra();
  };

  const handleLogout = async () => {
    setIsDemo(false);
    dimenticaSessionePasskey();
    if (!isDemo) await logout();
    setIsLoggedIn(false);
    setUserEmail('');
    setUserPhoto(null);
    setUserDisplayName(null);
    setAccessToken(null);
    setActiveView('panoramica');
    dimenticaVista();
  };

  // Uscita scelta dall'utente (non la scadenza del token): sul dispositivo non
  // restano i dati finanziari. Il reload svuota anche le copie in memoria.
  const handleEsci = async () => {
    const eraDemo = isDemo;
    await handleLogout();
    if (eraDemo) return;
    cancellaDatiSincronizzati();
    window.location.reload();
  };

  // Chiamata da FinanceDataProvider quando una richiesta a Sheets torna 401
  // (token OAuth scaduto a metà sessione): prima di sloggare davvero
  // l'utente tentiamo un rinnovo silenzioso (nessun popup) — se funziona la
  // sessione continua senza che l'utente se ne accorga, altrimenti si
  // procede con il logout come prima.
  const handleAuthError = async () => {
    // La sessione della passkey non si rinnova da sola: si rientra con volto o impronta.
    const freshToken = eSessionePasskey(accessToken) ? null : await silentTokenRefresh();
    if (freshToken) {
      setAccessToken(freshToken);
    } else {
      await handleLogout();
    }
  };

  // Rinnovo proattivo del token OAuth agganciato ai click reali dell'utente,
  // NON a un timer in background: verificato dal vivo che Chrome blocca la
  // finestra (anche invisibile, prompt:'') che Google Identity Services apre
  // per il rinnovo se la richiesta non parte da una vera interazione utente
  // ("user activation") — un setInterval puro fallisce sempre. Agganciandolo
  // al primo click dopo ~40 minuti dall'ultimo rinnovo, la richiesta eredita
  // l'activation del click e il rinnovo può riuscire davvero in silenzio.
  useEffect(() => {
    if (!isLoggedIn || isDemo || eSessionePasskey(accessToken)) return; // demo e passkey: nessun token Google da rinnovare
    let refreshInFlight = false;
    const REFRESH_AFTER_MS = 40 * 60 * 1000;
    const onUserGesture = () => {
      if (refreshInFlight) return;
      const rememberTimeStr = localStorage.getItem('sf_device_remember_time');
      const rememberTime = rememberTimeStr ? parseInt(rememberTimeStr, 10) : 0;
      if (Date.now() - rememberTime < REFRESH_AFTER_MS) return;
      refreshInFlight = true;
      silentTokenRefresh().then(freshToken => {
        if (freshToken) setAccessToken(freshToken);
        refreshInFlight = false;
      });
    };
    document.addEventListener('click', onUserGesture, true);
    return () => document.removeEventListener('click', onUserGesture, true);
  }, [isLoggedIn, isDemo, accessToken]);

  // Il login usa sempre lo sfondo scuro dell'app (logo bianco), anche col tema chiaro.
  const sfondoScuro = theme === 'dark' || !isLoggedIn;

  return (
    <ErrorBoundary>
    <div className={`min-h-screen ${sfondoScuro ? 'bg-[#060a13] text-slate-100' : 'bg-canvas text-ink'} antialiased font-sans relative overflow-hidden max-md:overflow-clip transition-colors duration-300`}>
      {/* Colorful Floating Blurry Blobs for Glassmorphism depth in Dark theme only (il login ha il suo sfondo) */}
      {isLoggedIn && theme === 'dark' && (
        <>
          <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-accent/20 blur-[120px] pointer-events-none animate-pulse" style={{ animationDuration: '8s' }} />
          <div className="absolute bottom-[5%] right-[-10%] w-[55vw] h-[55vw] rounded-full bg-emerald-500/15 blur-[130px] pointer-events-none animate-pulse" style={{ animationDuration: '12s' }} />
          <div className="absolute top-[35%] right-[10%] w-[45vw] h-[45vw] rounded-full bg-rose-500/10 blur-[110px] pointer-events-none animate-pulse" style={{ animationDuration: '10s' }} />
          <div className="absolute bottom-[-10%] left-[15%] w-[50vw] h-[50vw] rounded-full bg-sky-500/15 blur-[140px] pointer-events-none animate-pulse" style={{ animationDuration: '14s' }} />
          <div className="absolute top-[15%] left-[40%] w-[35vw] h-[35vw] rounded-full bg-amber-500/10 blur-[100px] pointer-events-none animate-pulse" style={{ animationDuration: '9s' }} />
        </>
      )}

      <AnimatePresence mode="wait">
        {!isLoggedIn ? (
          <motion.div
            key="login"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: inTransizione ? { duration: 0 } : undefined }}
            className="relative z-10"
          >
            <Login onLogin={handleLogin} onDemo={handleDemo} />
          </motion.div>
        ) : (
          <motion.div
            key="dashboard"
            initial={inTransizione ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`flex h-screen overflow-hidden max-md:overflow-clip ${theme === 'dark' ? 'glass-theme' : 'bg-transparent'} relative z-10 w-full`}
          >
            <FinanceDataProvider accessToken={accessToken} onAuthError={handleAuthError} forceIncognito={isDemo}>
              <DashboardShell
                theme={theme}
                toggleTheme={toggleTheme}
                activeView={activeView}
                setActiveView={setActiveView}
                selectedYear={selectedYear}
                setSelectedYear={setSelectedYear}
                selectedMonth={selectedMonth}
                setSelectedMonth={setSelectedMonth}
                goToTodaySignal={goToTodaySignal}
                setGoToTodaySignal={setGoToTodaySignal}
                isSidebarCollapsed={isSidebarCollapsed}
                setIsSidebarCollapsed={handleSetSidebarCollapsed}
                isTablet={isTablet}
                userEmail={userEmail}
                userPhoto={userPhoto}
                userDisplayName={userDisplayName}
                accessToken={accessToken}
                onLogout={handleEsci}
              />
            </FinanceDataProvider>
          </motion.div>
        )}
      </AnimatePresence>
      {inTransizione && <TransizioneWally onFine={() => setInTransizione(false)} />}
      <SpeedInsights />
    </div>
    </ErrorBoundary>
  );
}

interface DashboardShellProps {
  theme: 'dark' | 'light';
  toggleTheme: (theme: 'dark' | 'light') => void;
  activeView: string;
  setActiveView: (view: string) => void;
  selectedYear: string;
  setSelectedYear: (year: string) => void;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  goToTodaySignal: number;
  setGoToTodaySignal: (updater: (s: number) => number) => void;
  isSidebarCollapsed: boolean;
  setIsSidebarCollapsed: (collapsed: boolean) => void;
  isTablet: boolean;
  userEmail: string;
  userPhoto: string | null;
  userDisplayName: string | null;
  accessToken: string | null;
  onLogout: () => void;
}

// Renders the logged-in dashboard shell. Lives inside FinanceDataProvider so it (and every
// page it renders) can read live finance data via useFinanceData() instead of prop-drilling.
function DashboardShell({
  theme,
  toggleTheme,
  activeView,
  setActiveView,
  selectedYear,
  setSelectedYear,
  selectedMonth,
  setSelectedMonth,
  goToTodaySignal,
  setGoToTodaySignal,
  isSidebarCollapsed,
  setIsSidebarCollapsed,
  isTablet,
  userEmail,
  userPhoto,
  userDisplayName,
  accessToken,
  onLogout
}: DashboardShellProps) {
  const { data, isRefreshing, syncError, refreshData } = useFinanceData();
  const [showRefreshToast, setShowRefreshToast] = useState(false);
  // Conferma "Salvato": arriva dai form solo quando la riga è davvero sul foglio.
  const [salvato, setSalvato] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const mostra = () => {
      setSalvato(true);
      clearTimeout(t);
      t = setTimeout(() => setSalvato(false), 2800);
    };
    window.addEventListener(EVENTO_SALVATO, mostra);
    return () => { window.removeEventListener(EVENTO_SALVATO, mostra); clearTimeout(t); };
  }, []);
  const [isSheetsModalOpen, setIsSheetsModalOpen] = useState(false);
  const [riepilogoMese, setRiepilogoMese] = useState(() => computeRiepilogoPrecedente(data));
  const [investimentiTab, setInvestimentiTab] = useState<InvestimentiTab>(() => (schedaDaCronologia('investimenti') as InvestimentiTab | undefined) ?? 'cruscotto');
  const [consumiTab, setConsumiTab] = useState<SchedaConsumi>(() => (schedaDaCronologia('consumi') as SchedaConsumi | undefined) ?? 'settimana');
  const [previsioniTab, setPrevisioniTab] = useState<SchedaPrevisioni>(() => (schedaDaCronologia('previsioni') as SchedaPrevisioni | undefined) ?? 'mese');
  const [schedaPatrimonio, setSchedaPatrimonio] = useState<SchedaPatrimonio>();

  const scegliScheda = (view: string, scheda?: string) => {
    if (!scheda) return;
    if (view === 'investimenti') setInvestimentiTab(scheda as InvestimentiTab);
    if (view === 'consumi') setConsumiTab(scheda as SchedaConsumi);
    if (view === 'previsioni') setPrevisioniTab(scheda as SchedaPrevisioni);
  };
  // La card Consumi della Home mostra l'ultima settimana: apre quella scheda.
  const apriDaHome = (view: string) => {
    if (view === 'consumi') setConsumiTab('settimana');
    setActiveView(view);
  };

  // Su telefono "indietro" torna alla pagina precedente (vedi useCronologia).
  const schedaAperta = ({ investimenti: investimentiTab, consumi: consumiTab, previsioni: previsioniTab } as Record<string, string | undefined>)[activeView];
  const vista = schedaAperta ? `${activeView}:${schedaAperta}` : activeView;
  useVistaInCronologia(vista, v => {
    const [view, tab] = v.split(':');
    scegliScheda(view, tab);
    setActiveView(view);
  });

  // Il "+" sta nella barra in basso: su telefono ci dev'essere anche nelle pagine
  // che non ne hanno uno loro.
  const isPhone = useIsMobile(768);
  const conAggiuntaGenerica = isPhone && ['altro', 'patrimonio', 'previsioni', 'impostazioni'].includes(activeView);
  const [tipoAggiunta, setTipoAggiunta] = useState<TipoDato>(null);
  const [aggiuntaAperta, setAggiuntaAperta] = useState(false);

  const handleCloseRiepilogo = (visto: boolean) => {
    if (visto && riepilogoMese) {
      localStorage.setItem(riepilogoMese.storageKey, 'true');
    }
    setRiepilogoMese(null);
  };

  const handleRefreshData = () => {
    const savedId = localStorage.getItem('sf_spreadsheet_id');
    if (!savedId) {
      setIsSheetsModalOpen(true);
      return;
    }
    refreshData();
  };

  // Su telefono: tirando giù la pagina quando è già in cima si risincronizzano i fogli.
  const mainRef = useRef<HTMLElement>(null);
  // Cambiando scheda nella stessa pagina (es. Cruscotto → Rendimenti dalla barra in basso) si
  // riparte dall'alto. Fra pagine diverse succede già da sé, quando la vecchia esce.
  const vistaPrima = useRef({ activeView, schedaAperta });
  useLayoutEffect(() => {
    const prima = vistaPrima.current;
    vistaPrima.current = { activeView, schedaAperta };
    if (prima.activeView === activeView && prima.schedaAperta !== schedaAperta) mainRef.current?.scrollTo(0, 0);
  }, [activeView, schedaAperta]);
  const pull = usePullToRefresh(mainRef, handleRefreshData, isRefreshing);
  // Dopo un aggiornamento finito bene, l'indicatore mostra una spunta per un attimo.
  const [pullDone, setPullDone] = useState(false);
  const wasRefreshing = useRef(false);
  useEffect(() => {
    if (wasRefreshing.current && !isRefreshing && !syncError) {
      setPullDone(true);
      const t = setTimeout(() => setPullDone(false), 1200);
      wasRefreshing.current = false;
      return () => clearTimeout(t);
    }
    wasRefreshing.current = isRefreshing;
  }, [isRefreshing, syncError]);
  const showPullIndicator = pull > 0 || isRefreshing || pullDone;
  // Di quanto scende il contenuto: segue il dito, poi resta aperto finché si aggiorna.
  const pullOffset = pull > 0 ? pull : (isRefreshing || pullDone ? 48 : 0);

  // Primo accesso su un dispositivo: il mese scelto all'avvio viene dai dati di esempio. Quando
  // arrivano quelli veri si passa al mese in corso, a meno che nel frattempo non ne sia stato scelto un altro.
  const meseIniziale = useRef<string | null>(`${selectedMonth} ${selectedYear}`);
  useEffect(() => {
    if (meseIniziale.current === null) return;
    const oggi = new Date();
    const anno = oggi.getFullYear(), mese = MESI_ITALIANI[oggi.getMonth()];
    if (!data.risparmio.some(r => r.anno === anno && r.mese?.toLowerCase().trim() === mese.toLowerCase())) return;
    if (meseIniziale.current === `${selectedMonth} ${selectedYear}`) {
      setSelectedYear(String(anno));
      setSelectedMonth(mese);
    }
    meseIniziale.current = null;
  }, [data, selectedMonth, selectedYear]);

  // Auto-correct selectedMonth when selectedYear or the live finance data changes
  useEffect(() => {
    const yearNum = parseInt(selectedYear, 10);

    // Check if there are any records for this year
    const yearRecords = data.risparmio.filter(r => r.anno === yearNum);
    if (yearRecords.length === 0) return; // No records, keep current month

    // Check if the currently selected month exists in the new year's records
    const monthLower = selectedMonth.toLowerCase().trim();
    const monthExists = yearRecords.some(r => r.mese?.toLowerCase().trim() === monthLower);

    if (!monthExists) {
      // Find the last available month in this year's records
      const lastRecord = yearRecords[yearRecords.length - 1];
      if (lastRecord && lastRecord.mese) {
        const capitalizedMonth = lastRecord.mese.charAt(0).toUpperCase() + lastRecord.mese.slice(1).toLowerCase();
        setSelectedMonth(capitalizedMonth);
      }
    }
  }, [selectedYear, selectedMonth, data]);

  // Switch Active View Layouts
  const renderActiveView = () => {
    switch (activeView) {
      case 'panoramica':
        return (
          <Panoramica
            selectedYear={selectedYear}
            setSelectedYear={setSelectedYear}
            selectedMonth={selectedMonth}
            setSelectedMonth={setSelectedMonth}
            setActiveView={apriDaHome}
            theme={theme}
          />
        );
      case 'entrate':
        return (
          <Entrate
            selectedYear={selectedYear}
            setSelectedYear={setSelectedYear}
            selectedMonth={selectedMonth}
            setSelectedMonth={setSelectedMonth}
            onApriInteressi={() => { setSchedaPatrimonio('interessi'); setActiveView('patrimonio'); }}
          />
        );
      case 'uscite':
        return (
          <Uscite
            selectedYear={selectedYear}
            setSelectedYear={setSelectedYear}
            selectedMonth={selectedMonth}
            setSelectedMonth={setSelectedMonth}
          />
        );
      case 'patrimonio':
        return <Patrimonio schedaIniziale={schedaPatrimonio} onAperta={() => setSchedaPatrimonio(undefined)} />;
      case 'investimenti':
        return (
          <Investimenti
            selectedMonth={selectedMonth}
            setSelectedMonth={setSelectedMonth}
            selectedYear={selectedYear}
            setSelectedYear={setSelectedYear}
            theme={theme}
            activeTab={investimentiTab}
            setActiveTab={setInvestimentiTab}
          />
        );
      case 'consumi':
        return <AnalisiConsumi goToTodaySignal={goToTodaySignal} activeTab={consumiTab} setActiveTab={setConsumiTab} />;
      case 'previsioni':
        return <Previsioni activeTab={previsioniTab} setActiveTab={setPrevisioniTab} />;
      case 'altro':
        return <Altro onApri={(view, scheda) => { scegliScheda(view, scheda); setActiveView(view); }} />;
      case 'impostazioni':
        return (
          <Impostazioni
            theme={theme}
            setTheme={toggleTheme}
            onRefreshData={handleRefreshData}
            isRefreshing={isRefreshing}
            onLogout={onLogout}
          />
        );
      default:
        return (
          <Panoramica
            selectedYear={selectedYear}
            setSelectedYear={setSelectedYear}
            selectedMonth={selectedMonth}
            setSelectedMonth={setSelectedMonth}
            setActiveView={apriDaHome}
            theme={theme}
          />
        );
    }
  };

  return (
    <>
      {/* Skip link: primo elemento raggiungibile da tastiera, per bypassare la
          sidebar (7 voci di navigazione) e saltare dritti al contenuto. */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-accent focus:text-white focus:px-4 focus:py-2 focus:rounded-xl focus:shadow-lg focus:outline-hidden focus:ring-2 focus:ring-white"
      >
        Salta al contenuto
      </a>

      {/* Sidebar Navigation */}
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        userEmail={userEmail}
        userPhoto={userPhoto}
        userDisplayName={userDisplayName}
        onLogout={onLogout}
        onRefreshData={handleRefreshData}
        isRefreshing={isRefreshing}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        isTablet={isTablet}
      />

      {/* Main Stage Panel Area */}
      <div className="relative flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Header navbar */}
        <Header
          selectedYear={selectedYear}
          setSelectedYear={setSelectedYear}
          selectedMonth={selectedMonth}
          setSelectedMonth={setSelectedMonth}
          theme={theme}
          onApriUscite={() => {
            const oggi = new Date();
            setSelectedYear(String(oggi.getFullYear()));
            setSelectedMonth(MESI_ITALIANI[oggi.getMonth()]);
            setActiveView('uscite');
          }}
          periodoSuTelefono={!['altro', 'patrimonio', 'consumi', 'previsioni', 'impostazioni'].includes(activeView) && !(activeView === 'investimenti' && investimentiTab === 'conti')}
          onGoToToday={() => setGoToTodaySignal(s => s + 1)}
        />

        {/* View Section Panels scrollable */}
        {/* Indicatore "tira giù per aggiornare" (solo telefono): solo l'icona,
            nello spazio che si apre sopra il contenuto quando lo si tira giù */}
        <div
          aria-hidden={!isRefreshing}
          className="md:hidden pointer-events-none absolute left-1/2 z-30 text-accent"
          style={{
            top: 64,
            opacity: showPullIndicator ? Math.min(1, pullOffset / 40) : 0,
            transform: `translate(-50%, ${pullOffset / 2 - 10}px)`,
            transition: pull > 0 ? 'none' : 'transform 0.25s ease, opacity 0.25s',
          }}
        >
          {pullDone ? (
            <CheckCircle2 className="w-5 h-5 text-up" />
          ) : isRefreshing ? (
            <LogoWally animazione="caricamento" className="h-6 w-auto text-ink" />
          ) : (
            <RefreshCw
              className="w-5 h-5"
              style={{
                transform: `rotate(${(pull / PULL_THRESHOLD) * 270}deg)`,
                opacity: pull >= PULL_THRESHOLD ? 1 : 0.5,
              }}
            />
          )}
          {isRefreshing && <span className="sr-only" role="status">Sincronizzazione dei fogli in corso</span>}
        </div>

        <main ref={mainRef} id="main-content" className="flex-1 overflow-y-auto overscroll-y-contain p-4 md:p-8 max-w-7xl w-full mx-auto pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-8">
          {/* Su telefono il contenuto scende col dito durante il "tira giù per aggiornare" */}
          {/* Margine e non transform: un transform sposterebbe anche i pannelli "fixed"
              aperti mentre la sync è in corso. */}
          <div
            style={{ marginTop: pullOffset, transition: pull > 0 ? 'none' : 'margin-top 0.25s ease' }}
          >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <Suspense fallback={<CaricamentoWally />}>
                {renderActiveView()}
              </Suspense>
            </motion.div>
          </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Google Sheets modal configuration drawer */}
      <SheetsModal
        isOpen={isSheetsModalOpen}
        onClose={() => setIsSheetsModalOpen(false)}
        accessToken={accessToken}
        onRefreshCompleted={() => {
          setShowRefreshToast(true);
          setTimeout(() => setShowRefreshToast(false), 4000);
        }}
      />

      {/* Riepilogo mese precedente (primi 5 giorni del mese, una volta sola) */}
      {riepilogoMese && (
        <RiepilogoMesePopup
          onClose={handleCloseRiepilogo}
          mese={riepilogoMese.mese}
          anno={riepilogoMese.anno}
          record={riepilogoMese.record}
          budget={riepilogoMese.budget}
          redistribuzione={riepilogoMese.redistribuzione}
        />
      )}

      {/* Barra di navigazione in basso su telefono */}
      <MobileBottomNav
        activeView={activeView}
        setActiveView={setActiveView}
        investimentiTab={investimentiTab}
        setInvestimentiTab={setInvestimentiTab}
      />

      {conAggiuntaGenerica && (
        <>
          <AggiungiDatoBubbles theme={theme} onScegli={tipo => { setTipoAggiunta(tipo); setAggiuntaAperta(true); }} />
          <AggiungiDatoModal isOpen={aggiuntaAperta} onClose={() => setAggiuntaAperta(false)} tipoIniziale={tipoAggiunta} />
        </>
      )}

      {/* Refreshing Sync success Toast notification */}
      <AnimatePresence>
        {showRefreshToast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-6 right-6 max-md:inset-x-4 max-md:bottom-[calc(7.5rem+env(safe-area-inset-bottom))] max-md:max-w-none z-50 bg-slate-900 border border-slate-800 text-white p-4 rounded-xl shadow-2xl flex items-center gap-3.5 max-w-sm"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="text-left">
              <h4 className="text-sm font-semibold">Dati aggiornati</h4>
              <p className="text-xs text-ink-soft mt-0.5">Ho letto le ultime cifre dal foglio Google.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Conferma di un dato salvato: le banconote cadono nel portafoglio del logo */}
      <AnimatePresence>
        {salvato && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-24 right-6 max-md:inset-x-4 max-md:bottom-[calc(7.5rem+env(safe-area-inset-bottom))] max-md:max-w-none z-50 bg-slate-900 border border-slate-800 text-white p-4 rounded-xl shadow-2xl flex items-center gap-3.5 max-w-sm"
          >
            <LogoWally aColori animazione="risparmio" className="h-9 w-auto shrink-0" />
            <div className="text-left">
              <h4 className="text-sm font-semibold">Salvato</h4>
              <p className="text-xs text-slate-300 mt-0.5">Aggiunto al foglio Google.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sync Error Toast notification */}
      <AnimatePresence>
        {syncError && (
          <motion.div
            role="alert"
            aria-live="assertive"
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-6 right-6 max-md:inset-x-4 max-md:bottom-[calc(7.5rem+env(safe-area-inset-bottom))] max-md:max-w-none z-50 bg-rose-950/90 border border-rose-500/30 backdrop-blur-sm text-white p-4 rounded-xl shadow-2xl flex items-center gap-3.5 max-w-sm"
          >
            <div className="w-9 h-9 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-left">
              <h4 className="text-sm font-semibold text-rose-200">Aggiornamento non riuscito</h4>
              <p className="text-xs text-rose-300 mt-0.5">{syncError}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
