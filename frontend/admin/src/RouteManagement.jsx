
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const emptyForm = {
  operator_id: "1",
  route_name: "",
  route_code: "",
  origin_name: "",
  destination_name: "",
  estimated_duration_minutes: "",
  distance_km: "",
  is_active: true,
};

export default function RouteManagement({ onBack }) {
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
      headers: { Authorization: `Bearer ${token}` },
    };
  }

  async function loadRoutes() {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        `${API}/api/routes/`,
        getConfig()
      );
      setRoutes(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Load routes:", err.response?.data || err);
      setError(err.response?.data?.detail || "Unable to load routes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRoutes();
  }, []);

  const filteredRoutes = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return routes;

    return routes.filter((route) =>
      [
        route.route_id,
        route.operator_id,
        route.route_name,
        route.route_code,
        route.origin_name,
        route.destination_name,
      ].join(" ").toLowerCase().includes(term)
    );
  }, [routes, search]);

  const activeCount = routes.filter((r) => r.is_active).length;
  const inactiveCount = routes.length - activeCount;

  function updateField(e) {
    const { name, value, type, checked } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (
      !form.operator_id ||
      !form.route_name.trim() ||
      !form.route_code.trim() ||
      !form.origin_name.trim() ||
      !form.destination_name.trim()
    ) {
      setError("Please fill all required fields.");
      return;
    }

    const payload = {
      operator_id: Number(form.operator_id),
      route_name: form.route_name.trim(),
      route_code: form.route_code.trim(),
      origin_name: form.origin_name.trim(),
      destination_name: form.destination_name.trim(),
      estimated_duration_minutes:
        form.estimated_duration_minutes === ""
          ? null
          : Number(form.estimated_duration_minutes),
      distance_km:
        form.distance_km === "" ? null : Number(form.distance_km),
      is_active: form.is_active,
    };

    if (
      (payload.estimated_duration_minutes !== null &&
        payload.estimated_duration_minutes < 0) ||
      (payload.distance_km !== null && payload.distance_km < 0)
    ) {
      setError("Duration and distance cannot be negative.");
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await axios.put(
          `${API}/api/routes/${editingId}`,
          payload,
          getConfig()
        );
        setMessage("Route updated successfully.");
      } else {
        await axios.post(
          `${API}/api/routes/`,
          payload,
          getConfig()
        );
        setMessage("Route added successfully.");
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadRoutes();
    } catch (err) {
      console.error("Save route:", err.response?.data || err);
      setError(err.response?.data?.detail || "Unable to save route.");
    } finally {
      setSaving(false);
    }
  }

  function editRoute(route) {
    setEditingId(route.route_id);
    setForm({
      operator_id: String(route.operator_id),
      route_name: route.route_name,
      route_code: route.route_code,
      origin_name: route.origin_name,
      destination_name: route.destination_name,
      estimated_duration_minutes:
        route.estimated_duration_minutes ?? "",
      distance_km: route.distance_km ?? "",
      is_active: route.is_active,
    });

    setError("");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleStatus(route) {
    setActionId(route.route_id);
    setError("");
    setMessage("");

    const newStatus = !route.is_active;

    try {
      await axios.put(
        `${API}/api/routes/${route.route_id}`,
        { is_active: newStatus },
        getConfig()
      );

      setMessage(`Route ${newStatus ? "activated" : "deactivated"} successfully.`);
      await loadRoutes();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to update route status.");
    } finally {
      setActionId(null);
    }
  }

  async function deleteRoute(route) {
    const confirmed = window.confirm(
      `Delete route ${route.route_code} - ${route.route_name}?`
    );
    if (!confirmed) return;

    setActionId(route.route_id);
    setError("");
    setMessage("");

    try {
      await axios.delete(
        `${API}/api/routes/${route.route_id}`,
        getConfig()
      );

      setMessage("Route deleted successfully.");

      if (editingId === route.route_id) cancelEdit();
      await loadRoutes();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete route. It may have related route stops or trips."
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
    <section className="admin-content driver-management">
      <button className="back-button" onClick={onBack}>
        ← Back to Dashboard
      </button>

      <div className="driver-page-heading">
        <div>
          <span className="driver-eyebrow">ADMINISTRATION</span>
          <h1>Route Management</h1>
          <p>Add, update and manage public transport routes.</p>
        </div>
        <button type="button" onClick={loadRoutes}>
          ↻ Refresh
        </button>
      </div>

      <div className="driver-stats">
        <div className="driver-stat-card">
          <p>Total Routes</p>
          <h2>{routes.length}</h2>
        </div>
        <div className="driver-stat-card">
          <p>Active Routes</p>
          <h2>{activeCount}</h2>
        </div>
        <div className="driver-stat-card">
          <p>Inactive Routes</p>
          <h2>{inactiveCount}</h2>
        </div>
      </div>

      <div className="driver-form-card">
        <div className="driver-list-heading">
          <div>
            <h2>{editingId ? "Edit Route" : "Add New Route"}</h2>
            <p>Enter the route details below.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="driver-form-grid">
            <label>
              Operator ID *
              <input
                type="number"
                name="operator_id"
                min="1"
                value={form.operator_id}
                onChange={updateField}
                required
              />
            </label>

            <label>
              Route Name *
              <input
                name="route_name"
                value={form.route_name}
                onChange={updateField}
                placeholder="e.g. Pune Station to Hinjewadi"
                maxLength="150"
                required
              />
            </label>

            <label>
              Route Code *
              <input
                name="route_code"
                value={form.route_code}
                onChange={updateField}
                placeholder="e.g. PUN-001"
                maxLength="30"
                required
              />
            </label>

            <label>
              Origin *
              <input
                name="origin_name"
                value={form.origin_name}
                onChange={updateField}
                placeholder="Starting point"
                maxLength="150"
                required
              />
            </label>

            <label>
              Destination *
              <input
                name="destination_name"
                value={form.destination_name}
                onChange={updateField}
                placeholder="Destination point"
                maxLength="150"
                required
              />
            </label>

            <label>
              Estimated Duration (minutes)
              <input
                type="number"
                name="estimated_duration_minutes"
                min="0"
                value={form.estimated_duration_minutes}
                onChange={updateField}
                placeholder="e.g. 45"
              />
            </label>

            <label>
              Distance (km)
              <input
                type="number"
                name="distance_km"
                min="0"
                step="0.01"
                value={form.distance_km}
                onChange={updateField}
                placeholder="e.g. 18.5"
              />
            </label>

            <label className="driver-checkbox">
              <input
                type="checkbox"
                name="is_active"
                checked={form.is_active}
                onChange={updateField}
              />
              Route is active
            </label>
          </div>

          {error && <p className="error">{error}</p>}
          {message && <p className="success-message">{message}</p>}

          <div className="driver-form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? "Please wait..."
                : editingId
                  ? "Update Route"
                  : "+ Add Route"}
            </button>

            {editingId && (
              <button type="button" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="driver-list-card">
        <div className="driver-list-heading">
          <div>
            <h2>Registered Routes</h2>
            <p>Route records retrieved from the database.</p>
          </div>
          <span className="driver-total">
            {filteredRoutes.length} Records
          </span>
        </div>

        <div className="driver-search">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by route name, code, origin or destination..."
          />
          {search && (
            <button type="button" onClick={() => setSearch("")}>
              Clear
            </button>
          )}
        </div>

        {loading ? (
          <div className="driver-empty">
            <p>Loading route records...</p>
          </div>
        ) : filteredRoutes.length === 0 ? (
          <div className="driver-empty">
            <h3>{search ? "No matching routes" : "No routes registered"}</h3>
            <p>
              {search
                ? "Try another search term."
                : "Add your first route using the form above."}
            </p>
          </div>
        ) : (
          <div className="driver-table-wrapper">
            <table className="driver-table">
              <thead>
                <tr>
                  <th>Route ID</th>
                  <th>Code</th>
                  <th>Route Name</th>
                  <th>Origin</th>
                  <th>Destination</th>
                  <th>Duration</th>
                  <th>Distance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredRoutes.map((route) => (
                  <tr key={route.route_id}>
                    <td>#{route.route_id}</td>
                    <td>{route.route_code}</td>
                    <td>{route.route_name}</td>
                    <td>{route.origin_name}</td>
                    <td>{route.destination_name}</td>
                    <td>
                      {route.estimated_duration_minutes == null
                        ? "—"
                        : `${route.estimated_duration_minutes} min`}
                    </td>
                    <td>
                      {route.distance_km == null
                        ? "—"
                        : `${route.distance_km} km`}
                    </td>
                    <td>
                      <span
                        className={`driver-status ${
                          route.is_active ? "is-active" : "is-inactive"
                        }`}
                      >
                        {route.is_active ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td>
                      <div className="driver-actions">
                        <button
                          type="button"
                          className="driver-edit"
                          disabled={actionId === route.route_id}
                          onClick={() => editRoute(route)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="driver-toggle"
                          disabled={actionId === route.route_id}
                          onClick={() => toggleStatus(route)}
                        >
                          {route.is_active ? "Deactivate" : "Activate"}
                        </button>

                        <button
                          type="button"
                          className="driver-delete"
                          disabled={actionId === route.route_id}
                          onClick={() => deleteRoute(route)}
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
