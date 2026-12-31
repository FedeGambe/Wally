"""
Rotte /api/passkey/*: entrare con Face ID o impronta invece che con Google.

  POST   /api/passkey/entra/sfida      il numero casuale da far firmare al telefono
  POST   /api/passkey/entra            controlla la firma e apre una sessione di 12 ore
  POST   /api/passkey/registra/sfida   prepara una passkey nuova (serve il token Google)
  POST   /api/passkey/registra         la controlla e la salva (serve il token Google)
  GET    /api/passkey                  i dispositivi registrati
  DELETE /api/passkey                  ne toglie uno

Per registrare un dispositivo serve essere entrati con Google: chi trovasse
aperta una sessione della passkey non può aggiungerne altre.
"""
import json
import logging
import os
from datetime import datetime, timezone
from urllib.parse import urlsplit

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from webauthn import (
    generate_authentication_options,
    generate_registration_options,
    options_to_json,
    verify_authentication_response,
    verify_registration_response,
)
from webauthn.helpers.structs import (
    AuthenticatorSelectionCriteria,
    PublicKeyCredentialDescriptor,
    ResidentKeyRequirement,
    UserVerificationRequirement,
)

from backend.config import env
from backend.models.passkey import Passkey
from backend.security.accesso import email_ammessa, email_google, email_proprietario, non_autorizzato
from backend.security.firma import b64, da_b64, firma
from backend.security.sessione import crea_sessione, crea_sfida, sfida_valida
from backend.services import passkey as registro

router = APIRouter(prefix="/api/passkey")
log = logging.getLogger(__name__)


class Credenziale(BaseModel):
    """La risposta del telefono alla sfida, com'è fatta dallo standard WebAuthn."""
    credenziale: dict = {}


class NuovaPasskey(Credenziale):
    """La passkey appena creata e il nome del dispositivo da mostrare nell'elenco."""
    dispositivo: str = Field("Dispositivo", max_length=60)


class DaTogliere(BaseModel):
    """L'id della passkey da togliere."""
    id: str = ""


def _origine(request: Request) -> str | None:
    """L'indirizzo da cui arriva la richiesta, se è uno di quelli di Wally; se no None.

    Online è quello di EB_REDIRECT_URL (il dominio vero). Nelle anteprime di
    Vercel valgono anche i loro indirizzi, in locale localhost:3000.
    """
    vero = urlsplit(env("EB_REDIRECT_URL"))
    ammesse = {f"{vero.scheme}://{vero.netloc}"}
    ambiente = os.environ.get("VERCEL_ENV")
    if ambiente == "preview":
        ammesse |= {f"https://{h}" for h in (os.environ.get("VERCEL_BRANCH_URL"), os.environ.get("VERCEL_URL")) if h}
    elif not ambiente and not os.environ.get("VERCEL"):
        ammesse.add("http://localhost:3000")
    origine = request.headers.get("origin", "")
    return origine if origine in ammesse else None


def _sito(origine: str) -> str:
    """Il dominio a cui è legata la passkey. Esempio: "https://a.it" → "a.it"."""
    return urlsplit(origine).hostname or ""


def _sfida_firmata(credenziale: dict) -> bytes:
    """La sfida che il telefono dice di aver firmato (b"" se la risposta è rotta)."""
    try:
        return da_b64(json.loads(da_b64(credenziale["response"]["clientDataJSON"]))["challenge"])
    except (KeyError, TypeError, ValueError):
        return b""


def _rifiutata(motivo: str, stato: int = 401) -> JSONResponse:
    """Una risposta d'errore con il messaggio da mostrare."""
    return JSONResponse({"errore": motivo}, status_code=stato)


# --- Entrare ----------------------------------------------------------------

@router.post("/entra/sfida")
def sfida_entra(request: Request):
    """Le opzioni per navigator.credentials.get. Aperta a tutti: non dice se
    esistono passkey né di chi sono.
    """
    origine = _origine(request)
    if origine is None:
        return non_autorizzato()
    return json.loads(options_to_json(generate_authentication_options(
        rp_id=_sito(origine), challenge=crea_sfida("entra"),
        user_verification=UserVerificationRequirement.REQUIRED)))


@router.post("/entra")
def entra(request: Request, r: Credenziale):
    """Controlla la firma del telefono e restituisce { token, scade, email }."""
    origine, sfida = _origine(request), _sfida_firmata(r.credenziale)
    if origine is None or not sfida_valida("entra", sfida):
        return _rifiutata("Richiesta scaduta: riprova.")
    p = registro.trova(str(r.credenziale.get("id", "")))
    if p is None or p.sito != _sito(origine) or not email_ammessa(p.email):
        return _rifiutata("Questa passkey non è più registrata: entra con Google e attivala di nuovo dalle Impostazioni.")
    try:
        # Contatore a 0: le passkey sincronizzate (iCloud, Google) non lo usano.
        verify_authentication_response(
            credential=r.credenziale, expected_challenge=sfida, expected_rp_id=p.sito, expected_origin=origine,
            credential_public_key=da_b64(p.chiave), credential_current_sign_count=0, require_user_verification=True)
    except Exception:
        log.warning("Accesso con passkey rifiutato", exc_info=True)
        return _rifiutata("Passkey non riconosciuta.")
    token, scade = crea_sessione(p.email, p.id)
    return {"token": token, "scade": scade, "email": p.email}


# --- Registrare -------------------------------------------------------------

@router.post("/registra/sfida")
def sfida_registra(request: Request):
    """Le opzioni per navigator.credentials.create."""
    origine, email = _origine(request), email_google(request)
    if origine is None or email is None:
        return non_autorizzato()
    sito = _sito(origine)
    return json.loads(options_to_json(generate_registration_options(
        rp_id=sito, rp_name="Wally", user_name=email, user_id=firma("utente", email.encode()),
        challenge=crea_sfida(f"registra:{email}"),
        authenticator_selection=AuthenticatorSelectionCriteria(
            resident_key=ResidentKeyRequirement.REQUIRED, user_verification=UserVerificationRequirement.REQUIRED),
        # Non crea un doppione sul dispositivo che ne ha già una.
        exclude_credentials=[PublicKeyCredentialDescriptor(id=da_b64(p.id))
                             for p in registro.elenco(0) if p.sito == sito and p.email == email])))


@router.post("/registra")
def registra(request: Request, r: NuovaPasskey):
    """Controlla la passkey nuova e la salva sul foglio di configurazione."""
    origine, email = _origine(request), email_google(request)
    if origine is None or email is None:
        return non_autorizzato()
    sfida = _sfida_firmata(r.credenziale)
    if not sfida_valida(f"registra:{email}", sfida):
        return _rifiutata("Richiesta scaduta: riprova.", 400)
    try:
        nuova = verify_registration_response(
            credential=r.credenziale, expected_challenge=sfida, expected_rp_id=_sito(origine),
            expected_origin=origine, require_user_verification=True)
    except Exception:
        log.warning("Registrazione della passkey rifiutata", exc_info=True)
        return _rifiutata("Il dispositivo non ha creato una passkey valida.", 400)
    registro.aggiungi(Passkey(
        dispositivo=r.dispositivo.strip() or "Dispositivo", creata_il=datetime.now(timezone.utc).date().isoformat(),
        sito=_sito(origine), email=email, id=b64(nuova.credential_id), chiave=b64(nuova.credential_public_key)))
    return {"ok": True}


# --- Dispositivi --------------------------------------------------------------

@router.get("")
def dispositivi(request: Request):
    """I dispositivi registrati da chi chiama: { passkey: [{ id, dispositivo, creataIl, sito }] }."""
    email = email_proprietario(request)
    if email is None:
        return non_autorizzato()
    return {"passkey": [{"id": p.id, "dispositivo": p.dispositivo, "creataIl": p.creata_il, "sito": p.sito}
                        for p in registro.elenco(0) if p.email == email]}


@router.delete("")
def togli(request: Request, r: DaTogliere):
    """Toglie un dispositivo: non entra più, e la sua sessione si chiude entro un minuto."""
    email = email_proprietario(request)
    if email is None:
        return non_autorizzato()
    if not registro.togli(r.id, email):
        return _rifiutata("Dispositivo non trovato: forse è già stato tolto.", 404)
    return {"ok": True}
