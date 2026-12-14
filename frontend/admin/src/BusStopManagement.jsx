
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const emptyForm = {
  stop_name: "",
  latitude: "",
  longitude: "",
  address: "",
  is_active: true,
};

export default function BusStopManagement({ onBack }) {
  const [stops, setStops] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function getConfig() {
    return {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("admin_token")}`,
      },
    };
  }

  async function loadStops() {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(`${API}/api/bus-stops/`, getConfig());
      setStops(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load bus stops.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStops();
  }, []);

  const filteredStops = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return stops;

    return stops.filter((stop) =>
      [
        stop.stop_id,
        stop.stop_name,
        stop.address,
        stop.latitude,
        stop.longitude,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [stops, search]);

  const activeCount = stops.filter((stop) => stop.is_active).length;
  const inactiveCount = stops.length - activeCount;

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

    const payload = {
      stop_name: form.stop_name.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      address: form.address.trim() || null,
      is_active: form.is_active,
    };

    if (
      !payload.stop_name ||
      !Number.isFinite(payload.latitude) ||
      !Number.isFinite(payload.longitude) ||
      payload.latitude < -90 ||
      payload.latitude > 90 ||
      payload.longitude < -180 ||
      payload.longitude > 180
    ) {
      setError("Enter a valid stop name, latitude and longitude.");
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await axios.put(
          `${API}/api/bus-stops/${editingId}`,
          payload,
          getConfig()
        );
        setMessage("Bus stop updated successfully.");
      } else {
        await axios.post(`${API}/api/bus-stops/`, payload, getConfig());
        setMessage("Bus stop added successfully.");
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadStops();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to save bus stop.");
    } finally {
      setSaving(false);
    }
  }

  function editStop(stop) {
    setEditingId(stop.stop_id);
    setForm({
      stop_name: stop.stop_name || "",
      latitude: String(stop.latitude),
      longitude: String(stop.longitude),
      address: stop.address || "",
      is_active: Boolean(stop.is_active),
    });
    setError("");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleStatus(stop) {
    setActionId(stop.stop_id);
    setError("");
    setMessage("");

    try {
      await axios.put(
        `${API}/api/bus-stops/${stop.stop_id}`,
        { is_active: !stop.is_active },
        getConfig()
      );
      setMessage(`Bus stop ${stop.is_active ? "deactivated" : "activated"} successfully.`);
      await loadStops();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to update bus stop status.");
    } finally {
      setActionId(null);
    }
  }

  async function deleteStop(stop) {
    if (!window.confirm(`Delete bus stop "${stop.stop_name}"?`)) return;

    setActionId(stop.stop_id);
    setError("");
    setMessage("");

    try {
      await axios.delete(`${API}/api/bus-stops/${stop.stop_id}`, getConfig());
      setMessage("Bus stop deleted successfully.");

      if (editingId === stop.stop_id) cancelEdit();
      await loadStops();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to delete bus stop. It may be assigned to a route."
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
    <section className="admin-content">
      <button className="back-button" onClick={onBack}>
        ← Back to Dashboard
      </button>

      <p>ADMINISTRATION</p>
      <h1>Bus Stop Management</h1>
      <p>Add, update and manage public transport bus stops.</p>

      <button onClick={loadStops} disabled={loading}>
        ↻ Refresh
      </button>

      <div className="admin-grid">
        <div className="dashboard-card">
          <p>Total Bus Stops</p>
          <h2>{stops.length}</h2>
        </div>
        <div className="dashboard-card">
          <p>Active Bus Stops</p>
          <h2>{activeCount}</h2>
        </div>
        <div className="dashboard-card">
          <p>Inactive Bus Stops</p>
          <h2>{inactiveCount}</h2>
        </div>
      </div>

      <section className="admin-content">
        <h2>{editingId ? "Edit Bus Stop" : "Add New Bus Stop"}</h2>
        <form onSubmit={handleSubmit}>
          <p>
            <label>Stop Name *</label><br />
            <input
              name="stop_name"
              value={form.stop_name}
              onChange={updateField}
              placeholder="e.g. Pune Railway Station"
              required
              maxLength={150}
            />
          </p>

          <p>
            <label>Latitude *</label><br />
            <input
              type="number"
              name="latitude"
              value={form.latitude}
              onChange={updateField}
              placeholder="e.g. 18.5204"
              min="-90"
              max="90"
              step="any"
              required
            />
          </p>

          <p>
            <label>Longitude *</label><br />
            <input
              type="number"
              name="longitude"
              value={form.longitude}
              onChange={updateField}
              placeholder="e.g. 73.8567"
              min="-180"
              max="180"
              step="any"
              required
            />
          </p>

          <p>
            <label>Address</label><br />
            <input
              name="address"
              value={form.address}
              onChange={updateField}
              placeholder="Enter stop address"
              maxLength={255}
            />
          </p>

          <p>
            <label>
              <input
                type="checkbox"
                name="is_active"
                checked={form.is_active}
                onChange={updateField}
              />
              {" "}Bus stop is active
            </label>
          </p>

          {error && <p className="error">{error}</p>}
          {message && <p>{message}</p>}

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : editingId ? "Update Bus Stop" : "+ Add Bus Stop"}
          </button>

          {editingId && (
            <button type="button" onClick={cancelEdit}>
              Cancel Edit
            </button>
          )}
        </form>
      </section>

      <section className="admin-content">
        <h2>Registered Bus Stops</h2>
        <p>Bus stop records retrieved from the database.</p>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by stop name, address or coordinates..."
        />

        {loading ? (
          <p>Loading bus stops...</p>
        ) : filteredStops.length === 0 ? (
          <p>{search ? "No matching bus stops." : "No bus stops registered."}</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Stop Name</th>
                  <th>Latitude</th>
                  <th>Longitude</th>
                  <th>Address</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStops.map((stop) => (
                  <tr key={stop.stop_id}>
                    <td>#{stop.stop_id}</td>
                    <td>{stop.stop_name}</td>
                    <td>{stop.latitude}</td>
                    <td>{stop.longitude}</td>
                    <td>{stop.address || "—"}</td>
                    <td>{stop.is_active ? "ACTIVE" : "INACTIVE"}</td>
                    <td>
                      <button
                        type="button"
                        disabled={actionId === stop.stop_id}
                        onClick={() => editStop(stop)}
                      >
                        Edit
                      </button>{" "}
                      <button
                        type="button"
                        disabled={actionId === stop.stop_id}
                        onClick={() => toggleStatus(stop)}
                      >
                        {stop.is_active ? "Deactivate" : "Activate"}
                      </button>{" "}
                      <button
                        type="button"
                        disabled={actionId === stop.stop_id}
                        onClick={() => deleteStop(stop)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
