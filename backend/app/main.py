from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from pathlib import Path

from app.api.bus_stops import router as bus_stops_router
from app.api.routes import router as routes_router
from app.api.route_stops import router as route_stops_router
from app.api.trips import router as trips_router
from app.api.bus_locations import router as bus_locations_router
from app.api.websocket import router as websocket_router
from app.api.eta import router as eta_router
from app.api.auth import router as auth_router
from app.api.users import router as users_router
from app.api.buses import router as buses_router
from app.api.drivers import router as drivers_router

from app.core.config import settings
from app.database.connection import check_database_connection

app = FastAPI(
    title="BusTrack AI API",
    description="Real-Time Intelligent Public Transport Tracking and Arrival Prediction System",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------- API Routers ----------------
app.include_router(buses_router)
app.include_router(drivers_router)
app.include_router(bus_stops_router)
app.include_router(routes_router)
app.include_router(route_stops_router)
app.include_router(trips_router)
app.include_router(bus_locations_router)
app.include_router(websocket_router)
app.include_router(eta_router)
app.include_router(auth_router)
app.include_router(users_router)


# ---------------- Home Landing Page ----------------
@app.get("/", response_class=HTMLResponse)
def home():
    return """
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>BusTrack AI - Portal</title>
      <style>
        body {
          font-family: system-ui, -apple-system, sans-serif;
          background: #0f172a;
          color: #f8fafc;
          padding: 40px 20px;
          text-align: center;
        }
        h1 { color: #38bdf8; margin-bottom: 8px; }
        p { color: #94a3b8; margin-top: 0; }
        .grid {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          justify-content: center;
          margin-top: 30px;
        }
        a {
          display: block;
          width: 240px;
          padding: 20px;
          background: #1e293b;
          border: 1px solid #334155;
          border-radius: 14px;
          color: #fff;
          text-decoration: none;
          font-weight: 700;
          font-size: 16px;
          transition: 0.2s;
        }
        a:hover {
          background: #2563eb;
          border-color: #3b82f6;
          transform: translateY(-2px);
        }
        span {
          display: block;
          font-size: 12px;
          font-weight: 400;
          color: #cbd5e1;
          margin-top: 6px;
        }
      </style>
    </head>
    <body>
      <h1>🚌 BusTrack AI Backend</h1>
      <p>Real-Time Intelligent Public Transport Tracking System</p>

      <div class="grid">
        <a href="/docs">
          📖 Swagger API Docs
          <span>Test all backend APIs</span>
        </a>
        <a href="/driver/">
          📱 Driver GPS Sender
          <span>Phone 1 — sends live GPS</span>
        </a>
        <a href="/live/">
          🗺️ Live Bus Map
          <span>Phone 2 / Friend — watches live bus</span>
        </a>
      </div>
    </body>
    </html>
    """


# ---------------- Health & DB Check ----------------
@app.get("/api/health")
def health_check():
    return {"status": "healthy"}


@app.get("/api/db-check")
def database_check():
    try:
        check_database_connection()
        return {
            "status": "connected",
            "database": settings.MYSQL_DATABASE,
        }
    except Exception:
        return {
            "status": "disconnected",
            "database": settings.MYSQL_DATABASE,
        }


# ---------------- Static Frontend Mounts ----------------
BASE_DIR = Path(__file__).resolve().parent.parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

if (FRONTEND_DIR / "driver").exists():
    app.mount(
        "/driver",
        StaticFiles(directory=FRONTEND_DIR / "driver", html=True),
        name="driver",
    )

if (FRONTEND_DIR / "live").exists():
    app.mount(
        "/live",
        StaticFiles(directory=FRONTEND_DIR / "live", html=True),
        name="live",
    )

if (FRONTEND_DIR / "passenger").exists():
    app.mount(
        "/passenger",
        StaticFiles(directory=FRONTEND_DIR / "passenger", html=True),
        name="passenger",
    )