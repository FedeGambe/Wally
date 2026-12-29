# Wally

Dashboard di finanza personale (single-user), tutta in italiano. Nessun database proprio: i dati stanno in un **Google Sheet** di proprietà dell'utente.

- **Frontend**: React 19 + TypeScript + Vite 6, Tailwind CSS 4, grafici con Recharts, animazioni con Motion, login Google via Firebase.
- **Backend**: Python 3 + FastAPI in [`app/backend/`](./app/backend), servito da Vercel come unica funzione (`app/api/index.py`). Legge e scrive i fogli Google con il token dell'utente (rotte `/api/fogli/*`) e fa la sincronizzazione bancaria (`/api/banca/*`). Il frontend non parla più direttamente con Google Sheets.

## Struttura

```
app/          tutto quello che serve a far girare Wally (è la Root Directory su Vercel)
  frontend/   app React (TypeScript + Vite)
  backend/    backend Python (FastAPI): routes/, services/, domain/, models/, security/, tests/
  api/        index.py, l'unica funzione Vercel, che serve il backend (deve stare in cima ad app/)
brand/        marca: loghi, icone, animazioni, guida (index.html) e manuale d'uso (manuale.pdf), generati da genera.py
docs/         sito del progetto (GitHub Pages): pagine html, demo, immagini, progetto.json
  guide/      documentazione da leggere (file .md)
```

Guide file per file: [docs/guide/FRONTEND.md](./docs/guide/FRONTEND.md) e [docs/guide/BACKEND.md](./docs/guide/BACKEND.md).

## Avvio rapido

```bash
cd app           # tutti i comandi npm si lanciano da qui
npm install      # installa anche le dipendenze di frontend/
npm run dev      # frontend (http://localhost:3000) + backend Python (porta 8000)
```

Serve un file `app/.env.local` (non committato) con le variabili Firebase — copia `app/.env.example` e compila i valori presi da Firebase Console > Project Settings > General > Your apps > SDK config.

## Script disponibili

| Comando | Cosa fa |
|---|---|
| `npm run dev` | frontend (porta 3000) e backend Python (porta 8000) insieme; Ctrl+C li ferma tutti e due. Senza backend l'app non legge i dati |
| `npm run dev:frontend` | solo il frontend |
| `npm run build` | build di produzione |
| `npm run preview` | serve la build di produzione in locale |
| `npm run lint` | controllo tipi TypeScript (`tsc --noEmit`) |
| `npm test` | test del frontend (Vitest) |
| `npm run api` | solo il backend Python (porta 8000); il frontend gli inoltra le chiamate `/api/*`. Serve [uv](https://docs.astral.sh/uv/), che installa da solo le dipendenze di `app/requirements-dev.txt` |
| `npm run test:py` | test del backend (pytest, cartella `app/backend/tests/`) |

## Documentazione

La cartella [`docs/guide/`](./docs/guide/README.md) è pensata per chi non conosce bene React, TypeScript o FastAPI:

- [docs/guide/ARCHITETTURA.md](./docs/guide/ARCHITETTURA.md) — come si muovono i dati (foglio Google ↔ backend ↔ cache locale ↔ schermo)
- [docs/guide/FRONTEND.md](./docs/guide/FRONTEND.md) — guida al frontend, file per file
- [docs/guide/BACKEND.md](./docs/guide/BACKEND.md) — guida al backend, file per file
- [docs/guide/GUIDA-PYTHON.md](./docs/guide/GUIDA-PYTHON.md) — la sintassi Python del backend con esempi dal codice
- [docs/guide/GUIDA-REACT-TS.md](./docs/guide/GUIDA-REACT-TS.md) — concetti React/TypeScript con esempi dal codice
- [docs/guide/CALCOLI-PATRIMONIO.md](./docs/guide/CALCOLI-PATRIMONIO.md) — come si calcolano liquidità e rendimenti
- [PRODUCT.md](./PRODUCT.md) e [DESIGN.md](./DESIGN.md) — a chi serve Wally e il sistema grafico (li legge anche la skill Impeccable)

## Deploy

Target: **Vercel**, deploy automatico da `main`, con *Root Directory* impostata su `app` nelle impostazioni del progetto. Le variabili `VITE_FIREBASE_*` vanno impostate come Environment Variables del progetto Vercel (equivalenti a quelle di `.env.local` in locale). Vercel installa le dipendenze Python da `app/requirements.txt` e costruisce il frontend da `app/frontend/` (vedi `app/vercel.json`, che manda anche ogni `/api/...` a `app/api/index.py`).
