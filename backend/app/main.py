
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.bus_stops import router as bus_stops_router
from app.api.routes import router as routes_router
from app.api.route_stops import router as route_stops_router
from app.api.trips import router as trips_router
from app.api.bus_locations import router as bus_locations_router
from app.api.websocket import router as websocket_router
from app.api.eta import router as eta_router
from app.api.auth import router as auth_router
from app.api.users import router as users_router

from app.core.config import settings
from app.database.connection import check_database_connection

from app.api.buses import router as buses_router
from app.api.drivers import router as drivers_router

app = FastAPI(
    title="BusTrack AI API",
    description="Real-Time Intelligent Public Transport Tracking and Arrival Prediction System",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers AFTER creating app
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


@app.get("/")
def home():
    return {
        "message": "Welcome to BusTrack AI Backend",
        "status": "running"
    }


@app.get("/api/health")
def health_check():
    return {"status": "healthy"}


@app.get("/api/db-check")
def database_check():
    try:
        check_database_connection()
        return {
            "status": "connected",
            "database": settings.MYSQL_DATABASE
        }
    except Exception:
        return {
            "status": "disconnected",
            "database": settings.MYSQL_DATABASE
        }
