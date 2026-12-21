from backend.domain.lettura import storico_accantonato_da_matrice
from backend.domain.righe import righe_in_oggetti


def test_storico_accantonato_salta_totale_e_mesi_futuri():
    righe = [["Mese", "Bollo", "Altro", "Totale"],
             ["01/10/2025", "€ 1.020,50", "€ 0,00", "€ 1.020,50"],
             ["01/01/2027", "", "", ""]]
    assert storico_accantonato_da_matrice(righe) == [
        {"mese": "Ottobre", "anno": 2025, "categorie": {"Bollo": 1020.5, "Altro": 0.0}}]


def test_colonna_numerazione_non_scambiata_per_accantonato():
    # La colonna "n" è contenuta in "capitaleimpegnato": non deve vincere per somiglianza.
    for titolo in ("Capitale Accantonato", "Capitale Impegnato", "Altro titolo"):
        riga = righe_in_oggetti([["n", "Categoria", titolo], ["6", "Santander", "€ 1.678,50"]],
                                ["capitaleImpegnato"], ["Capitale Accantonato"], numerici=["capitaleImpegnato"])[0]
        assert riga["capitaleImpegnato"] == (0 if titolo == "Altro titolo" else 1678.5)
