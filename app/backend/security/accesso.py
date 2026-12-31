"""
Chi può chiamare le rotte /api/banca/*:
 - Wally, con il token Google dell'utente loggato: Google dice di chi è il
   token e per quale app è stato emesso, e l'email deve essere in
   WALLY_EMAIL_PROPRIETARI. Non basta saper leggere il foglio Finanza: queste
   rotte lavorano con il service account, che può anche scriverci;
 - Wally, con la sessione di chi è entrato con la passkey (security/sessione.py);
 - il cron di Vercel, che manda "Authorization: Bearer <CRON_SECRET>".
CRON_SECRET firma anche lo `state` del collegamento banca, così il ritorno
dalla banca (/api/banca/callback) accetta solo collegamenti partiti da Wally.
"""
import base64
import hashlib
import hmac
import re
import time
import uuid
from urllib.parse import quote, unquote

import requests
from fastapi import Request
from fastapi.responses import JSONResponse

from backend.config import env
from backend.security.sessione import e_sessione, leggi_sessione
from backend.services import passkey

VALIDITA_STATE_MS = 3600_000  # 1 ora


def token_bearer(request: Request) -> str:
    """Il token di "Authorization: Bearer ...", o "" se manca."""
    return re.sub(r"^Bearer\s+", "", request.headers.get("authorization", ""), flags=re.IGNORECASE)


def _uguali(a: str, b: str) -> bool:
    """Confronta due testi segreti in tempo costante (non si può indovinare un
    segreto misurando quanto ci mette il confronto).
    """
    return hmac.compare_digest(a.encode(), b.encode())


def da_cron(request: Request) -> bool:
    """True se la richiesta arriva dal cron di Vercel (porta il CRON_SECRET giusto)."""
    return _uguali(token_bearer(request), env("CRON_SECRET"))


def email_ammessa(email: str) -> bool:
    """True se l'email è in WALLY_EMAIL_PROPRIETARI (separate da virgola)."""
    ammesse = {e.strip().lower() for e in env("WALLY_EMAIL_PROPRIETARI").split(",") if e.strip()}
    return email.lower() in ammesse


def email_google(request: Request) -> str | None:
    """L'email del proprietario entrato con Google, o None se non è lui.

    Controllo: il token deve essere stato emesso per Wally (aud = il nostro
    client OAuth, non un'altra app) e appartenere a un'email verificata elencata
    in WALLY_EMAIL_PROPRIETARI. Costa una chiamata a Google.
    """
    token = token_bearer(request)
    if not token or e_sessione(token):
        return None
    env("WALLY_EMAIL_PROPRIETARI")  # senza elenco dei proprietari si ferma qui
    client_id = env("VITE_GOOGLE_OAUTH_CLIENT_ID")
    # POST: il token sta nel corpo e non finisce nei log come parte dell'indirizzo.
    res = requests.post("https://oauth2.googleapis.com/tokeninfo", data={"access_token": token}, timeout=15)
    if not res.ok:
        return None
    info = res.json()
    email = str(info.get("email", "")).lower()
    ammessa = (info.get("aud") == client_id
               and str(info.get("email_verified")).lower() == "true"
               and email_ammessa(email))
    return email if ammessa else None


def email_sessione(token: str) -> str | None:
    """L'email di chi è entrato con la passkey, o None se la sessione non vale più:
    scaduta, falsa, email tolta dai proprietari o dispositivo tolto dalle Impostazioni.
    """
    sessione = leggi_sessione(token)
    if sessione is None or not email_ammessa(sessione.email):
        return None
    p = passkey.trova(sessione.passkey)
    return sessione.email if p and p.email == sessione.email else None


def email_proprietario(request: Request) -> str | None:
    """L'email del proprietario, entrato con la passkey o con Google; None se non è lui."""
    token = token_bearer(request)
    return email_sessione(token) if e_sessione(token) else email_google(request)


def da_proprietario(request: Request) -> bool:
    """True se la richiesta arriva dal proprietario di Wally (passkey o Google)."""
    return email_proprietario(request) is not None


def non_autorizzato() -> JSONResponse:
    """La risposta 401 {"errore": "Non autorizzato"}."""
    return JSONResponse({"errore": "Non autorizzato"}, status_code=401)


def _firma(testo: str) -> str:
    """La firma di un testo con CRON_SECRET (HMAC-SHA256): chi non conosce il
    segreto non può creare una firma valida.
    """
    digest = hmac.new(env("CRON_SECRET").encode(), testo.encode(), hashlib.sha256).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode()


def _adesso_ms() -> int:
    """L'ora attuale in millisecondi (come Date.now() in JavaScript)."""
    return int(time.time() * 1000)


def crea_state(banca: str, paese: str) -> str:
    """Lo `state` da mandare alla banca quando parte un collegamento.

    È banca|paese|scadenza|codice casuale|firma, valido 1 ora. Quando la banca
    rimanda l'utente su Wally restituisce lo stesso state: leggi_state controlla
    che sia nostro e non scaduto.
    """
    parti = [banca, paese, _adesso_ms() + VALIDITA_STATE_MS, uuid.uuid4()]
    corpo = "|".join(quote(str(p), safe="") for p in parti)
    return f"{corpo}|{_firma(corpo)}"


def leggi_state(state: str) -> dict[str, str] | None:
    """Banca e paese del collegamento, o None se lo state è falso o scaduto."""
    corpo, sep, firma = state.rpartition("|")
    if not sep or not _uguali(firma, _firma(corpo)):
        return None
    parti = [unquote(p) for p in corpo.split("|")]
    if len(parti) != 4:
        return None
    banca, paese, scade, _nonce = parti
    try:
        valido = int(scade) > _adesso_ms()
    except ValueError:
        return None
    return {"banca": banca, "paese": paese} if valido else None
