
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import "./index.css";

const API = "http://127.0.0.1:8000";

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("driver_token") || "");
  const [driver, setDriver] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("driver_user") || "null");
    } catch {
      return null;
    }
  });

  const [busId, setBusId] = useState("1");
  const [tracking, setTracking] = useState(false);
  const [position, setPosition] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const watchId = useRef(null);
  const lastSent = useRef(0);

  async function login(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await axios.post(`${API}/api/auth/login`, {
        email,
        password,
      });

      const { access_token, user } = response.data;

      if (user.role !== "DRIVER") {
        setError("This account is not registered as a DRIVER.");
        setLoading(false);
        return;
      }

      localStorage.setItem("driver_token", access_token);
      localStorage.setItem("driver_user", JSON.stringify(user));

      setToken(access_token);
      setDriver(user);
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed. Check backend.");
    } finally {
      setLoading(false);
    }
  }

  async function sendLocation(coords) {
    const now = Date.now();

    // Send a location update every 5 seconds
    if (now - lastSent.current < 5000) return;

    lastSent.current = now;

    const payload = {
      bus_id: Number(busId),
      trip_id: null,
      latitude: coords.latitude,
      longitude: coords.longitude,
      speed_kmh:
        coords.speed !== null
          ? Number((coords.speed * 3.6).toFixed(2))
          : null,
      recorded_at: new Date().toISOString(),
      source: "LIVE_GPS",
    };

    setPosition(payload);

    try {
      await axios.post(`${API}/api/bus-locations/`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setMessage("GPS location sent successfully.");
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to send GPS location to backend."
      );
      setMessage("");
    }
  }

  function startTracking() {
    setError("");
    setMessage("");

    if (!navigator.geolocation) {
      setError("GPS is not supported by this browser.");
      return;
    }

    if (!busId || Number(busId) <= 0) {
      setError("Enter a valid Bus ID.");
      return;
    }

    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
    }

    lastSent.current = 0;

    watchId.current = navigator.geolocation.watchPosition(
      (result) => {
        setPosition({
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
          speed_kmh:
            result.coords.speed !== null
              ? Number((result.coords.speed * 3.6).toFixed(2))
              : null,
        });

        sendLocation(result.coords);
      },
      (err) => {
        setError(`GPS error: ${err.message}`);
        stopTracking();
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 15000,
      }
    );

    setTracking(true);
    setMessage("Waiting for GPS location permission...");
  }

  function stopTracking() {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }

    setTracking(false);
    setMessage("GPS tracking stopped.");
  }

  function logout() {
    stopTracking();
    localStorage.removeItem("driver_token");
    localStorage.removeItem("driver_user");
    setToken("");
    setDriver(null);
  }

  useEffect(() => {
    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
  }, []);

  if (!token || !driver) {
    return (
      <main className="login-page">
        <form className="login-card" onSubmit={login}>
          <h1>BusTrack AI</h1>
          <p>Driver Portal</p>

          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Driver email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            required
          />

          {error && <p className="error">{error}</p>}

          <button className="primary" disabled={loading}>
            {loading ? "Please wait..." : "Driver Login"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="driver-page">
      <nav className="driver-nav">
        <div>
          <h2>BusTrack AI</h2>
          <span>Driver GPS Portal</span>
        </div>
        <button onClick={logout}>Logout</button>
      </nav>

      <section className="driver-card">
        <h1>Welcome, {driver.full_name}</h1>
        <p>Share your current bus location with passengers.</p>

        <label>Bus ID</label>
        <input
          type="number"
          min="1"
          value={busId}
          disabled={tracking}
          onChange={(e) => setBusId(e.target.value)}
        />

        <div className="tracking-status">
          <strong>Tracking status:</strong>{" "}
          {tracking ? "GPS Tracking Active" : "Stopped"}
        </div>

        {!tracking ? (
          <button className="primary" onClick={startTracking}>
            Start GPS Tracking
          </button>
        ) : (
          <button className="stop" onClick={stopTracking}>
            Stop GPS Tracking
          </button>
        )}

        {message && <p className="success">{message}</p>}
        {error && <p className="error">{error}</p>}

        {position && (
          <div className="location-box">
            <h3>Current GPS Coordinates</h3>
            <p>
              <strong>Latitude:</strong>{" "}
              {Number(position.latitude).toFixed(7)}
            </p>
            <p>
              <strong>Longitude:</strong>{" "}
              {Number(position.longitude).toFixed(7)}
            </p>
            <p>
              <strong>Speed:</strong>{" "}
              {position.speed_kmh ?? "Unavailable"} km/h
            </p>
          </div>
        )}

        <p className="note">
          Keep this page open while sharing your location. GPS permission is
          required.
        </p>
      </section>
    </main>
  );
}
