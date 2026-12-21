import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polyline,
  Popup,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "./GPSMonitoring.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const WS_BASE = API.replace(/^http/, "ws");

function getConfig() {
  const token = localStorage.getItem("admin_token");

  return {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  };
}

function RecenterMap({ location }) {
  const map = useMap();

  useEffect(() => {
    if (location) {
      map.setView(
        [Number(location.latitude), Number(location.longitude)],
        15
      );
    }
  }, [location, map]);

  return null;
}

export default function GPSMonitoring({ onBack }) {
  const [buses, setBuses] = useState([]);
  const [selectedBus, setSelectedBus] = useState("");
  const [location, setLocation] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastChecked, setLastChecked] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);

  const wsRef = useRef(null);

  // ---------------------------------------------
  // 1. Load all buses
  // ---------------------------------------------
  const loadBuses = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/api/buses/`, getConfig());
      const records = Array.isArray(response.data) ? response.data : [];

      setBuses(records);

      if (records.length > 0) {
        setSelectedBus((current) =>
          current && records.some((bus) => String(bus.bus_id) === current)
            ? current
            : String(records[0].bus_id)
        );
      } else {
        setSelectedBus("");
      }
    } catch (err) {
      console.error("Load buses:", err.response?.data || err);
      setError("Unable to load buses. Check the backend API.");
    }
  }, []);

  // ---------------------------------------------
  // 2. Load latest + history via REST
  // ---------------------------------------------
  const loadGpsData = useCallback(async () => {
    if (!selectedBus) {
      setLocation(null);
      setHistory([]);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [latestResult, historyResult] = await Promise.allSettled([
        axios.get(
          `${API}/api/bus-locations/bus/${selectedBus}/latest`,
          getConfig()
        ),
        axios.get(
          `${API}/api/bus-locations/bus/${selectedBus}/history?limit=20`,
          getConfig()
        ),
      ]);

      if (latestResult.status === "fulfilled") {
        setLocation(latestResult.value.data);
      } else {
        setLocation(null);

        if (latestResult.reason.response?.status !== 404) {
          throw latestResult.reason;
        }
      }

      if (historyResult.status === "fulfilled") {
        setHistory(
          Array.isArray(historyResult.value.data)
            ? historyResult.value.data
            : []
        );
      } else {
        setHistory([]);
        console.error(
          "GPS history:",
          historyResult.reason.response?.data || historyResult.reason
        );
      }

      setLastChecked(new Date());
    } catch (err) {
      console.error("GPS data:", err.response?.data || err);
      setError(
        err.response?.data?.detail || "Unable to retrieve GPS information."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedBus]);

  useEffect(() => {
    loadBuses();
  }, [loadBuses]);

  // ---------------------------------------------
  // 3. REST polling + WebSocket live connection
  // ---------------------------------------------
  useEffect(() => {
    if (!selectedBus) return;

    loadGpsData();

    // Polling fallback (दर 15 सेकंदाला — WS असेल तर लगेच update होईल)
    const timer = window.setInterval(loadGpsData, 15000);

    // WebSocket connect
    const wsUrl = `${WS_BASE}/ws/bus/${selectedBus}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("✅ WS connected:", wsUrl);
      setWsConnected(true);
    };

    ws.onclose = () => {
      console.log("🔌 WS closed");
      setWsConnected(false);
    };

    ws.onerror = (e) => {
      console.error("❌ WS error:", e);
      setWsConnected(false);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);

        if (msg.event === "bus_location_updated") {
          const newLoc = {
            location_id: msg.location_id,
            bus_id: msg.bus_id,
            trip_id: msg.trip_id,
            latitude: msg.latitude,
            longitude: msg.longitude,
            speed_kmh: msg.speed_kmh,
            recorded_at: msg.recorded_at,
            source: msg.source,
          };

          setLocation(newLoc);
          setLastChecked(new Date());

          // History मध्ये नवीन point prepend कर (duplicate टाळून)
          setHistory((prev) => {
            const exists = prev.some(
              (item) => item.location_id === newLoc.location_id
            );
            if (exists) return prev;
            return [newLoc, ...prev].slice(0, 50);
          });
        }
      } catch (parseErr) {
        console.error("WS parse error:", parseErr);
      }
    };

    return () => {
      window.clearInterval(timer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [selectedBus, loadGpsData]);

  const selectedBusInfo = buses.find(
    (bus) => String(bus.bus_id) === selectedBus
  );

  const hasCoordinates =
    location &&
    Number.isFinite(Number(location.latitude)) &&
    Number.isFinite(Number(location.longitude));

  const mapPosition = hasCoordinates
    ? [Number(location.latitude), Number(location.longitude)]
    : [18.5204, 73.8567];

  // History trail points (oldest → newest)
  const trailPositions = history
    .slice()
    .reverse()
    .map((item) => [Number(item.latitude), Number(item.longitude)])
    .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));

  function formatDate(value) {
    if (!value) return "Not available";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString();
  }

  return (
    <section className="admin-content gps-page">
      {onBack && (
        <button className="back-button" onClick={onBack}>
          ← Back to Dashboard
        </button>
      )}

      {/* Heading */}
      <div className="gps-heading">
        <div>
          <div className="gps-eyebrow">REAL-TIME TRACKING</div>
          <h1>GPS Monitoring</h1>
          <p>Monitor live bus positions and recent location history.</p>
        </div>

        <button
          className="gps-refresh"
          onClick={loadGpsData}
          disabled={loading || !selectedBus}
        >
          {loading ? "Refreshing..." : "↻ Refresh GPS"}
        </button>
      </div>

      {error && <div className="gps-error">{error}</div>}

      {/* Bus selector toolbar */}
      <div className="gps-toolbar">
        <label htmlFor="bus-select">Select Bus</label>
        <select
          id="bus-select"
          value={selectedBus}
          onChange={(e) => setSelectedBus(e.target.value)}
        >
          {buses.length === 0 && <option value="">No buses found</option>}
          {buses.map((bus) => (
            <option key={bus.bus_id} value={String(bus.bus_id)}>
              {bus.bus_number || `Bus #${bus.bus_id}`}
              {bus.registration_number
                ? ` — ${bus.registration_number}`
                : ""}
            </option>
          ))}
        </select>

        <span className="gps-check-time">
          Last checked: {lastChecked ? lastChecked.toLocaleTimeString() : "-"}
        </span>
      </div>

      {/* Stats cards */}
      <div className="gps-stats">
        <div className="gps-stat-card">
          <span>Bus</span>
          <strong>
            {selectedBusInfo?.bus_number || (selectedBus ? `#${selectedBus}` : "-")}
          </strong>
        </div>

        <div className="gps-stat-card">
          <span>Speed</span>
          <strong>
            {location?.speed_kmh != null
              ? `${Number(location.speed_kmh).toFixed(1)} km/h`
              : "-"}
          </strong>
        </div>

        <div className="gps-stat-card">
          <span>Source</span>
          <strong>{location?.source || "-"}</strong>
        </div>

        <div className="gps-stat-card">
          <span>Recorded At</span>
          <strong>
            {location?.recorded_at ? formatDate(location.recorded_at) : "-"}
          </strong>
        </div>
      </div>

      {/* Map Card */}
      <div className="gps-map-card">
        <div className="gps-section-heading">
          <div>
            <h2>Live Map</h2>
            <p>Live position updates via WebSocket.</p>
          </div>

          <span
            className={`gps-status ${wsConnected ? "online" : "offline"}`}
          >
            {wsConnected ? "● LIVE (WS)" : "○ POLLING"}
          </span>
        </div>

        <div className="gps-map">
          {!hasCoordinates && (
            <div className="gps-map-empty">
              <strong>No GPS location yet for this bus</strong>
              <span>Waiting for driver GPS updates...</span>
            </div>
          )}

          <MapContainer center={mapPosition} zoom={14}>
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <RecenterMap location={location} />

            {trailPositions.length > 1 && (
              <Polyline
                positions={trailPositions}
                pathOptions={{ color: "#1769e0", weight: 4 }}
              />
            )}

            {hasCoordinates && (
              <CircleMarker
                center={mapPosition}
                radius={12}
                pathOptions={{
                  color: "#1769e0",
                  fillColor: "#1769e0",
                  fillOpacity: 0.85,
                }}
              >
                <Popup>
                  <strong>
                    {selectedBusInfo?.bus_number || `Bus #${selectedBus}`}
                  </strong>
                  <br />
                  Lat: {Number(location.latitude).toFixed(6)}
                  <br />
                  Lng: {Number(location.longitude).toFixed(6)}
                  <br />
                  Speed:{" "}
                  {location.speed_kmh != null
                    ? `${Number(location.speed_kmh).toFixed(1)} km/h`
                    : "-"}
                </Popup>
              </CircleMarker>
            )}
          </MapContainer>
        </div>

        {/* Coordinates */}
        <div className="gps-coordinates">
          <div>
            <span>Latitude</span>
            <strong>
              {hasCoordinates
                ? Number(location.latitude).toFixed(6)
                : "Not available"}
            </strong>
          </div>

          <div>
            <span>Longitude</span>
            <strong>
              {hasCoordinates
                ? Number(location.longitude).toFixed(6)
                : "Not available"}
            </strong>
          </div>

          <div>
            <span>Trip ID</span>
            <strong>{location?.trip_id ?? "Not available"}</strong>
          </div>
        </div>
      </div>

      {/* History Card */}
      <div className="gps-history-card">
        <div className="gps-section-heading">
          <div>
            <h2>Recent GPS History</h2>
            <p>Last 20 recorded locations for this bus.</p>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="gps-history-empty">
            No GPS history available yet.
          </div>
        ) : (
          <div className="gps-table-wrapper">
            <table className="gps-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Latitude</th>
                  <th>Longitude</th>
                  <th>Speed (km/h)</th>
                  <th>Trip</th>
                  <th>Source</th>
                  <th>Recorded At</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item, index) => (
                  <tr key={item.location_id ?? index}>
                    <td>{index + 1}</td>
                    <td>{Number(item.latitude).toFixed(6)}</td>
                    <td>{Number(item.longitude).toFixed(6)}</td>
                    <td>
                      {item.speed_kmh != null
                        ? Number(item.speed_kmh).toFixed(1)
                        : "-"}
                    </td>
                    <td>{item.trip_id ?? "-"}</td>
                    <td>{item.source || "-"}</td>
                    <td>{formatDate(item.recorded_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}