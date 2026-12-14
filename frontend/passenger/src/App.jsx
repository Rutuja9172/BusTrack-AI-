
import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

const getRole = (user) =>
  String(user?.role || "").trim().toUpperCase();

export default function App() {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState("register");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check existing passenger session
  useEffect(() => {
    async function checkSession() {
      const token = localStorage.getItem("passenger_token");

      if (!token) {
        setCheckingSession(false);
        return;
      }

      try {
        const response = await axios.get(`${API}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const loggedUser = response.data;

        if (getRole(loggedUser) !== "PASSENGER") {
          throw new Error("This account is not a passenger account.");
        }

        setUser(loggedUser);
      } catch (err) {
        localStorage.removeItem("passenger_token");
        localStorage.removeItem("passenger_user");
      } finally {
        setCheckingSession(false);
      }
    }

    checkSession();
  }, []);

  // Passenger registration
  async function handleRegister(e) {
    e.preventDefault();

    setError("");
    setMessage("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      await axios.post(`${API}/api/auth/register`, {
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || null,
        password,
        role: "PASSENGER",
      });

      setMessage("Registration successful! Please log in.");

      setMode("login");
      setPassword("");
      setConfirmPassword("");
      setFullName("");
      setPhone("");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // Passenger login
  async function handleLogin(e) {
    e.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await axios.post(`${API}/api/auth/login`, {
        email: email.trim().toLowerCase(),
        password,
      });

      const data = response.data;
      const loggedUser = data?.user;
      const token = data?.access_token;

      // Validate API response
      if (!loggedUser || !token) {
        setError(
          "Invalid login response from server. Please check the backend API."
        );
        return;
      }

      // Normalize role
      const role = getRole(loggedUser);

      // Passenger-only login
      if (role !== "PASSENGER") {
        localStorage.removeItem("passenger_token");
        localStorage.removeItem("passenger_user");

        setError(
          `Access denied. Server returned role: ${role || "UNKNOWN"}. Please use a passenger account.`
        );
        return;
      }

      // Save passenger session
      localStorage.setItem("passenger_token", token);
      localStorage.setItem(
        "passenger_user",
        JSON.stringify(loggedUser)
      );

      setUser(loggedUser);
      setPassword("");
      setError("");
      setMessage("Login successful!");

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Login failed. Check your email and password."
      );
    } finally {
      setLoading(false);
    }
  }

  // Logout
  function logout() {
    localStorage.removeItem("passenger_token");
    localStorage.removeItem("passenger_user");

    setUser(null);
    setMode("login");
    setEmail("");
    setPassword("");
    setError("");
    setMessage("");
  }

  if (checkingSession) {
    return (
      <div className="auth-page">
        Checking passenger session...
      </div>
    );
  }

  // Registration and login screens
  if (!user) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>🚌 BusTrack AI</h1>

          <p className="subtitle">
            Your Smart Public Transport Companion
          </p>

          <div className="tabs">
            <button
              type="button"
              className={mode === "register" ? "active" : ""}
              onClick={() => {
                setMode("register");
                setError("");
                setMessage("");
              }}
            >
              Register
            </button>

            <button
              type="button"
              className={mode === "login" ? "active" : ""}
              onClick={() => {
                setMode("login");
                setError("");
                setMessage("");
              }}
            >
              Login
            </button>
          </div>

          <h2>
            {mode === "register"
              ? "Create Passenger Account"
              : "Passenger Login"}
          </h2>

          <p className="subtitle">
            {mode === "register"
              ? "Register to access BusTrack AI services."
              : "Welcome back! Login to continue."}
          </p>

          <form
            onSubmit={
              mode === "register"
                ? handleRegister
                : handleLogin
            }
          >
            {mode === "register" && (
              <>
                <label>Full Name *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  minLength={2}
                  maxLength={100}
                  required
                />

                <label>Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter your phone number"
                  maxLength={20}
                />
              </>
            )}

            <label>Email Address *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              maxLength={150}
              autoComplete="email"
              required
            />

            <label>Password *</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              minLength={8}
              maxLength={72}
              autoComplete={
                mode === "register"
                  ? "new-password"
                  : "current-password"
              }
              required
            />

            {mode === "register" && (
              <>
                <label>Confirm Password *</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) =>
                    setConfirmPassword(e.target.value)
                  }
                  placeholder="Re-enter your password"
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  required
                />
              </>
            )}

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            {message && (
              <p className="success-message" role="status">
                {message}
              </p>
            )}

            <button
              className="submit"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : mode === "register"
                  ? "Create Account"
                  : "Login"}
            </button>
          </form>

          <p className="footer">
            By continuing, you agree to use BusTrack AI responsibly.
          </p>
        </section>
      </main>
    );
  }

  // Passenger dashboard
  return (
    <main className="dashboard">
      <nav className="navbar">
        <div>
          <h2>🚌 BusTrack AI</h2>
          <span>Passenger Portal</span>
        </div>

        <div className="nav-user">
          <span>{user.full_name}</span>
          <button onClick={logout}>Logout</button>
        </div>
      </nav>

      <section className="content">
        <div className="welcome">
          <h1>Welcome, {user.full_name}!</h1>
          <p>Your public transport journey starts here.</p>
        </div>

        <div className="panel">
          <h2>Passenger Profile</h2>

          <p><strong>Name:</strong> {user.full_name}</p>
          <p><strong>Email:</strong> {user.email}</p>
          <p><strong>Phone:</strong> {user.phone || "Not provided"}</p>
          <p><strong>Account Type:</strong> {user.role}</p>
          <p>
            <strong>Status:</strong>{" "}
            {user.is_active ? "Active" : "Inactive"}
          </p>
        </div>

        <div className="panel">
          <h2>Welcome to BusTrack AI</h2>
          <p>
            Your passenger account is ready. Bus search, live tracking,
            nearby stops and arrival prediction will be connected here.
          </p>
        </div>
      </section>
    </main>
  );
}
