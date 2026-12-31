"""
Le passkey registrate, sulla scheda "Passkey" del foglio di configurazione.
Si leggono e scrivono con il service account: chi entra con Face ID non ha un
token Google.
"""
import hmac
import time

from backend.config import env
from backend.models.passkey import PASSKEY_INTESTAZIONI, PASSKEY_TITOLO, Passkey
from backend.services.google_sheets import ErroreSheets, GoogleSheets

# La lista si controlla a ogni chiamata dell'app: tenerla un minuto evita di
# rileggere il foglio ogni volta. Un dispositivo tolto smette quindi di entrare
# entro un minuto.
VALIDITA_LISTA_S = 60
# Per una passkey sconosciuta (appena registrata altrove) si rilegge prima, ma non
# più spesso di così: le richieste a caso non devono consumare la quota di Google.
ATTESA_RILETTURA_S = 5

_lista: list[Passkey] = []
_letta_alle = 0.0


def _fogli() -> GoogleSheets:
    """Il collegamento a Google con il service account."""
    return GoogleSheets.service_account()


def _foglio() -> str:
    """L'id del foglio di configurazione."""
    return env("VITE_DEFAULT_CONFIG_SPREADSHEET_ID")


def _righe(fogli: GoogleSheets) -> list[Passkey]:
    """Tutte le righe della scheda, anche quelle con la firma sbagliata; [] se la scheda non c'è."""
    try:
        return [Passkey.da_riga(r) for r in fogli.leggi_scheda(_foglio(), PASSKEY_TITOLO)]
    except ErroreSheets as e:
        if e.stato == 400:  # scheda non ancora creata
            return []
        raise


def _dimentica() -> None:
    """Fa rileggere il foglio alla prossima richiesta."""
    global _letta_alle
    _letta_alle = 0.0


def elenco(eta_massima: float = VALIDITA_LISTA_S) -> list[Passkey]:
    """Le passkey valide (firma giusta), rilette se la lista ha più di `eta_massima` secondi."""
    global _lista, _letta_alle
    if time.time() - _letta_alle > eta_massima:
        _lista = [p for p in _righe(_fogli()) if p.id and hmac.compare_digest(p.firma.encode(), p.firma_giusta().encode())]
        _letta_alle = time.time()
    return _lista


def trova(id_passkey: str) -> Passkey | None:
    """La passkey con quell'id, o None se non è registrata."""
    cerca = lambda lista: next((p for p in lista if p.id == id_passkey), None)  # noqa: E731
    return cerca(elenco()) or cerca(elenco(ATTESA_RILETTURA_S))


def aggiungi(p: Passkey) -> None:
    """Firma la passkey e la scrive in fondo alla scheda (creandola la prima volta)."""
    p.firma = p.firma_giusta()
    fogli = _fogli()
    fogli.assicura_scheda(_foglio(), PASSKEY_TITOLO, PASSKEY_INTESTAZIONI)
    fogli.aggiungi_righe(_foglio(), PASSKEY_TITOLO, [p.a_riga()])
    _dimentica()


def togli(id_passkey: str, email: str) -> bool:
    """Toglie la passkey di quell'email. False se non c'era."""
    fogli = _fogli()
    righe = _righe(fogli)
    restanti = [p for p in righe if not (p.id == id_passkey and p.email == email)]
    if len(restanti) == len(righe):
        return False
    fogli.riscrivi_scheda(_foglio(), PASSKEY_TITOLO, PASSKEY_INTESTAZIONI, [p.a_riga() for p in restanti])
    _dimentica()
    return True
