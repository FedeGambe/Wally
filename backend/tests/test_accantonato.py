from backend.domain.lettura import storico_accantonato_da_matrice


def test_storico_accantonato_salta_totale_e_mesi_futuri():
    righe = [["Mese", "Bollo", "Altro", "Totale"],
             ["01/10/2025", "€ 1.020,50", "€ 0,00", "€ 1.020,50"],
             ["01/01/2027", "", "", ""]]
    assert storico_accantonato_da_matrice(righe) == [
        {"mese": "Ottobre", "anno": 2025, "categorie": {"Bollo": 1020.5, "Altro": 0.0}}]
