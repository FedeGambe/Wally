"""
Firme di Wally: servono a riconoscere un testo che abbiamo scritto noi (una
sessione, una sfida, una passkey salvata sul foglio) da uno inventato da altri.

La chiave nasce da CRON_SECRET più uno "scopo", così una firma fatta per una
cosa non vale per un'altra. Cambiare CRON_SECRET annulla tutte le firme: chi
era entrato con la passkey esce, e le passkey vanno registrate di nuovo.
"""
import base64
import hashlib
import hmac

from backend.config import env


def b64(dati: bytes) -> str:
    """Byte → testo che si può mettere in un indirizzo (base64url senza "=")."""
    return base64.urlsafe_b64encode(dati).rstrip(b"=").decode()


def da_b64(testo: str) -> bytes:
    """Il contrario di b64. ValueError se il testo non è valido."""
    return base64.b64decode(testo + "=" * (-len(testo) % 4), altchars=b"-_", validate=True)


def firma(scopo: str, dati: bytes) -> bytes:
    """La firma (32 byte) di `dati` per quello `scopo`.
    Esempio: firma("sessione", b"...") è diversa da firma("sfida", b"...").
    """
    chiave = hmac.new(env("CRON_SECRET").encode(), f"wally:{scopo}".encode(), hashlib.sha256).digest()
    return hmac.new(chiave, dati, hashlib.sha256).digest()


def firma_valida(scopo: str, dati: bytes, da_controllare: bytes) -> bool:
    """True se `da_controllare` è la firma giusta (confronto in tempo costante)."""
    return hmac.compare_digest(firma(scopo, dati), da_controllare)
