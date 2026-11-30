import asyncio
import logging
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import SessionLocal
from .routers import auth, doctor, followups, patient, reports, voice
from .seed import seed_database
from .services.notifications import run_due_escalations

# PHI-SAFE LOGGING: Never log request bodies, transcripts, symptoms, or lab values
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
access_logger = logging.getLogger("carebridge.http")


async def _scheduler_loop(stop_event: asyncio.Event):
    while not stop_event.is_set():
        try:
            db = SessionLocal()
            try:
                run_due_escalations(db)
            finally:
                db.close()
        except Exception:
            pass
        try:
            await asyncio.wait_for(stop_event.wait(), timeout=60.0)
        except asyncio.TimeoutError:
            continue


@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_database()
    stop_event = asyncio.Event()
    scheduler_task = asyncio.create_task(_scheduler_loop(stop_event))
    try:
        yield
    finally:
        stop_event.set()
        scheduler_task.cancel()
        try:
            await scheduler_task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="CareBridge Voice API",
    description="Voice-first multilingual healthcare journey backend (Postgres-ready SQLAlchemy 2.0).",
    version="1.0.0",
    lifespan=lifespan,
)

origins = [
    settings.frontend_origin,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(set(origins)),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PHISafeLoggingMiddleware:
    """Pure ASGI middleware (zero SSE buffering) that logs only metadata — never health content."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        req_id = uuid.uuid4().hex[:8]
        start = time.perf_counter()
        status_code = 500

        async def send_wrapper(message):
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = message["status"]
                headers = list(message.get("headers", []))
                headers.append((b"x-request-id", req_id.encode("ascii")))
                message["headers"] = headers
            await send(message)

        try:
            await self.app(scope, receive, send_wrapper)
        finally:
            elapsed_ms = round((time.perf_counter() - start) * 1000, 1)
            access_logger.info(
                "req_id=%s method=%s path=%s status=%s ms=%s",
                req_id,
                scope.get("method", ""),
                scope.get("path", ""),
                status_code,
                elapsed_ms,
            )


app.add_middleware(PHISafeLoggingMiddleware)


@app.get("/api/health")
def health():
    wispr_active = settings.stt_provider.strip().lower() == "wispr" and bool(settings.wispr_api_key.strip())
    return {
        "status": "ok",
        "stt_provider": settings.stt_provider,
        "wispr_configured": wispr_active,
        "gemini_configured": bool(settings.gemini_api_key.strip()),
        "tts_provider": settings.tts_provider,
        "database_dialect": "postgresql" if settings.database_url.startswith("postgres") else "sqlite",
    }


app.include_router(auth.router)
app.include_router(voice.router)
app.include_router(patient.router)
app.include_router(reports.router)
app.include_router(followups.router)
app.include_router(doctor.router)
