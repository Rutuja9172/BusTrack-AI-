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
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const WS_BASE = API.replace(/^http/, "ws");

const busIcon = new L.DivIcon({
  html: `<div style="font-size:28px;line-height:28px;">🚌</div>`,
  className: "",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function RecenterMap({ location, follow }) {
  const map = useMap();
  useEffect(() => {
    if (location && follow) {
      map.setView([Number(location.latitude), Number(location.longitude)], 15);
    }
  }, [location, map, follow]);
  return null;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("passenger_token") || "");
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("passenger_user") || "null");
    } catch { return null; }
  });

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [buses, setBuses] = useState([]);
  const [selectedBus, setSelectedBus] = useState("");
  const [location, setLocation] = useState(null);
  const [history, setHistory] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [follow, setFollow] = useState(true);

  // ETA states
  const [destLat, setDestLat] = useState("17.6599");
  const [destLng, setDestLng] = useState("75.9064");
  const [traffic, setTraffic] = useState("1.2");
  const [etaResult, setEtaResult] = useState(null);
  const [etaLoading, setEtaLoading] = useState(false);
  const [etaError, setEtaError] = useState("");

  const wsRef = useRef(null);

  const authHeaders = useCallback(() => {
    const t = token || localStorage.getItem("passenger_token");
    return t ? { Authorization: `Bearer ${t}` } : {};
  }, [token]);

  // ---------- Login ----------
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      const res = await axios.post(`${API}/api/auth/login`, { email, password });
      const data = res.data;
      const accessToken = data.access_token || data.token;
      const userInfo = data.user || null;

      localStorage.setItem("passenger_token", accessToken);
      if (userInfo) localStorage.setItem("passenger_user", JSON.stringify(userInfo));
      setToken(accessToken);
      setUser(userInfo);
    } catch (err) {
      setAuthError(err.response?.data?.detail || "Login failed. Check credentials.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("passenger_token");
    localStorage.removeItem("passenger_user");
    setToken("");
    setUser(null);
  };

  // ---------- Load buses ----------
  const loadBuses = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/api/buses/`, { headers: authHeaders() });
      const records = Array.isArray(res.data) ? res.data : [];
      setBuses(records);
      if (records.length > 0) {
        setSelectedBus((cur) =>
          cur && records.some((b) => String(b.bus_id) === cur)
            ? cur
            : String(records[0].bus_id)
        );
      }
    } catch (err) {
      console.error("Load buses:", err);
    }
  }, [authHeaders]);

  useEffect(() => {
    if (token) loadBuses();
  }, [token, loadBuses]);

  // ---------- Load latest + history + WebSocket ----------
  const loadGps = useCallback(async (busId) => {
    if (!busId) return;
    try {
      const [latest, hist] = await Promise.allSettled([
        axios.get(`${API}/api/bus-locations/bus/${busId}/latest`, { headers: authHeaders() }),
        axios.get(`${API}/api/bus-locations/bus/${busId}/history?limit=50`, { headers: authHeaders() }),
      ]);
      if (latest.status === "fulfilled") setLocation(latest.value.data);
      else setLocation(null);

      if (hist.status === "fulfilled") {
        setHistory(Array.isArray(hist.value.data) ? hist.value.data : []);
      }
    } catch (err) {
      console.error(err);
    }
  }, [authHeaders]);

  useEffect(() => {
    if (!token || !selectedBus) return;

    loadGps(selectedBus);
    const poll = setInterval(() => loadGps(selectedBus), 15000);

    if (wsRef.current) {
      try { wsRef.current.close(); } catch {}
    }
    const ws = new WebSocket(`${WS_BASE}/ws/bus/${selectedBus}`);
    wsRef.current = ws;

    ws.onopen = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);
    ws.onerror = () => setWsConnected(false);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.event === "bus_location_updated") {
          setLocation(msg);
          setHistory((prev) => {
            if (prev.some((x) => x.location_id === msg.location_id)) return prev;
            return [msg, ...prev].slice(0, 50);
          });
        }
      } catch {}
    };

    return () => {
      clearInterval(poll);
      try { ws.close(); } catch {}
    };
  }, [token, selectedBus, loadGps]);

  // ---------- ETA calculation ----------
  const calculateETA = async () => {
    if (!location) {
      setEtaError("आधी बसचं live GPS लोकेशन यायला हवं.");
      return;
    }
    setEtaError("");
    setEtaLoading(true);
    setEtaResult(null);
    try {
      const distance = haversineKm(
        Number(location.latitude),
        Number(location.longitude),
        Number(destLat),
        Number(destLng)
      );
      const speed = Number(location.speed_kmh) > 0 ? Number(location.speed_kmh) : 25;
      const now = new Date();

      const res = await axios.post(
        `${API}/api/eta/predict`,
        {
          distance_km: Number(distance.toFixed(2)),
          speed_kmh: Number(speed.toFixed(1)),
          hour: now.getHours(),
          day_of_week: now.getDay(),
          traffic_factor: Number(traffic),
        },
        { headers: authHeaders() }
      );
      setEtaResult({ ...res.data, distance_km: distance.toFixed(2), speed_used: speed.toFixed(1) });
    } catch (err) {
      setEtaError(err.response?.data?.detail || "ETA calculation failed.");
    } finally {
      setEtaLoading(false);
    }
  };

  // ---------- Login Screen ----------
  if (!token) {
    return (
      <div className="login-wrap">
        <form className="login-card" onSubmit={handleLogin}>
          <h1>🚌 BusTrack AI</h1>
          <p>Passenger Portal — Live Bus Tracking</p>
          {authError && <div className="error">{authError}</div>}
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="passenger1@example.com"
            required
          />
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="तुझा पासवर्ड"
            required
          />
          <button type="submit">Login</button>
        </form>
      </div>
    );
  }

  const hasCoords =
    location &&
    Number.isFinite(Number(location.latitude)) &&
    Number.isFinite(Number(location.longitude));

  const mapCenter = hasCoords
    ? [Number(location.latitude), Number(location.longitude)]
    : [17.6599, 75.9064];

  const trail = history
    .slice()
    .reverse()
    .map((h) => [Number(h.latitude), Number(h.longitude)])
    .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));

  const selectedBusInfo = buses.find((b) => String(b.bus_id) === selectedBus);

  return (
    <div className="passenger-page">
      <header className="topbar">
        <div className="brand">🚌 BusTrack AI — Passenger</div>
        <div className="right">
          <span>{user?.full_name || user?.email || "Passenger"}</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="content">
        <div className="controls">
          <label>Select Bus:</label>
          <select value={selectedBus} onChange={(e) => setSelectedBus(e.target.value)}>
            {buses.length === 0 && <option value="">No buses</option>}
            {buses.map((b) => (
              <option key={b.bus_id} value={String(b.bus_id)}>
                {b.bus_number} {b.registration_number ? `— ${b.registration_number}` : ""}
              </option>
            ))}
          </select>
          <span className={`badge ${wsConnected ? "live" : "off"}`}>
            {wsConnected ? "● LIVE (WS)" : "○ POLLING"}
          </span>
          <button onClick={() => setFollow((f) => !f)}>
            {follow ? "🎯 Following" : "Free Pan"}
          </button>
        </div>

        <div className="stats">
          <div><span>Bus</span><strong>{selectedBusInfo?.bus_number || selectedBus || "-"}</strong></div>
          <div><span>Speed</span><strong>{location?.speed_kmh != null ? `${Number(location.speed_kmh).toFixed(1)} km/h` : "-"}</strong></div>
          <div><span>Latitude</span><strong>{hasCoords ? Number(location.latitude).toFixed(6) : "-"}</strong></div>
          <div><span>Longitude</span><strong>{hasCoords ? Number(location.longitude).toFixed(6) : "-"}</strong></div>
        </div>

        <div className="map-card">
          {!hasCoords && (
            <div className="map-empty">या बसचं अजून GPS लोकेशन आलेलं नाही.</div>
          )}
          <MapContainer center={mapCenter} zoom={14} style={{ height: "420px", width: "100%" }}>
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <RecenterMap location={location} follow={follow} />
            {trail.length > 1 && (
              <Polyline positions={trail} pathOptions={{ color: "#2563eb", weight: 4 }} />
            )}
            {hasCoords && (
              <CircleMarker
                center={mapCenter}
                radius={12}
                pathOptions={{ color: "#1d4ed8", fillColor: "#3b82f6", fillOpacity: 0.9 }}
              >
                <Popup>
                  🚌 {selectedBusInfo?.bus_number} <br />
                  Speed: {location?.speed_kmh ?? "-"} km/h
                </Popup>
              </CircleMarker>
            )}
          </MapContainer>
        </div>

        <div className="eta-card">
          <h2>🤖 ETA Prediction</h2>
          <div className="eta-grid">
            <div>
              <label>Destination Lat</label>
              <input value={destLat} onChange={(e) => setDestLat(e.target.value)} />
            </div>
            <div>
              <label>Destination Lng</label>
              <input value={destLng} onChange={(e) => setDestLng(e.target.value)} />
            </div>
            <div>
              <label>Traffic Factor (1.0 = normal)</label>
              <input value={traffic} onChange={(e) => setTraffic(e.target.value)} />
            </div>
            <div className="eta-btn-wrap">
              <button onClick={calculateETA} disabled={etaLoading || !hasCoords}>
                {etaLoading ? "Calculating..." : "Calculate ETA"}
              </button>
            </div>
          </div>
          {etaError && <div className="error">{etaError}</div>}
          {etaResult && (
            <div className="eta-result">
              <strong>⏱ ETA: {etaResult.estimated_travel_time_minutes} minutes</strong>
              <span> (Distance: {etaResult.distance_km} km, Speed: {etaResult.speed_used} km/h, Method: {etaResult.method || "RULE_BASED"})</span>
            </div>
          )}
        </div>

        <div className="history-card">
          <h2>Recent GPS History</h2>
          {history.length === 0 ? (
            <p className="empty">No history yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th><th>Lat</th><th>Lng</th><th>Speed</th><th>Time</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 20).map((h, i) => (
                  <tr key={h.location_id ?? i}>
                    <td>{i + 1}</td>
                    <td>{Number(h.latitude).toFixed(5)}</td>
                    <td>{Number(h.longitude).toFixed(5)}</td>
                    <td>{h.speed_kmh != null ? Number(h.speed_kmh).toFixed(1) : "-"}</td>
                    <td>{h.recorded_at ? new Date(h.recorded_at).toLocaleTimeString() : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}