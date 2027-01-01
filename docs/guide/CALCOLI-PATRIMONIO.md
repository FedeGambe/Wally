# Come si calcolano liquidità e rendimenti

Le voci della card **Previsioni → Patrimonio → "Da dove viene la crescita"** e le formule del foglio da cui arrivano. Serve a capire perché un numero è quello che è, e cosa controllare se non torna.

Gli esempi usano cifre inventate.

## 1. Liquidità

Ci sono tre numeri diversi, e non vanno confusi.

| Nome nell'app | Cos'è | Da dove arriva |
|---|---|---|
| **Liquidità** (nel "Patrimonio di oggi") | Tutti i soldi sui conti, oggi | Scheda **Patrimonio**: totale − capitale investito − fondo pensione |
| **Liquidità libera di oggi** | La liquidità meno i soldi già impegnati (per esempio quelli messi da parte su Santander) | Liquidità − colonna "Capitale Impegnato". È il numero da guardare come "liquidità vera" |
| **Variazione della liquidità** | Di quanto è salita o scesa la liquidità negli ultimi 12 mesi chiusi. **Non è un saldo** | Somma della colonna **Risparmio** del foglio (Entrate − Spese − Investiti), mese per mese |

Sotto la "Variazione della liquidità" l'app scrive "da X € a Y € sui conti": sono i valori della colonna **Andamento Risparmio** all'inizio e alla fine dei 12 mesi.

### La liquidità secondo il foglio

La colonna **Andamento Risparmio** della scheda Risparmio è la liquidità ricostruita dal foglio:

```
primo mese:  soldi già sui conti all'inizio + Netto Totale del mese
mesi dopo:   mese prima + Risparmio del mese
```

Nel grafico "Patrimonio costruito, per origine" la liquidità parte dai soldi che c'erano già sui conti, quindi nei mesi passati ha lo stesso valore dell'Andamento Risparmio. L'ultimo punto è invece il saldo vero di oggi (scheda Patrimonio): la differenza con l'Andamento Risparmio si vede come un salto nell'ultimo mese. Nel backend questo valore iniziale si chiama `liquiditaPartenza` (`app/backend/domain/previsioni/patrimonio.py`, funzione `storico`).

### L'accantonato mese per mese

L'app legge l'accantonato dalla scheda **Capitale Accantonato** (una riga per mese, una colonna per categoria, più il totale): è l'unica fonte, e anche `Patrimonio!F7` prende da lì il totale del mese in corso. La vecchia colonna **Andamento Accantonato** (scheda Risparmio, colonna Q) non viene più letta se la scheda nuova c'è. Era la progressione dei soldi sui conti impegnati, **Santander Impegnato e BBVA Impegnato**: i trasferimenti verso quei conti meno quelli che ne escono, fino a fine mese. I trasferimenti su BBVA Impegnato partono da ottobre 2025.

```
=SE(A62>OGGI();"";
  SOMMA.PIÙ.SE(Trasferimenti!F:F; Trasferimenti!E:E;"Santander Impegnato"; Trasferimenti!A:A;"<="&FINE.MESE(A62;0))
 +SOMMA.PIÙ.SE(Trasferimenti!F:F; Trasferimenti!E:E;"BBVA Impegnato"; Trasferimenti!A:A;"<="&FINE.MESE(A62;0))
 -SOMMA.PIÙ.SE(Trasferimenti!F:F; Trasferimenti!D:D;"Santander Impegnato"; Trasferimenti!A:A;"<="&FINE.MESE(A62;0))
 -SOMMA.PIÙ.SE(Trasferimenti!F:F; Trasferimenti!D:D;"BBVA Impegnato"; Trasferimenti!A:A;"<="&FINE.MESE(A62;0)))
```

Va scritta per intero, con le quattro somme: una sola somma con la lista `{"Santander Impegnato";"BBVA Impegnato"}` dentro `SOMMA` in Fogli non conta il secondo conto. La formula è presente in tutte le righe, da dicembre 2021 a dicembre 2026.

L'ultimo mese è 1.378,50 €: i 1.375,25 € della scheda **Capitale Impegnato** (che conta solo Santander) più 3,25 € che risultano ancora su BBVA Impegnato. L'app la legge dal campo `andamentoAccantonato` e la mostra in due posti:
- come linea "Accantonato" nel grafico "Andamento del capitale" di Patrimonio;
- come area impilata "Accantonato" nel grafico "Patrimonio costruito, per origine" di Previsioni → Patrimonio. Quando è incluso si aggiunge sopra la **liquidità libera**, e il totale cresce.

**L'accantonato non è dentro l'Andamento Risparmio.** Ogni rata è segnata due volte: in Uscite (quindi il Risparmio del mese scende) e in Trasferimenti verso Santander Impegnato (i soldi sono ancora sul conto). Perciò nei mesi passati:

```
soldi sui conti = Andamento Risparmio + accantonato
patrimonio      = Andamento Risparmio + accantonato + investimenti + 1.500 € fissi
```

Le linee dei due fondi sono spente all'inizio e si accendono dalla legenda. Il Fondo Unicredit non ha uno storico, quindi vale quanto oggi in tutti i mesi, ed è già nel patrimonio; il fondo pensione, se lo accendi, si aggiunge anche al patrimonio.

Nel grafico di Patrimonio il mese in corso usa invece i saldi veri della scheda Patrimonio. Lì la liquidità comprende l'accantonato, che va tolto per avere la liquidità libera.

Nei mesi futuri la cella resta vuota. Nella demo la linea non compare perché il foglio demo non ha la colonna.

**Righe nuove**: se aggiungi un mese, copia la formula nella cella della colonna U (il numero di riga nella formula deve essere quello della riga).

### Perché il foglio non coincide al centesimo con i conti

Restano fuori dal foglio i movimenti che cambiano il saldo dei conti ma non passano da Entrate o Uscite:
- arrotondamenti, piccoli rimborsi, movimenti non registrati.

Gli interessi sul conto Trade Republic e Santander **sono già in Entrate** (categoria "Interessi", uno al mese), quindi non spiegano la differenza.

Di solito la differenza è di qualche centinaio di euro. Se diventa grande, manca qualche movimento nel foglio.

**Da controllare**: nella scheda Risparmio le righe dei mesi futuri devono restare vuote. Un valore nella colonna Risparmio di un mese futuro (successo con gennaio 27) sposta l'Andamento Risparmio. L'app ignora i mesi futuri, il foglio no.

## 2. Fondo pensione

In cima alla card c'è **Includi:** con due caselle, **Fondo pensione** e **Accantonato**. Di default sono entrambe spente, cioè fondo pensione e accantonato esclusi (l'accantonato c'è solo se il foglio ha la colonna "Andamento Accantonato"). La casella Accantonato aggiunge o toglie l'area "Accantonato" dal grafico (la liquidità del grafico è sempre "Liquidità libera"); la casella Fondo pensione fa quanto segue. Con il fondo escluso:
- il patrimonio di oggi non conta il fondo (la nota dice quanto vale);
- sparisce la voce "Versamenti nel fondo pensione" dagli ultimi 12 mesi e dal grafico;
- il totale dei 12 mesi, la quota "da te / dal mercato" e gli anni di spese si ricalcolano senza il fondo.

Il fondo resta fuori dal **rendimento di mercato** in ogni caso: il foglio ha solo i versamenti, non il valore del fondo nel tempo.

La proiezione ha un suo interruttore separato, che di solito tiene il fondo escluso.

## 3. Rendimento di mercato

Wally non lo calcola: lo legge dalla colonna **"Rendimento mensile €"** della scheda **Rendimenti** e somma i mesi. Quella colonna è

```
Rendimenti!B = Scalable "Rendimento Mensile €" + Trade Republic "Rendimento Mensile €"
```

È sempre la **variazione di valore che non viene da versamenti**. Conta anche il guadagno sui titoli non ancora venduti.

### Scalable

| Colonna | Formula |
|---|---|
| R, Rendimento cumulativo | **Scritto a mano**, copiato dall'app Scalable |
| S, Rend. cum. dividendi | `= R + dividendi incassati da sempre` |
| O, Rendimento Mensile € | `= S del mese − S del mese prima` (dal 15 dicembre 2026; prima usava R e i dividendi restavano fuori) |

Il rendimento del mese di Scalable **comprende i dividendi**, quindi la somma dei mensili coincide con il cumulativo della colonna S, che è quello che legge Rendimenti.

### Trade Republic

| Colonna | Formula |
|---|---|
| S, Saldo Conto | **Scritto a mano**: il valore dei titoli, **senza i contanti** |
| O, Importo investito Mensile | Acquisti del mese (colonne B:L) − saveback (U) + commissioni (V) |
| R, Totale investito | Somma di tutti gli Importi investiti mensili |
| P, Rendimento cumulativo | `= S − R + dividendi incassati da sempre (X + Y)` |
| M, Rendimento Mensile € | `= P del mese − P del mese prima` |

Esempio: titoli che valgono 5.000 €, 4.800 € investiti in tutto, 15 € di dividendi incassati → rendimento cumulativo 215 €.

Perché la formula del cumulativo è giusta:
- **I dividendi si aggiungono** perché vengono pagati come contanti, quindi non sono nel Saldo Conto (che ha solo i titoli).
- **Le commissioni sono dentro il Totale investito**, così abbassano il rendimento.
- **Gli interessi sul conto restano fuori**: sono interessi sui contanti, non rendimento degli investimenti.

### Correzione del 14 dicembre 2026

Prima la colonna M era `= (P − P mese prima) + (X + Y)`. P comprende già i dividendi del mese, quindi i dividendi venivano **contati due volte** nel mese in cui arrivavano. In tutto erano poche decine di euro.

La colonna M ora è `=P4-P3` (dalla riga 22: `=IF(P22<>"";P22-P21;"")`) fino alla riga 61. Il cumulativo non è cambiato, e la somma dei rendimenti mensili ora torna con il cumulativo.

**Righe nuove**: se aggiungi righe alla scheda Trade Republic, la colonna M deve avere la formula nuova, senza `+(X+Y)`.

## 4. Punti aperti

1. **Saveback.** Risolto il 15 dicembre 2026: Trade Republic lo versa nell'S&P 500 (colonna C include `+U`), ma ora la colonna O lo toglie dall'Importo investito. Quindi non conta come soldi tuoi e finisce nel rendimento, perché è un regalo di Trade Republic. Il rendimento cumulativo è salito di circa 89 € (la somma dei saveback fino a novembre 2026).
2. **Vendite e scadenze (ETF obbligazionari a scadenza).** Risolto il 21 dicembre 2026: in **Investimento Una Tantum** ci sono **Vendita** e **Ribilanciamento**, che scrivono il negativo da soli (e, se serve, il trasferimento verso la banca). Per una scadenza si usa Vendita. Se si vende o un ETF scade, il Saldo Conto scende ma il Totale investito no, e il rendimento sembrerebbe crollare. Regola: nel mese della vendita scrivere, nella colonna dello strumento (B:L), un importo **negativo pari all'incasso** (non al costo di carico). Così Saldo Conto e Totale investito scendono della stessa cifra, il rendimento cumulativo resta uguale (il guadagno realizzato resta dentro, le tasse pagate lo riducono) e la liquidità sale dell'incasso. Gli interessi degli ETF ad accumulazione sono già nel prezzo, quindi non servono registrazioni a parte.
3. **Interessi sul conto.** Nessun problema: sono già registrati come entrata ogni mese (categoria "Interessi" in Entrate) e restano fuori dal rendimento di mercato.
