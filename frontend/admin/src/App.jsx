
import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import GPSMonitoring from "./GPSMonitoring";

import BusManagement from "./BusManagement";
import DriverManagement from "./DriverManagement";
import UserManagement from "./UserManagement";
import RouteManagement from "./RouteManagement";
import BusStopManagement from "./BusStopManagement";
import TripManagement from "./TripManagement";

import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const modules = [
  {
    title: "Bus Management",
    page: "buses",
    key: "buses",
    icon: "🚌",
    description: "Register and manage transport buses",
  },
  {
    title: "Driver Management",
    page: "drivers",
    key: "drivers",
    icon: "👨‍✈️",
    description: "Add and manage driver accounts",
  },
  {
    title: "Route Management",
    page: "routes",
    key: "routes",
    icon: "🛣️",
    description: "Create and manage transport routes",
  },
  {
    title: "Bus Stop Management",
    page: "stops",
    key: "stops",
    icon: "🚏",
    description: "Manage registered bus stops",
  },
  {
    title: "Trip Management",
    page: "trips",
    key: "trips",
    icon: "📅",
    description: "Schedule and manage trips",
  },
  {
    title: "GPS Monitoring",
    page: "gps",
    key: "gps",
    icon: "📍",
    description: "Monitor bus GPS locations",
  },
];

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("admin_user") || "null");
    } catch {
      return null;
    }
  });

  const [activePage, setActivePage] = useState("dashboard");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [dataError, setDataError] = useState("");

  const [stats, setStats] = useState({
    buses: 0,
    drivers: 0,
    routes: 0,
    stops: 0,
    trips: 0,
  });

  const getConfig = useCallback(() => {
    const token = localStorage.getItem("admin_token");

    return {
      headers: token
        ? { Authorization: `Bearer ${token}` }
        : {},
    };
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");

    setUser(null);
    setActivePage("dashboard");
    setEmail("");
    setPassword("");
    setError("");
    setDataError("");
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!localStorage.getItem("admin_token")) {
      logout();
      return;
    }

    const endpoints = [
      { key: "buses", url: "/api/buses/" },
      { key: "drivers", url: "/api/drivers/" },
      { key: "routes", url: "/api/routes/" },
      { key: "stops", url: "/api/bus-stops/" },
      { key: "trips", url: "/api/trips/" },
    ];

    const results = await Promise.allSettled(
      endpoints.map((item) =>
        axios.get(`${API}${item.url}`, getConfig())
      )
    );

    const newStats = {};
    const failed = [];

    results.forEach((result, index) => {
      const key = endpoints[index].key;

      if (result.status === "fulfilled") {
        newStats[key] = Array.isArray(result.value.data)
          ? result.value.data.length
          : 0;
      } else {
        newStats[key] = 0;
        failed.push(key);
        console.error(`${key} API error:`, result.reason);
      }
    });

    setStats((previous) => ({
      ...previous,
      ...newStats,
    }));

    setDataError(
      failed.length
        ? `Unable to load: ${failed.join(", ")}. Check backend APIs.`
        : ""
    );
  }, [getConfig, logout]);

  useEffect(() => {
    if (user) {
      loadDashboard();
    }
  }, [user, loadDashboard]);

  async function handleLogin(e) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await axios.post(
        `${API}/api/auth/login`,
        {
          email: email.trim(),
          password,
        }
      );

      const {
        access_token,
        user: loggedUser,
      } = response.data;

      if (!["ADMIN", "OPERATOR_ADMIN"].includes(loggedUser.role)) {
        setError("Access denied. Admin account required.");
        return;
      }

      localStorage.setItem("admin_token", access_token);
      localStorage.setItem(
        "admin_user",
        JSON.stringify(loggedUser)
      );

      setUser(loggedUser);
      setActivePage("dashboard");
      setPassword("");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Login failed. Check backend."
      );
    } finally {
      setLoading(false);
    }
  }

  function openPage(page) {
    setActivePage(page);
    setDataError("");
  }

  function backToDashboard() {
    setActivePage("dashboard");
    loadDashboard();
  }

  // All management pages are connected here.
  const pageComponents = {
  buses: <BusManagement onBack={backToDashboard} />,
  drivers: <DriverManagement onBack={backToDashboard} />,
  routes: <RouteManagement onBack={backToDashboard} />,
  stops: <BusStopManagement onBack={backToDashboard} />,
  trips: <TripManagement onBack={backToDashboard} />,
  gps: <GPSMonitoring onBack={backToDashboard} />,
};

  // Login screen
  if (!user) {
    return (
      <main className="admin-login">
        <form className="login-card" onSubmit={handleLogin}>
          <h1>🚌 BusTrack AI</h1>
          <p>Administrator Portal</p>

          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Admin email"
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

          <button type="submit" disabled={loading}>
            {loading ? "Please wait..." : "Admin Login"}
          </button>
        </form>
      </main>
    );
  }

  // Management pages
  if (activePage !== "dashboard") {
    const selected = modules.find(
      (item) => item.page === activePage
    );

    return (
      <main className="admin-dashboard">
        <nav className="admin-navbar">
          <h2>🚌 BusTrack AI - Admin</h2>
          <button onClick={logout}>Logout</button>
        </nav>

        {pageComponents[activePage] || (
          <section className="admin-content module-placeholder">
            <button
              className="back-button"
              onClick={backToDashboard}
            >
              ← Back to Dashboard
            </button>

            <h1>{selected?.title || "Management"}</h1>

            <p>
              This module is not connected yet. We will connect
              its management screen to the backend next.
            </p>
          </section>
        )}
      </main>
    );
  }

  // Main dashboard
  return (
    <main className="admin-dashboard">
      <nav className="admin-navbar">
        <h2>🚌 BusTrack AI - Admin</h2>

        <div className="nav-user">
          <span>{user.full_name}</span>
          <button onClick={logout}>Logout</button>
        </div>
      </nav>

      <section className="admin-content">
        <div className="dashboard-heading">
          <div>
            <h1>Welcome, {user.full_name}</h1>
            <p>Administrator Dashboard</p>
          </div>

          <button onClick={loadDashboard}>
            ↻ Refresh Dashboard
          </button>
        </div>

        {dataError && (
          <p className="error">{dataError}</p>
        )}

        <div className="admin-grid">
          {modules.map((item) => (
            <button
              type="button"
              className="dashboard-card"
              key={item.page}
              onClick={() => openPage(item.page)}
            >
              <span className="module-icon">
                {item.icon}
              </span>

              <h3>{item.title}</h3>

              <h1>
                {item.key === "gps"
                  ? "Live"
                  : stats[item.key]}
              </h1>

              <p>{item.description}</p>

              <strong>
                Open {item.title} →
              </strong>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
