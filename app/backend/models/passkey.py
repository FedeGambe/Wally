"""
La scheda "Passkey" del foglio di configurazione: un dispositivo per riga.

Contiene solo chiavi pubbliche: servono a riconoscere il telefono, non a
entrare al suo posto. L'impronta e il volto non escono mai dal dispositivo.
La colonna "Firma" impedisce di aggiungere una passkey scrivendo a mano sul
foglio: una riga senza la firma giusta viene ignorata.
"""
from dataclasses import astuple, dataclass

from backend.security.firma import b64, firma

PASSKEY_TITOLO = "Passkey"
PASSKEY_INTESTAZIONI = ["Dispositivo", "Creata il", "Sito", "Email", "ID", "Chiave pubblica", "Firma"]


@dataclass
class Passkey:
    """Una riga della scheda, con i campi nell'ordine delle colonne."""
    dispositivo: str
    creata_il: str
    sito: str
    email: str
    id: str
    chiave: str
    firma: str = ""

    @classmethod
    def da_riga(cls, riga: dict[str, str]) -> "Passkey":
        """La Passkey da una riga del foglio; le colonne mancanti diventano ""."""
        return cls(*(str(riga.get(colonna, "")) for colonna in PASSKEY_INTESTAZIONI))

    def a_riga(self) -> list[str]:
        """I valori nell'ordine delle colonne, pronti da scrivere."""
        return list(astuple(self))

    def firma_giusta(self) -> str:
        """La firma che questa riga deve avere: copre sito, email, id e chiave."""
        return b64(firma("passkey", "|".join([self.sito, self.email, self.id, self.chiave]).encode()))
