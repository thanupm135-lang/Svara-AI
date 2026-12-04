"""Samvaad-Sevai backend entrypoint.

Run from the backend/ folder:
    uvicorn app.main:app --reload --port 8001
    python -m app.main            # same thing, port-safe
Docs: http://127.0.0.1:8001/docs

Six routes, frozen:
1. POST   /api/transcribe       audio -> transcript (+ text_en)
2. POST   /api/analyze          transcript -> category/urgency/sentiment/queue/confidence
3. POST   /api/tickets          create ticket (auto-analyzes if fields omitted)
4. GET    /api/tickets          dashboard list (?language=&queue=&needs_review=)
5. PATCH  /api/tickets/{id}     transcript correction -> optional re-analysis
6. GET    /api/spikes           (queue, ward) clusters spiking vs baseline

The ticket JSON shape lives in app/models/ticket.py and must never change shape.
"""

from __future__ import annotations
import os
import sys
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

from app.routes import auth, complaint, dashboard, ticket
from app.services import translation
from app.utils.helpers import UPLOAD_DIR


def _load_dotenv() -> None:
    """Read .env correctly whether running from root or backend/ directory."""
    try:
        # Check backend/.env relative to UPLOAD_DIR (backend/uploads -> backend/.env)
        backend_env = UPLOAD_DIR.parent / ".env"
        # Check root level .env (backend/uploads -> backend -> root/.env)
        root_env = UPLOAD_DIR.parent.parent / ".env"
        
        if backend_env.exists():
            load_dotenv(dotenv_path=backend_env)
        elif root_env.exists():
            load_dotenv(dotenv_path=root_env)
        else:
            load_dotenv()  # Fallback to standard environment lookup
    except Exception as e:
        print(f"[env error] Failed to load .env file: {e}", flush=True)


def create_app() -> FastAPI:
    _load_dotenv()

    app = FastAPI(title="Samvaad-Sevai API", version="1.1.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(complaint.router)
    app.include_router(ticket.router)
    app.include_router(dashboard.router)
    app.include_router(auth.router)  # empty until real auth exists

    # The clips saved by /api/transcribe are served back to the dashboard here
    app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

    INDEX_HTML = """
<!doctype html><html><head><meta charset="utf-8">
<title>Samvaad-Sevai</title>
<style>
  body{font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:40px}
  h1{font-size:22px;margin:0 0 4px}p.sub{color:#94a3b8;margin:0 0 28px;font-size:13px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;max-width:900px}
  a.card{display:block;padding:16px 18px;border:1px solid #1e293b;border-radius:10px;
         background:#111c33;color:#e2e8f0;text-decoration:none;transition:.15s}
  a.card:hover{border-color:#38bdf8;background:#16243f;transform:translateY(-1px)}
  a.card b{display:block;font-size:14px;margin-bottom:4px}
  a.card span{color:#94a3b8;font-size:12px;font-family:ui-monospace,monospace}
  footer{margin-top:32px;color:#64748b;font-size:12px}
</style></head><body>
<h1>Samvaad-Sevai API</h1>
<p class="sub">One server, one port &mdash; every page below is a path on it.</p>
<div class="grid">
  <a class="card" href="/docs"><b>Swagger Docs</b><span>GET /docs</span></a>
  <a class="card" href="/redoc"><b>ReDoc</b><span>GET /redoc</span></a>
  <a class="card" href="/health"><b>Health / model status</b><span>GET /health</span></a>
  <a class="card" href="/api/tickets"><b>Tickets</b><span>GET /api/tickets</span></a>
  <a class="card" href="/api/tickets?needs_review=true"><b>Needs review</b><span>GET /api/tickets?needs_review=true</span></a>
  <a class="card" href="/api/spikes?min_count=2"><b>Spikes</b><span>GET /api/spikes?min_count=2</span></a>
  <a class="card" href="/uploads/"><b>Uploaded clips</b><span>GET /uploads/</span></a>
</div>
<footer>POST routes need a body &mdash; open them from /docs.</footer>
</body></html>
"""

    @app.get("/", response_class=HTMLResponse, include_in_schema=False)
    def index() -> str:
        return INDEX_HTML

    @app.get("/health", tags=["ops"])
    def health() -> dict[str, Any]:
        groq_key = os.getenv("GROQ_API_KEY")
        openai_key = os.getenv("OPENAI_API_KEY")

        if groq_key:
            llm_status = "groq"
        elif openai_key:
            llm_status = "openai"
        else:
            llm_status = "heuristic"

        return {
            "status": "ok",
            "whisper_model": os.getenv("GROQ_STT_MODEL", os.getenv("WHISPER_MODEL", "whisper-large-v3-turbo")),
            "whisper_compute": os.getenv("WHISPER_COMPUTE", "cloud"),
            "llm": llm_status,
            "translation": translation.slot_status(),
        }

    return app


app = create_app()


if __name__ == "__main__":  # pragma: no cover
    import uvicorn

    def _flag(name: str) -> str | None:
        return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else None

    try:
        port = int(_flag("--port") or os.getenv("PORT") or 8001)
    except ValueError:
        port = 8001
    if port <= 0:  # some shells export PORT=0
        port = 8001

    reload_flag = "--reload" in sys.argv
    print(f"[setup] serving on http://127.0.0.1:{port}/docs", flush=True)
    uvicorn.run("app.main:app" if reload_flag else app, host="127.0.0.1", port=port, reload=reload_flag)