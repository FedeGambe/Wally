import React from 'react';
import LogoWally from './LogoWally';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

// Rete di sicurezza a livello di app: un errore di render in qualsiasi pagina
// mostra questo fallback invece di uno schermo bianco. I dati in localStorage
// non vengono toccati, quindi ricaricare la pagina recupera lo stato normale.
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Errore non gestito nella UI:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="relative isolate overflow-hidden min-h-screen flex items-center justify-center bg-canvas dark:bg-[#060a13] text-ink dark:text-slate-100 p-6">
          {/* Motivo "tagli" di marca, solo nella metà bassa: il bianco del file sparisce sul fondo chiaro con multiply. */}
          <img src="/icon/tagli-chiaro.svg" alt="" className="dark:hidden absolute inset-0 -z-10 w-full h-full object-cover mix-blend-multiply mask-[linear-gradient(transparent_58%,#000)]" />
          <img src="/icon/tagli-notte.svg" alt="" className="hidden dark:block absolute inset-0 -z-10 w-full h-full object-cover opacity-55 mask-[linear-gradient(transparent_58%,#000)]" />
          <div className="max-w-md w-full text-center space-y-4">
            <LogoWally aColori className="h-18 w-auto mx-auto mb-6" />
            <h1 className="text-xl font-extrabold">Qualcosa è andato storto</h1>
            <p className="text-sm text-ink-soft dark:text-slate-400">
              Qualcosa si è rotto in questa schermata. I tuoi dati non sono stati toccati.
            </p>
            <p className="text-xs text-ink-soft dark:text-slate-500 font-mono break-words">
              {this.state.error.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-accent-strong text-white text-sm font-bold hover:brightness-110 transition-colors"
            >
              Ricarica la pagina
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
