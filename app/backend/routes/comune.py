"""Parti comuni delle rotte che lavorano sui fogli per conto dell'utente (token Google o passkey)."""
from collections.abc import Callable

from fastapi import Request
from fastapi.responses import JSONResponse

from backend.config import env
from backend.domain.scrittura import ErroreScrittura
from backend.security.accesso import email_sessione, token_bearer
from backend.security.sessione import e_sessione
from backend.services.google_sheets import ErroreSheets, GoogleSheets

# L'app riconosce gli errori che iniziano per "UNAUTHENTICATED" e rinnova il login.
SESSIONE_SCADUTA = "UNAUTHENTICATED: La sessione di Google è scaduta."
PASSKEY_SCADUTA = "UNAUTHENTICATED: La sessione è scaduta, entra di nuovo."


def _fogli(token: str) -> GoogleSheets | None:
    """Il collegamento ai fogli per chi chiama, o None se la sessione non vale più.

    Con un token Google si usa quello: decide Google cosa può aprire. Con la
    passkey si usa il service account, limitato ai due fogli di Wally.
    """
    if not e_sessione(token):
        return GoogleSheets(token)
    if email_sessione(token) is None:
        return None
    return GoogleSheets.service_account(
        solo=(env("VITE_DEFAULT_SPREADSHEET_ID"), env("VITE_DEFAULT_CONFIG_SPREADSHEET_ID")))


def con_utente(request: Request, cosa: str, lavoro: Callable[[GoogleSheets], dict | None]):
    """
    Esegue `lavoro` sui fogli dell'utente e traduce gli errori in risposte
    che l'app sa mostrare:
      401  token mancante o rifiutato da Google ("UNAUTHENTICATED: …")
      400  scrittura rifiutata prima di toccare il foglio (cella già piena, mese mancante…)
      502  errore di Google (foglio non condiviso, ID sbagliato…), preceduto da `cosa`
    """
    token = token_bearer(request)
    if not token:
        return JSONResponse({"errore": SESSIONE_SCADUTA}, status_code=401)
    try:
        sheets = _fogli(token)
        if sheets is None:
            return JSONResponse({"errore": PASSKEY_SCADUTA}, status_code=401)
        risultato = lavoro(sheets)
        return {"ok": True} if risultato is None else risultato
    except ErroreScrittura as e:
        return JSONResponse({"errore": str(e)}, status_code=400)
    except ErroreSheets as e:
        if e.stato == 401:
            return JSONResponse({"errore": SESSIONE_SCADUTA}, status_code=401)
        return JSONResponse({"errore": f"{cosa}: {e}"}, status_code=502)
