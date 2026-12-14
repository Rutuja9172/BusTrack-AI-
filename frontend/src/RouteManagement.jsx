
import { useEffect, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const initialForm = {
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
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const config = {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("admin_token")}`,
    },
  };

  async function loadRoutes() {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(`${API}/api/routes/`, config);
      setRoutes(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load routes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRoutes();
  }, []);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function resetForm() {
    setForm(initialForm);
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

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

    setSaving(true);

    try {
      if (editingId) {
        await axios.put(
          `${API}/api/routes/${editingId}`,
          payload,
          config
        );
        setSuccess("Route updated successfully.");
      } else {
        await axios.post(`${API}/api/routes/`, payload, config);
        setSuccess("Route added successfully.");
      }

      resetForm();
      await loadRoutes();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to save route.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(route) {
    setEditingId(route.route_id);
    setForm({
      operator_id: String(route.operator_id),
      route_name: route.route_name || "",
      route_code: route.route_code || "",
      origin_name: route.origin_name || "",
      destination_name: route.destination_name || "",
      estimated_duration_minutes:
        route.estimated_duration_minutes ?? "",
      distance_km: route.distance_km ?? "",
      is_active: Boolean(route.is_active),
    });

    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(route) {
    if (!window.confirm(`Delete route ${route.route_name}?`)) return;

    setError("");
    setSuccess("");

    try {
      await axios.delete(
        `${API}/api/routes/${route.route_id}`,
        config
      );
      setSuccess("Route deleted successfully.");
      await loadRoutes();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete route.");
    }
  }

  return (
    <div className="management-page">
      <button className="back-button" onClick={onBack}>
        ← Back to Dashboard
      </button>

      <div className="management-heading">
        <div>
          <h1>Route Management</h1>
          <p>Create and manage public transport routes.</p>
        </div>

        <div className="driver-count">
          <span>Total Routes</span>
          <strong>{routes.length}</strong>
        </div>
      </div>

      {error && <div className="message error">{error}</div>}
      {success && <div className="message success">{success}</div>}

      <section className="bus-form">
        <h2>{editingId ? "Edit Route" : "Add New Route"}</h2>

        <form onSubmit={handleSubmit}>
          <label>Operator ID *</label>
          <input
            type="number"
            name="operator_id"
            min="1"
            value={form.operator_id}
            onChange={handleChange}
            required
          />

          <label>Route Name *</label>
          <input
            name="route_name"
            value={form.route_name}
            onChange={handleChange}
            placeholder="Example: Pune Central to Hinjewadi"
            maxLength="150"
            required
          />

          <label>Route Code *</label>
          <input
            name="route_code"
            value={form.route_code}
            onChange={handleChange}
            placeholder="Example: PUN-001"
            maxLength="30"
            required
          />

          <label>Origin *</label>
          <input
            name="origin_name"
            value={form.origin_name}
            onChange={handleChange}
            placeholder="Starting location"
            maxLength="150"
            required
          />

          <label>Destination *</label>
          <input
            name="destination_name"
            value={form.destination_name}
            onChange={handleChange}
            placeholder="Destination location"
            maxLength="150"
            required
          />

          <label>Estimated Duration (minutes)</label>
          <input
            type="number"
            name="estimated_duration_minutes"
            min="0"
            value={form.estimated_duration_minutes}
            onChange={handleChange}
            placeholder="Example: 45"
          />

          <label>Distance (KM)</label>
          <input
            type="number"
            name="distance_km"
            min="0"
            step="0.01"
            value={form.distance_km}
            onChange={handleChange}
            placeholder="Example: 18.5"
          />

          <label className="route-checkbox">
            <input
              type="checkbox"
              name="is_active"
              checked={form.is_active}
              onChange={handleChange}
            />
            Active Route
          </label>

          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Route"
                  : "Add Route"}
            </button>

            {editingId && (
              <button
                type="button"
                className="cancel-button"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="bus-list">
        <div className="bus-list-heading">
          <div>
            <h2>Registered Routes</h2>
            <p>View and manage all transport routes.</p>
          </div>

          <button onClick={loadRoutes} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <p className="empty-message">Loading routes...</p>
        ) : routes.length === 0 ? (
          <p className="empty-message">No routes registered yet.</p>
        ) : (
          <div className="table-wrapper">
            <table className="management-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Route</th>
                  <th>Code</th>
                  <th>Origin</th>
                  <th>Destination</th>
                  <th>Duration</th>
                  <th>Distance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {routes.map((route) => (
                  <tr key={route.route_id}>
                    <td>{route.route_id}</td>
                    <td>{route.route_name}</td>
                    <td>{route.route_code}</td>
                    <td>{route.origin_name}</td>
                    <td>{route.destination_name}</td>
                    <td>
                      {route.estimated_duration_minutes == null
                        ? "-"
                        : `${route.estimated_duration_minutes} min`}
                    </td>
                    <td>
                      {route.distance_km == null
                        ? "-"
                        : `${route.distance_km} km`}
                    </td>
                    <td>
                      <span className={route.is_active ? "status-active" : "status-inactive"}>
                        {route.is_active ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="edit-button"
                          onClick={() => handleEdit(route)}
                        >
                          Edit
                        </button>
                        <button
                          className="delete-button"
                          onClick={() => handleDelete(route)}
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
      </section>
    </div>
  );
}
