"""
Le sessioni di chi entra con la passkey (Face ID, impronta) e le "sfide" che le
precedono. Il server non le tiene in memoria: sono testi firmati, quindi li
riconosce anche un'altra copia del server su Vercel.

Una sessione dice di chi è, con quale passkey è entrato e quando scade. Vale
come il token Google nelle chiamate dell'app ("Authorization: Bearer ..."), ma
apre solo i due fogli di Wally.
"""
import json
import os
import time
from dataclasses import dataclass

from backend.security.firma import b64, da_b64, firma, firma_valida

PREFISSO = "wally1."  # distingue una sessione di Wally da un token Google
DURATA_SESSIONE_S = 12 * 3600
DURATA_SFIDA_S = 300


@dataclass
class Sessione:
    """Una sessione valida: email del proprietario, id della passkey, scadenza (secondi Unix)."""
    email: str
    passkey: str
    scade: int


def e_sessione(token: str) -> bool:
    """True se il token ha la forma di una sessione di Wally (non dice se è valida)."""
    return token.startswith(PREFISSO)


def crea_sessione(email: str, passkey: str) -> tuple[str, int]:
    """Restituisce: il token di una sessione nuova e la sua scadenza (secondi Unix)."""
    scade = int(time.time()) + DURATA_SESSIONE_S
    corpo = json.dumps([email, passkey, scade]).encode()
    return f"{PREFISSO}{b64(corpo)}.{b64(firma('sessione', corpo))}", scade


def leggi_sessione(token: str) -> Sessione | None:
    """La sessione scritta nel token, o None se è falsa, manomessa o scaduta."""
    if not e_sessione(token):
        return None
    try:
        testo, firmato = token[len(PREFISSO):].split(".")
        corpo = da_b64(testo)
        if not firma_valida("sessione", corpo, da_b64(firmato)):
            return None
    except ValueError:
        return None
    sessione = Sessione(*json.loads(corpo))
    return sessione if sessione.scade > time.time() else None


# --- Sfide ------------------------------------------------------------------
# Il telefono firma un numero casuale scelto dal server: così una risposta vecchia
# non si può riusare più tardi. La sfida contiene la sua scadenza e la nostra firma.

def crea_sfida(scopo: str) -> bytes:
    """Una sfida nuova, valida 5 minuti. `scopo`: "entra" o "registra:<email>"."""
    corpo = os.urandom(16) + (int(time.time()) + DURATA_SFIDA_S).to_bytes(8, "big")
    return corpo + firma(f"sfida:{scopo}", corpo)


def sfida_valida(scopo: str, sfida: bytes) -> bool:
    """True se la sfida l'abbiamo creata noi per quello scopo e non è scaduta."""
    corpo, firmato = sfida[:24], sfida[24:]
    return (len(sfida) == 56 and firma_valida(f"sfida:{scopo}", corpo, firmato)
            and int.from_bytes(corpo[16:], "big") > time.time())
