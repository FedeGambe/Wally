"""
L'app del backend: tutte le rotte /api/* di Wally.

Su Vercel la serve api/index.py (vercel.json manda lì ogni /api/...).
In locale: `npm run api`, e Vite inoltra /api a questa app.
"""
import os

from fastapi import FastAPI

from backend.routes import banca, fogli, passkey, previsioni, scritture

# Pagina di prova delle rotte: solo con WALLY_DOCS=1 (in locale, da .env.local), mai online.
_docs = os.environ.get("WALLY_DOCS") == "1"
app = FastAPI(title="Wally", docs_url="/api/docs" if _docs else None,
              openapi_url="/api/openapi.json" if _docs else None, redoc_url=None)
app.include_router(banca.router)
app.include_router(fogli.router)
app.include_router(passkey.router)
app.include_router(scritture.router)
app.include_router(previsioni.router)
