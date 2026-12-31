/**
 * Cosa resta nel browser quando si esce o si cambia account. I dati finanziari
 * sono in localStorage in chiaro (chiavi `sf_*`, vedi mockData.ts).
 */
const PREFERENZE = ['sf_theme', 'sf_sidebar_collapsed', 'sf_incognito_mode', 'sf_ricorda_dispositivo', 'sf_account', 'sf_passkey'];
const COLLEGAMENTI = ['sf_spreadsheet_id', 'sf_config_spreadsheet_id', 'sf_spreadsheet_initialized'];
// Copiati sul foglio di configurazione: senza quello esistono solo qui.
const DATI_BASE = [
  'sf_conti_lista', 'sf_categorie_entrate', 'sf_macro_categorie_uscite', 'sf_preset_uscite',
  'sf_preset_trasferimenti', 'sf_preset_investimenti', 'sf_soglie', 'sf_quota_fondo_pensione'
];

const cancellaTranne = (tenere: string[]) =>
  Object.keys(localStorage)
    .filter(k => k.startsWith('sf_') && !tenere.includes(k))
    .forEach(k => localStorage.removeItem(k));

/** All'uscita: via tutto quello che si riscarica dai fogli. I dati senza un foglio collegato restano, sarebbero persi. */
export const cancellaDatiSincronizzati = () => {
  if (!localStorage.getItem('sf_spreadsheet_id')) return;
  const soloQui = localStorage.getItem('sf_config_spreadsheet_id') ? [] : DATI_BASE;
  cancellaTranne([...PREFERENZE, ...COLLEGAMENTI, ...soloQui]);
};

/** Al login: se prima c'era un altro account cancella tutti i suoi dati e restituisce true. */
export const cambiaAccount = (email: string): boolean => {
  const precedente = localStorage.getItem('sf_account');
  localStorage.setItem('sf_account', email);
  if (!precedente || precedente === email) return false;
  cancellaTranne(PREFERENZE);
  return true;
};

export const dispositivoRicordato = () => localStorage.getItem('sf_ricorda_dispositivo') !== 'false';

export const ricordaDispositivo = (si: boolean) => {
  localStorage.setItem('sf_ricorda_dispositivo', String(si));
  // Via anche il token e il profilo salvati da un login precedente.
  if (!si) Object.keys(localStorage).filter(k => k.startsWith('sf_device_') || k === 'sf_sessione_passkey').forEach(k => localStorage.removeItem(k));
};
