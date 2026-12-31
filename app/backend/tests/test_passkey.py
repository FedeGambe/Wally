"""Accesso con la passkey: un telefono finto firma davvero, Google Sheets è finto."""
import hashlib
import json

import cbor2
import pytest
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from backend.app import app
from backend.models.passkey import PASSKEY_TITOLO
from backend.routes import comune
from backend.routes import passkey as rotte
from backend.security import accesso, sessione
from backend.security.firma import b64, da_b64
from backend.services import passkey as registro
from backend.services.google_sheets import ErroreSheets, GoogleSheets

SITO, ORIGINE = "wally.example", "https://wally.example"
DA_WALLY = {"Origin": ORIGINE}
GOOGLE = {**DA_WALLY, "Authorization": "Bearer token-google"}
client = TestClient(app)


class FogliFinti:
    """La scheda Passkey in memoria."""
    def __init__(self):
        self.righe = None

    def assicura_scheda(self, foglio, titolo, intestazioni):
        assert (foglio, titolo) == ("config", PASSKEY_TITOLO)
        self.righe = self.righe or [intestazioni]

    def leggi_scheda(self, foglio, titolo):
        if self.righe is None:
            raise ErroreSheets("Unable to parse range", 400)
        return [dict(zip(self.righe[0], r)) for r in self.righe[1:]]

    def aggiungi_righe(self, foglio, titolo, righe):
        self.righe.extend(righe)

    def riscrivi_scheda(self, foglio, titolo, intestazioni, righe):
        self.righe = [intestazioni, *righe]


class Telefono:
    """Un autenticatore: crea la chiave e firma le sfide come farebbe Face ID."""
    def __init__(self):
        self.chiave = ec.generate_private_key(ec.SECP256R1())
        self.id = b"telefono-di-prova"

    def _dati(self, sito, bandiere, extra=b""):
        return hashlib.sha256(sito.encode()).digest() + bytes([bandiere]) + bytes(4) + extra

    @staticmethod
    def _client(tipo, sfida, origine):
        return json.dumps({"type": tipo, "challenge": sfida, "origin": origine}).encode()

    def crea(self, opzioni, origine=ORIGINE):
        n = self.chiave.public_key().public_numbers()
        cose = cbor2.dumps({1: 2, 3: -7, -1: 1, -2: n.x.to_bytes(32, "big"), -3: n.y.to_bytes(32, "big")})
        dati = self._dati(SITO, 0x45, bytes(16) + len(self.id).to_bytes(2, "big") + self.id + cose)
        return {"id": b64(self.id), "rawId": b64(self.id), "type": "public-key", "response": {
            "clientDataJSON": b64(self._client("webauthn.create", opzioni["challenge"], origine)),
            "attestationObject": b64(cbor2.dumps({"fmt": "none", "attStmt": {}, "authData": dati}))}}

    def firma(self, opzioni, origine=ORIGINE, sito=SITO, bandiere=0x05):
        dati, cl = self._dati(sito, bandiere), self._client("webauthn.get", opzioni["challenge"], origine)
        firmato = self.chiave.sign(dati + hashlib.sha256(cl).digest(), ec.ECDSA(hashes.SHA256()))
        return {"id": b64(self.id), "rawId": b64(self.id), "type": "public-key", "response": {
            "clientDataJSON": b64(cl), "authenticatorData": b64(dati), "signature": b64(firmato)}}


@pytest.fixture(autouse=True)
def fogli(monkeypatch):
    for nome, valore in {"CRON_SECRET": "segreto", "WALLY_EMAIL_PROPRIETARI": "io@example.com",
                         "VITE_GOOGLE_OAUTH_CLIENT_ID": "client-wally", "VITE_DEFAULT_SPREADSHEET_ID": "finanza",
                         "VITE_DEFAULT_CONFIG_SPREADSHEET_ID": "config",
                         "EB_REDIRECT_URL": f"{ORIGINE}/api/banca/callback"}.items():
        monkeypatch.setenv(nome, valore)
    finti = FogliFinti()
    monkeypatch.setattr(registro, "_fogli", lambda: finti)
    monkeypatch.setattr(registro, "ATTESA_RILETTURA_S", -1)
    registro._dimentica()

    def google(url, data, timeout):
        buono = data["access_token"] == "token-google"
        info = {"aud": "client-wally", "email": "io@example.com", "email_verified": "true"}
        return type("R", (), {"ok": buono, "json": lambda self: info})()
    monkeypatch.setattr(accesso.requests, "post", google)
    yield finti
    registro._dimentica()


def sfida():
    return client.post("/api/passkey/entra/sfida", headers=DA_WALLY).json()


def entra(credenziale, headers=DA_WALLY):
    return client.post("/api/passkey/entra", headers=headers, json={"credenziale": credenziale})


@pytest.fixture
def telefono():
    t = Telefono()
    opzioni = client.post("/api/passkey/registra/sfida", headers=GOOGLE).json()
    res = client.post("/api/passkey/registra", headers=GOOGLE, json={"credenziale": t.crea(opzioni), "dispositivo": "iPhone"})
    assert res.status_code == 200, res.text
    return t


@pytest.fixture
def con_passkey(telefono):
    return {**DA_WALLY, "Authorization": f"Bearer {entra(telefono.firma(sfida())).json()['token']}"}


def test_si_registra_e_si_entra(telefono, fogli):
    assert fogli.righe[1][0] == "iPhone"
    res = entra(telefono.firma(sfida()))
    assert res.status_code == 200, res.text
    assert res.json()["email"] == "io@example.com"
    assert sessione.leggi_sessione(res.json()["token"]).email == "io@example.com"


def test_lo_stesso_dispositivo_non_si_registra_due_volte(telefono):
    opzioni = client.post("/api/passkey/registra/sfida", headers=GOOGLE).json()
    assert [c["id"] for c in opzioni["excludeCredentials"]] == [b64(telefono.id)]


def test_firme_sbagliate_rifiutate(telefono):
    altro = Telefono()  # stesso id, chiave diversa
    assert entra(altro.firma(sfida())).status_code == 401
    assert entra(telefono.firma(sfida(), origine="https://finto.example")).status_code == 401
    assert entra(telefono.firma(sfida(), sito="finto.example")).status_code == 401
    assert entra(telefono.firma(sfida(), bandiere=0x01)).status_code == 401  # senza volto né impronta
    assert entra(telefono.firma({"challenge": b64(b"x" * 56)})).status_code == 401
    assert entra({}).status_code == 401


def test_sfida_scaduta_o_di_un_altro_scopo_rifiutata(telefono, monkeypatch):
    registrazione = client.post("/api/passkey/registra/sfida", headers=GOOGLE).json()
    assert entra(telefono.firma(registrazione)).status_code == 401
    vecchia = sfida()
    adesso = sessione.time.time()
    monkeypatch.setattr(sessione.time, "time", lambda: adesso + sessione.DURATA_SFIDA_S + 1)
    assert entra(telefono.firma(vecchia)).status_code == 401


def test_da_un_altro_sito_non_si_entra(telefono):
    for h in ({}, {"Origin": "https://finto.example"}, {"Origin": "http://wally.example"}):
        assert client.post("/api/passkey/entra/sfida", headers=h).status_code == 401
        assert entra(telefono.firma(sfida()), headers=h).status_code == 401


def test_localhost_vale_solo_in_locale(monkeypatch):
    richiesta = type("R", (), {"headers": {"origin": "http://localhost:3000"}})()
    monkeypatch.delenv("VERCEL_ENV", raising=False)
    assert rotte._origine(richiesta)
    monkeypatch.setenv("VERCEL_ENV", "production")
    assert rotte._origine(richiesta) is None


def test_riga_scritta_a_mano_sul_foglio_ignorata(telefono, fogli):
    intruso = Telefono()
    intruso.id = b"intruso"
    n = intruso.chiave.public_key().public_numbers()
    cose = cbor2.dumps({1: 2, 3: -7, -1: 1, -2: n.x.to_bytes(32, "big"), -3: n.y.to_bytes(32, "big")})
    vera = fogli.righe[1]
    fogli.righe.append(["x", "", SITO, "io@example.com", b64(intruso.id), b64(cose), vera[-1]])
    registro._dimentica()
    assert entra(intruso.firma(sfida())).status_code == 401
    assert entra(telefono.firma(sfida())).status_code == 200


def test_la_sessione_apre_solo_i_due_fogli(con_passkey, monkeypatch):
    aperti = []
    monkeypatch.setattr("backend.services.google_sheets._token_service_account", lambda: "sa")

    def richiesta(metodo, url, **k):
        aperti.append(url)
        return type("R", (), {"ok": True, "text": "{}", "json": lambda self: {}})()
    monkeypatch.setattr("backend.services.google_sheets.requests.request", richiesta)
    assert client.get("/api/banca/movimenti", params={"foglio": "finanza"}, headers=con_passkey).status_code == 200
    assert "finanza" in aperti[-1]
    quanti = len(aperti)
    res = client.get("/api/banca/movimenti", params={"foglio": "altro"}, headers=con_passkey)
    assert res.status_code == 502 and "due fogli" in res.json()["errore"]
    assert client.post("/api/fogli/nuovo", headers=con_passkey).status_code == 502
    assert len(aperti) == quanti


def test_con_google_il_foglio_lo_decide_google(monkeypatch):
    assert comune._fogli("token-google")._solo is None
    assert isinstance(comune._fogli("token-google"), GoogleSheets)


def test_sessione_scaduta_manomessa_o_di_email_tolta(con_passkey, monkeypatch):
    token = con_passkey["Authorization"].removeprefix("Bearer ")
    assert accesso.email_sessione(token) == "io@example.com"
    corpo, firmato = token[len(sessione.PREFISSO):].split(".")
    falso = b64(da_b64(corpo).replace(b"io@", b"tu@"))
    assert accesso.email_sessione(f"{sessione.PREFISSO}{falso}.{firmato}") is None
    for rotto in ("wally1.", "wally1.a.b", "wally1.é.b", "wally1.a.b.c"):
        assert accesso.email_sessione(rotto) is None
    monkeypatch.setenv("WALLY_EMAIL_PROPRIETARI", "altra@example.com")
    assert accesso.email_sessione(token) is None
    monkeypatch.setenv("WALLY_EMAIL_PROPRIETARI", "io@example.com")
    adesso = sessione.time.time()
    monkeypatch.setattr(sessione.time, "time", lambda: adesso + sessione.DURATA_SESSIONE_S + 1)
    res = client.get("/api/fogli/dati", params={"foglio": "finanza"}, headers=con_passkey)
    assert res.status_code == 401 and res.json()["errore"].startswith("UNAUTHENTICATED")


def test_dispositivo_tolto_non_entra_e_perde_la_sessione(telefono, con_passkey):
    elenco = client.get("/api/passkey", headers=con_passkey).json()["passkey"]
    assert [d["dispositivo"] for d in elenco] == ["iPhone"]
    assert client.request("DELETE", "/api/passkey", headers=GOOGLE, json={"id": "boh"}).status_code == 404
    assert client.request("DELETE", "/api/passkey", headers=GOOGLE, json={"id": elenco[0]["id"]}).status_code == 200
    assert client.get("/api/passkey", headers=con_passkey).status_code == 401
    assert client.post("/api/previsioni", headers=con_passkey, json={"dati": {}}).status_code == 401
    assert entra(telefono.firma(sfida())).status_code == 401


def test_con_la_sola_sessione_non_si_registrano_altri_dispositivi(con_passkey):
    assert client.post("/api/passkey/registra/sfida", headers=con_passkey).status_code == 401
    assert client.post("/api/passkey/registra", headers=con_passkey, json={}).status_code == 401
