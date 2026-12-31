/**
 * Accesso con Face ID o impronta (passkey, standard WebAuthn).
 *
 * Il telefono tiene la chiave segreta e la sblocca con il volto o l'impronta; il
 * backend (rotte /api/passkey) controlla la firma e apre una sessione di 12 ore.
 * Il token della sessione prende il posto di quello Google in tutte le chiamate:
 * il resto dell'app non si accorge della differenza.
 */
import { chiamaBackend } from './backend';
import { cambiaAccount, dispositivoRicordato } from './datiLocali';

export interface SessionePasskey { token: string; scade: number; email: string }
export interface DispositivoPasskey { id: string; dispositivo: string; creataIl: string; sito: string }

const CHIAVE = 'sf_sessione_passkey';
const ATTIVA = 'sf_passkey';

/** Il browser sa usare le passkey (solo su https o localhost). */
export const passkeyDisponibile = () => typeof window !== 'undefined' && !!window.PublicKeyCredential && !!navigator.credentials;

/** Su questo dispositivo la passkey è già stata usata: all'ingresso va proposta per prima. */
export const passkeyAttiva = () => localStorage.getItem(ATTIVA) === 'true';

/** Il token è di una sessione aperta con la passkey, non di Google. */
export const eSessionePasskey = (token: string | null) => !!token?.startsWith('wally1.');

// --- Sessione ---------------------------------------------------------------

let inMemoria: SessionePasskey | null = null;

/** La sessione ancora valida, o null. Resta un minuto di margine sulla scadenza. */
export const sessionePasskey = (): SessionePasskey | null => {
  let s = inMemoria;
  if (!s) {
    try { s = JSON.parse(localStorage.getItem(CHIAVE) || 'null'); } catch { s = null; }
  }
  return s && s.scade * 1000 - 60_000 > Date.now() ? s : null;
};

export const dimenticaSessionePasskey = () => {
  inMemoria = null;
  localStorage.removeItem(CHIAVE);
};

// --- Conversioni: lo standard lavora con i byte, il backend con testo base64url ---

const inByte = (testo: string) => {
  const b = atob(testo.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, c => c.charCodeAt(0));
};
const inTesto = (dati: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(dati))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const conId = (lista: any[] = []) => lista.map(c => ({ ...c, id: inByte(c.id) }));

const inJson = (c: PublicKeyCredential, campi: string[]) => ({
  id: c.id, rawId: inTesto(c.rawId), type: c.type,
  response: Object.fromEntries(campi.map(k => [k, inTesto((c.response as any)[k])]))
});

// --- Sfide --------------------------------------------------------------------
// Si chiedono in anticipo (quando appare il pulsante): Safari apre Face ID solo
// subito dopo il tocco, e un server lento a rispondere lo farebbe rifiutare.

const VALIDA_MS = 4 * 60_000; // il backend le accetta per 5 minuti
const pronte: Record<string, { alle: number; opzioni: Promise<any> } | undefined> = {};

const sfida = (percorso: string, token = '') => {
  const p = pronte[percorso];
  if (p && Date.now() - p.alle < VALIDA_MS) return p.opzioni;
  const opzioni = chiamaBackend(percorso, token, { metodo: 'POST' });
  pronte[percorso] = { alle: Date.now(), opzioni };
  // Un errore non va riproposto al tocco successivo.
  opzioni.catch(() => { delete pronte[percorso]; });
  return opzioni;
};

export const preparaIngresso = () => { sfida('passkey/entra/sfida').catch(() => {}); };
export const preparaRegistrazione = (token: string) => { sfida('passkey/registra/sfida', token).catch(() => {}); };

/** Il messaggio per l'utente; null se ha chiuso lui la richiesta. */
export const messaggioPasskey = (e: any): string | null => {
  if (e?.name === 'NotAllowedError' || e?.name === 'AbortError') return null;
  if (e?.name === 'InvalidStateError') return 'Su questo dispositivo l\'accesso rapido è già attivo.';
  return (e?.message || 'Operazione non riuscita').replace(/^UNAUTHENTICATED: /, '');
};

// --- Operazioni -----------------------------------------------------------------

/** Chiede volto o impronta e apre la sessione. Va chiamata da un tocco. */
export const entraConPasskey = async (): Promise<SessionePasskey> => {
  const o = await sfida('passkey/entra/sfida');
  delete pronte['passkey/entra/sfida'];
  const c = await navigator.credentials.get({
    publicKey: { ...o, challenge: inByte(o.challenge), allowCredentials: conId(o.allowCredentials) }
  }) as PublicKeyCredential;
  const s = await chiamaBackend<SessionePasskey>('passkey/entra', '', {
    metodo: 'POST', corpo: { credenziale: inJson(c, ['clientDataJSON', 'authenticatorData', 'signature']) }
  });
  const accountDiverso = cambiaAccount(s.email);
  inMemoria = s;
  if (dispositivoRicordato()) localStorage.setItem(CHIAVE, JSON.stringify(s));
  localStorage.setItem(ATTIVA, 'true');
  // I dati dell'altro account sono anche in memoria (mockData.ts li legge all'avvio).
  if (accountDiverso) window.location.reload();
  return s;
};

const nomeDispositivo = () => {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return 'iPhone';
  // iPadOS si presenta come un Mac, ma con lo schermo a tocco.
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/Android/.test(ua)) return 'Android';
  if (/Macintosh/.test(ua)) return 'Mac';
  return /Windows/.test(ua) ? 'Windows' : 'Computer';
};

/** Crea la passkey su questo dispositivo. Serve il token Google. */
export const registraPasskey = async (token: string): Promise<void> => {
  const o = await sfida('passkey/registra/sfida', token);
  delete pronte['passkey/registra/sfida'];
  const c = await navigator.credentials.create({
    publicKey: { ...o, challenge: inByte(o.challenge), user: { ...o.user, id: inByte(o.user.id) }, excludeCredentials: conId(o.excludeCredentials) }
  }) as PublicKeyCredential;
  await chiamaBackend('passkey/registra', token, {
    metodo: 'POST', corpo: { dispositivo: nomeDispositivo(), credenziale: inJson(c, ['clientDataJSON', 'attestationObject']) }
  });
  localStorage.setItem(ATTIVA, 'true');
};

export const elencoPasskey = async (token: string) =>
  (await chiamaBackend<{ passkey: DispositivoPasskey[] }>('passkey', token)).passkey;

export const togliPasskey = (token: string, id: string) =>
  chiamaBackend('passkey', token, { metodo: 'DELETE', corpo: { id } });
