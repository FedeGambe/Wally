import { useEffect, useRef } from 'react';

/**
 * Tasto/gesto "indietro" su telefono: ogni pagina e ogni popup aperto è una voce
 * della cronologia del browser, così "indietro" chiude il popup o torna alla
 * pagina precedente invece di uscire dall'app. La vista resta anche dopo una
 * ricarica (history.state). Da 768px in su non scrive nulla nella cronologia.
 *
 * Le voci vengono allineate allo stato dell'app in un secondo momento (`allinea`):
 * chiudere un popup e aprirne un altro, o cambiare pagina, nello stesso tocco non
 * fa partire un history.back() e un pushState in gara fra loro.
 */
interface Voce { wally: true; vista: string; popup: number }

const popup: { chiudi: () => void }[] = [];
let livelli = 0;                 // voci "popup" presenti in cima alla cronologia
let vista = '';                  // vista della voce corrente
let desiderata = '';             // vista mostrata dall'app
let applica: ((v: string) => void) | null = null;
let attesa = false;              // history.go() chiamato da noi, popstate non ancora arrivato
let timer: ReturnType<typeof setTimeout> | undefined;

const telefono = () => window.matchMedia('(max-width: 767px)').matches;
const leggi = (s: unknown): Voce | null => ((s as Voce | null)?.wally ? (s as Voce) : null);
const voce = (): Voce => ({ wally: true, vista, popup: livelli });

function allinea() {
  if (!applica || attesa) return;
  if (livelli > popup.length) {
    attesa = true;
    history.go(popup.length - livelli);
    return;
  }
  if (!telefono()) { vista = desiderata; return; }
  while (livelli < popup.length) { livelli++; history.pushState(voce(), ''); }
  if (!popup.length && desiderata !== vista) { vista = desiderata; history.pushState(voce(), ''); }
}

function programma(ms = 0) {
  clearTimeout(timer);
  timer = setTimeout(allinea, ms);
}

function onPopState(e: PopStateEvent) {
  const s = leggi(e.state);
  livelli = s?.popup ?? 0;
  if (attesa) { attesa = false; programma(); return; }
  popup.slice(livelli).reverse().forEach(p => p.chiudi());
  if (s && s.vista !== vista) {
    vista = desiderata = s.vista;
    applica?.(s.vista);
  }
  // Un popup può rifiutare di chiudersi (dati non salvati): la sua voce va rimessa.
  programma(60);
}

/** Vista da cui ripartire dopo una ricarica (solo telefono). */
export function vistaDaCronologia(): string | null {
  return telefono() ? leggi(history.state)?.vista ?? null : null;
}

/** Dopo il logout si riparte dalla Home. */
export function dimenticaVista() {
  if (leggi(history.state)) history.replaceState(null, '');
}

/** Da usare una volta sola, nel guscio dell'app. */
export function useVistaInCronologia(attuale: string, onVista: (v: string) => void) {
  const cb = useRef(onVista);
  cb.current = onVista;
  useEffect(() => {
    vista = desiderata = attuale;
    livelli = leggi(history.state)?.popup ?? 0;
    attesa = false;
    applica = v => cb.current(v);
    if (telefono()) history.replaceState(voce(), '');
    window.addEventListener('popstate', onPopState);
    programma();
    return () => {
      applica = null;
      window.removeEventListener('popstate', onPopState);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    desiderata = attuale;
    programma();
  }, [attuale]);
}

/** Finché `aperto` è true, "indietro" su telefono chiama `chiudi` invece di cambiare pagina. */
export function useIndietroChiude(aperto: boolean, chiudi: () => void) {
  const cb = useRef(chiudi);
  cb.current = chiudi;
  useEffect(() => {
    if (!aperto) return;
    const p = { chiudi: () => cb.current() };
    popup.push(p);
    programma();
    return () => {
      popup.splice(popup.indexOf(p), 1);
      programma();
    };
  }, [aperto]);
}
