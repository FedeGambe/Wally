import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cambiaAccount, cancellaDatiSincronizzati, dispositivoRicordato, ricordaDispositivo } from './datiLocali';

// localStorage finto (Vitest gira in Node): le chiavi sono proprietà, come nel browser.
const metodi = {
  getItem(k: string) { return Object.hasOwn(this, k) ? (this as any)[k] : null; },
  setItem(k: string, v: string) { (this as any)[k] = v; },
  removeItem(k: string) { delete (this as any)[k]; }
};
const con = (dati: Record<string, string>) => vi.stubGlobal('localStorage', Object.assign(Object.create(metodi), dati));
const chiavi = () => Object.keys(localStorage).sort();

const PIENO = {
  sf_transactions: '[1]', sf_banca_cache_v2: '{}', sf_soglie: '[]', sf_device_remembered_token: 't',
  sf_spreadsheet_id: 'f', sf_config_spreadsheet_id: 'c', sf_theme: 'dark', altro: 'x'
};

describe('dati nel browser', () => {
  beforeEach(() => con(PIENO));

  it('all’uscita non restano dati finanziari né token', () => {
    cancellaDatiSincronizzati();
    expect(chiavi()).toEqual(['altro', 'sf_config_spreadsheet_id', 'sf_spreadsheet_id', 'sf_theme']);
  });

  it('non cancella ciò che esiste solo qui', () => {
    localStorage.removeItem('sf_config_spreadsheet_id');
    cancellaDatiSincronizzati();
    expect(chiavi()).toContain('sf_soglie');
    expect(chiavi()).not.toContain('sf_transactions');

    con({ sf_transactions: '[1]' });
    cancellaDatiSincronizzati();
    expect(chiavi()).toEqual(['sf_transactions']);
  });

  it('un altro account non vede i dati del precedente', () => {
    expect(cambiaAccount('a@example.com')).toBe(false); // primo login: niente da cancellare
    expect(cambiaAccount('a@example.com')).toBe(false);
    expect(chiavi()).toContain('sf_transactions');
    expect(cambiaAccount('b@example.com')).toBe(true);
    expect(chiavi()).toEqual(['altro', 'sf_account', 'sf_theme']);
  });

  it('"Ricorda questo dispositivo" si può davvero spegnere', () => {
    expect(dispositivoRicordato()).toBe(true);
    ricordaDispositivo(false);
    expect(dispositivoRicordato()).toBe(false);
    expect(chiavi()).not.toContain('sf_device_remembered_token');
  });
});
