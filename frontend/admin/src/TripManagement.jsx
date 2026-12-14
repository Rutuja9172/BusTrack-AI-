
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const STATUSES = [
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const emptyForm = {
  bus_id: "",
  driver_id: "",
  route_id: "",
  scheduled_start: "",
};

function formatDate(value) {
  if (!value) return "Not scheduled";
  return new Date(value).toLocaleString();
}

function toLocalInput(value) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 16);
}

export default function TripManagement({ onBack }) {
  const [trips, setTrips] = useState([]);
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [routes, setRoutes] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function getConfig() {
    const token = localStorage.getItem("admin_token");

    return {
      headers: token
        ? { Authorization: `Bearer ${token}` }
        : {},
    };
  }

  async function loadTrips() {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        `${API}/api/trips/`,
        getConfig()
      );

      setTrips(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Load trips:", err.response?.data || err);
      setError(err.response?.data?.detail || "Unable to load trips.");
    } finally {
      setLoading(false);
    }
  }

  async function loadDropdownData() {
    try {
      const config = getConfig();

      const [busResponse, driverResponse, routeResponse] =
        await Promise.all([
          axios.get(`${API}/api/buses/`, config),
          axios.get(`${API}/api/drivers/`, config),
          axios.get(`${API}/api/routes/`, config),
        ]);

      setBuses(Array.isArray(busResponse.data) ? busResponse.data : []);
      setDrivers(Array.isArray(driverResponse.data) ? driverResponse.data : []);
      setRoutes(Array.isArray(routeResponse.data) ? routeResponse.data : []);
    } catch (err) {
      console.error("Dropdown data:", err.response?.data || err);
      setError(
        err.response?.data?.detail ||
        "Unable to load buses, drivers or routes."
      );
    }
  }

  useEffect(() => {
    loadTrips();
    loadDropdownData();
  }, []);

  const filteredTrips = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return trips;

    return trips.filter((trip) =>
      [
        trip.trip_id,
        trip.bus_id,
        trip.driver_id,
        trip.route_id,
        trip.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [trips, search]);

  const scheduledCount = trips.filter(
    (trip) => trip.status === "SCHEDULED"
  ).length;

  const ongoingCount = trips.filter(
    (trip) => trip.status === "IN_PROGRESS"
  ).length;

  const completedCount = trips.filter(
    (trip) => trip.status === "COMPLETED"
  ).length;

  function updateField(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!form.bus_id || !form.driver_id || !form.route_id) {
      setError("Please select a bus, driver and route.");
      return;
    }

    setSaving(true);

    const payload = {
      bus_id: Number(form.bus_id),
      driver_id: Number(form.driver_id),
      route_id: Number(form.route_id),
      scheduled_start: form.scheduled_start
        ? new Date(form.scheduled_start).toISOString()
        : null,
    };

    try {
      if (editingId) {
        await axios.put(
          `${API}/api/trips/${editingId}`,
          payload,
          getConfig()
        );

        setMessage("Trip updated successfully.");
      } else {
        await axios.post(
          `${API}/api/trips/`,
          payload,
          getConfig()
        );

        setMessage("Trip scheduled successfully.");
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadTrips();
    } catch (err) {
      console.error("Save trip:", err.response?.data || err);
      setError(
        err.response?.data?.detail || "Unable to save trip."
      );
    } finally {
      setSaving(false);
    }
  }

  function editTrip(trip) {
    setEditingId(trip.trip_id);

    setForm({
      bus_id: String(trip.bus_id),
      driver_id: String(trip.driver_id),
      route_id: String(trip.route_id),
      scheduled_start: toLocalInput(trip.scheduled_start),
    });

    setError("");
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function changeStatus(trip, status) {
    setActionId(trip.trip_id);
    setError("");
    setMessage("");

    try {
      await axios.put(
        `${API}/api/trips/${trip.trip_id}`,
        { status },
        getConfig()
      );

      setMessage(`Trip #${trip.trip_id} status changed to ${status}.`);
      await loadTrips();
    } catch (err) {
      console.error("Update trip status:", err.response?.data || err);
      setError(
        err.response?.data?.detail || "Unable to update trip status."
      );
    } finally {
      setActionId(null);
    }
  }

  async function deleteTrip(trip) {
    const confirmed = window.confirm(
      `Delete trip #${trip.trip_id}?`
    );

    if (!confirmed) return;

    setActionId(trip.trip_id);
    setError("");
    setMessage("");

    try {
      await axios.delete(
        `${API}/api/trips/${trip.trip_id}`,
        getConfig()
      );

      setMessage("Trip deleted successfully.");

      if (editingId === trip.trip_id) {
        cancelEdit();
      }

      await loadTrips();
    } catch (err) {
      console.error("Delete trip:", err.response?.data || err);
      setError(
        err.response?.data?.detail ||
        "Unable to delete trip. Check whether GPS records are linked."
      );
    } finally {
      setActionId(null);
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
  }

  return (
    <section className="admin-content trip-management">
      <button className="back-button" onClick={onBack}>
        ← Back to Dashboard
      </button>

      <div className="module-heading">
        <span>ADMINISTRATION</span>
        <h1>Trip Management</h1>
        <p>Schedule, update and manage public transport trips.</p>
        <button onClick={() => {
          loadTrips();
          loadDropdownData();
        }}>
          ↻ Refresh
        </button>
      </div>

      <div className="trip-stats">
        <div className="trip-stat-card">
          <p>Total Trips</p>
          <h2>{trips.length}</h2>
        </div>
        <div className="trip-stat-card">
          <p>Scheduled</p>
          <h2>{scheduledCount}</h2>
        </div>
        <div className="trip-stat-card">
          <p>In Progress</p>
          <h2>{ongoingCount}</h2>
        </div>
        <div className="trip-stat-card">
          <p>Completed</p>
          <h2>{completedCount}</h2>
        </div>
      </div>

      <div className="trip-form-card">
        <h2>{editingId ? "Edit Trip" : "Schedule New Trip"}</h2>
        <p>Select the bus, driver and route for this trip.</p>

        <form onSubmit={handleSubmit}>
          <div className="trip-form-grid">
            <label>
              Bus *
              <select
                name="bus_id"
                value={form.bus_id}
                onChange={updateField}
                required
              >
                <option value="">Select Bus</option>
                {buses.map((bus) => (
                  <option key={bus.bus_id} value={bus.bus_id}>
                    {bus.bus_number} - {bus.registration_number}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Driver *
              <select
                name="driver_id"
                value={form.driver_id}
                onChange={updateField}
                required
              >
                <option value="">Select Driver</option>
                {drivers.map((driver) => (
                  <option key={driver.driver_id} value={driver.driver_id}>
                    Driver #{driver.driver_id} - {driver.license_number}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Route *
              <select
                name="route_id"
                value={form.route_id}
                onChange={updateField}
                required
              >
                <option value="">Select Route</option>
                {routes.map((route) => (
                  <option key={route.route_id} value={route.route_id}>
                    {route.route_name} ({route.route_code})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Scheduled Start
              <input
                type="datetime-local"
                name="scheduled_start"
                value={form.scheduled_start}
                onChange={updateField}
              />
            </label>
          </div>

          {error && <p className="error">{error}</p>}
          {message && <p className="success-message">{message}</p>}

          <div className="trip-form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Trip"
                  : "+ Schedule Trip"}
            </button>

            {editingId && (
              <button type="button" onClick={cancelEdit}>
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        {(!buses.length || !drivers.length || !routes.length) && (
          <p className="trip-help">
            To schedule a trip, make sure at least one bus, one driver
            and one route are registered.
          </p>
        )}
      </div>

      <div className="trip-list-card">
        <div className="trip-list-heading">
          <div>
            <h2>Registered Trips</h2>
            <p>Trip records retrieved from the database.</p>
          </div>
          <span>{filteredTrips.length} Records</span>
        </div>

        <input
          className="trip-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by trip ID, bus ID, driver ID or route ID..."
        />

        {loading ? (
          <p className="trip-empty">Loading trips...</p>
        ) : filteredTrips.length === 0 ? (
          <div className="trip-empty">
            <h3>{search ? "No matching trips" : "No trips scheduled"}</h3>
            <p>
              {search
                ? "Try another search term."
                : "Schedule your first trip using the form above."}
            </p>
          </div>
        ) : (
          <div className="trip-table-wrapper">
            <table className="trip-table">
              <thead>
                <tr>
                  <th>Trip ID</th>
                  <th>Bus ID</th>
                  <th>Driver ID</th>
                  <th>Route ID</th>
                  <th>Scheduled Start</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredTrips.map((trip) => (
                  <tr key={trip.trip_id}>
                    <td>#{trip.trip_id}</td>
                    <td>{trip.bus_id}</td>
                    <td>{trip.driver_id}</td>
                    <td>{trip.route_id}</td>
                    <td>{formatDate(trip.scheduled_start)}</td>
                    <td>
                      <select
                        className={`trip-status status-${trip.status.toLowerCase()}`}
                        value={trip.status}
                        disabled={actionId === trip.trip_id}
                        onChange={(e) =>
                          changeStatus(trip, e.target.value)
                        }
                      >
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <div className="trip-actions">
                        <button
                          type="button"
                          disabled={actionId === trip.trip_id}
                          onClick={() => editTrip(trip)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="trip-delete"
                          disabled={actionId === trip.trip_id}
                          onClick={() => deleteTrip(trip)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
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
