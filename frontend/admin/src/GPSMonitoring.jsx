
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "./GPSMonitoring.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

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

  useEffect(() => {
    if (!selectedBus) return;

    loadGpsData();

    const timer = window.setInterval(loadGpsData, 5000);

    return () => window.clearInterval(timer);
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

  function formatDate(value) {
    if (!value) return "Not available";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString();
  }

  return (
    <section className="admin-content gps-page">
      <button className="back-button" onClick={onBack}>
        ← Back to Dashboard
      </button>

      <div className="gps-heading">
        <div>
          <span className="gps-eyebrow">ADMINISTRATION</span>
          <h1>GPS Monitoring</h1>
          <p>Monitor bus locations and GPS movement.</p>
        </div>

        <button
          className="gps-refresh"
          onClick={loadGpsData}
          disabled={loading || !selectedBus}
        >
          ↻ Refresh
        </button>
      </div>

      {error && <div className="gps-error">{error}</div>}

      <div className="gps-toolbar">
        <label htmlFor="gps-bus-select">Select Bus</label>

        <select
          id="gps-bus-select"
          value={selectedBus}
          onChange={(e) => setSelectedBus(e.target.value)}
        >
          {buses.length === 0 && (
            <option value="">No buses available</option>
          )}

          {buses.map((bus) => (
            <option key={bus.bus_id} value={String(bus.bus_id)}>
              {bus.bus_number} — {bus.registration_number}
            </option>
          ))}
        </select>

        <span className="gps-check-time">
          Last checked: {lastChecked ? lastChecked.toLocaleTimeString() : "—"}
        </span>
      </div>

      <div className="gps-stats">
        <article className="gps-stat-card">
          <span>Selected Bus</span>
          <strong>{selectedBusInfo?.bus_number || "—"}</strong>
        </article>

        <article className="gps-stat-card">
          <span>Current Speed</span>
          <strong>
            {hasCoordinates && location.speed_kmh != null
              ? `${location.speed_kmh} km/h`
              : "—"}
          </strong>
        </article>

        <article className="gps-stat-card">
          <span>GPS Source</span>
          <strong>{hasCoordinates ? location.source : "NO DATA"}</strong>
        </article>

        <article className="gps-stat-card">
          <span>History Records</span>
          <strong>{history.length}</strong>
        </article>
      </div>

      <div className="gps-map-card">
        <div className="gps-section-heading">
          <div>
            <h2>Bus Live Location</h2>
            <p>
              {hasCoordinates
                ? "Latest location received from the backend."
                : "No GPS coordinates received for this bus yet."}
            </p>
          </div>

          <span className={hasCoordinates ? "gps-status online" : "gps-status offline"}>
            {hasCoordinates ? "LOCATION AVAILABLE" : "WAITING FOR GPS"}
          </span>
        </div>

        <div className="gps-map">
          <MapContainer
            center={mapPosition}
            zoom={hasCoordinates ? 15 : 12}
            scrollWheelZoom
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <RecenterMap location={hasCoordinates ? location : null} />

            {hasCoordinates && (
              <CircleMarker
                center={mapPosition}
                radius={11}
                pathOptions={{
                  color: "#ffffff",
                  weight: 3,
                  fillColor: "#1769e0",
                  fillOpacity: 1,
                }}
              >
                <Popup>
                  <strong>{selectedBusInfo?.bus_number || `Bus ${selectedBus}`}</strong>
                  <br />
                  Speed: {location.speed_kmh ?? "—"} km/h
                  <br />
                  Source: {location.source}
                </Popup>
              </CircleMarker>
            )}
          </MapContainer>

          {!hasCoordinates && (
            <div className="gps-map-empty">
              <strong>No bus location available</strong>
              <span>Send a GPS update to display the bus on the map.</span>
            </div>
          )}
        </div>

        {hasCoordinates && (
          <div className="gps-coordinates">
            <div>
              <span>Latitude</span>
              <strong>{location.latitude}</strong>
            </div>
            <div>
              <span>Longitude</span>
              <strong>{location.longitude}</strong>
            </div>
            <div>
              <span>Recorded At</span>
              <strong>{formatDate(location.recorded_at)}</strong>
            </div>
          </div>
        )}
      </div>

      <div className="gps-history-card">
        <div className="gps-section-heading">
          <div>
            <h2>GPS Location History</h2>
            <p>Latest 20 location records for the selected bus.</p>
          </div>
          <span>{history.length} Records</span>
        </div>

        {history.length === 0 ? (
          <div className="gps-history-empty">
            No GPS history available.
          </div>
        ) : (
          <div className="gps-table-wrapper">
            <table className="gps-table">
              <thead>
                <tr>
                  <th>Location ID</th>
                  <th>Latitude</th>
                  <th>Longitude</th>
                  <th>Speed</th>
                  <th>Source</th>
                  <th>Recorded At</th>
                </tr>
              </thead>

              <tbody>
                {history.map((item) => (
                  <tr key={item.location_id}>
                    <td>#{item.location_id}</td>
                    <td>{item.latitude}</td>
                    <td>{item.longitude}</td>
                    <td>
                      {item.speed_kmh == null
                        ? "—"
                        : `${item.speed_kmh} km/h`}
                    </td>
                    <td>{item.source}</td>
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
