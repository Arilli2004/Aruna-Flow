import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from app.api.v1 import admission, analytics, auth, incidents, simulation, telemetry, tokens, zones
from app.api.advanced import admin_portal, bookings, devotees, girivalam, verification
from app.api.ws import live_hub
from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.seed import seed_database
from app.services.operations_service import get_zone_live_statuses


async def _background_simulator_loop(interval_seconds: float) -> None:
    settings = get_settings()
    while True:
        await asyncio.sleep(interval_seconds)
        db = SessionLocal()
        try:
            zones_data = telemetry.advance_simulated_telemetry(db, settings)
            await live_hub.broadcast({"type": "TELEMETRY_UPDATE", "zones": zones_data})
        except asyncio.CancelledError:
            raise
        except Exception:
            # Keep background loop resilient without crashing server
            pass
        finally:
            db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db, settings)
    finally:
        db.close()

    sim_task = None
    if settings.env != "test":
        sim_task = asyncio.create_task(_background_simulator_loop(settings.simulator_interval_seconds))
    try:
        yield
    finally:
        if sim_task:
            sim_task.cancel()
            try:
                await sim_task
            except asyncio.CancelledError:
                pass


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="ARUNA FLOW API",
        version="0.1.0",
        description=(
            "Independent innovation prototype API for temple crowd-flow intelligence, "
            "stoppage diagnosis, human-supervised admission recommendations, and crowd simulation."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.middleware("http")
    async def security_headers_middleware(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        return response

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, _exc: Exception):
        return JSONResponse(
            status_code=500,
            content={"error": {"code": "INTERNAL_ERROR", "message": "Unexpected server error"}},
        )

    @app.get("/health", tags=["Health"])
    def health_check():
        return {"status": "ok", "prototype": True}

    @app.get("/ready", tags=["Health"])
    def readiness_check():
        db = SessionLocal()
        try:
            db.execute(text("SELECT 1"))
            return {"status": "ready", "database": "connected"}
        finally:
            db.close()

    api_prefix = "/api/v1"
    app.include_router(auth.router, prefix=api_prefix)
    app.include_router(zones.router, prefix=api_prefix)
    app.include_router(admission.router, prefix=api_prefix)
    app.include_router(incidents.router, prefix=api_prefix)
    app.include_router(tokens.router, prefix=api_prefix)
    app.include_router(telemetry.router, prefix=api_prefix)
    app.include_router(simulation.router, prefix=api_prefix)
    app.include_router(analytics.router, prefix=api_prefix)

    # Part 10 modular endpoints mounted cleanly under /api
    app.include_router(devotees.router, prefix="/api")
    app.include_router(bookings.bookings_router, prefix="/api")
    app.include_router(bookings.scheduling_router, prefix="/api")
    app.include_router(girivalam.router, prefix="/api")
    app.include_router(verification.router, prefix="/api")
    app.include_router(admin_portal.router, prefix="/api")

    @app.websocket("/ws/live")
    async def websocket_live(websocket: WebSocket):
        await live_hub.connect(websocket)
        db = SessionLocal()
        try:
            await websocket.send_json({"type": "TELEMETRY_SNAPSHOT", "zones": get_zone_live_statuses(db)})
            while True:
                await websocket.receive_text()
        except WebSocketDisconnect:
            pass
        finally:
            db.close()
            await live_hub.disconnect(websocket)

    return app


app = create_app()
