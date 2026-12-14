
import { useEffect, useState } from "react";
import axios from "axios";

const API =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function BusManagement({ onBack }) {
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    operator_id: "1",
    registration_number: "",
    bus_number: "",
    bus_type: "AC",
    capacity: "40",
    status: "ACTIVE",
  });

  // Get JWT token
  function getAuthHeaders() {
    const token = localStorage.getItem("admin_token");

    if (!token) {
      throw new Error("No login token found. Please log in again.");
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  }

  // Handle authentication errors
  function handleApiError(err, defaultMessage) {
    console.error("API Error:", err.response?.data || err);

    if (err.response?.status === 401) {
      localStorage.removeItem("admin_token");
      localStorage.removeItem("admin_user");

      setError("Session expired or invalid token. Please log in again.");
      return;
    }

    if (err.response?.status === 403) {
      setError("You do not have permission to perform this action.");
      return;
    }

    setError(
      err.response?.data?.detail ||
      err.message ||
      defaultMessage
    );
  }

  // Load registered buses
  async function loadBuses() {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(`${API}/api/buses/`, {
        headers: getAuthHeaders(),
      });

      setBuses(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      handleApiError(err, "Unable to load registered buses.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBuses();
  }, []);

  // Update form fields
  function updateField(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Add new bus
  async function addBus(e) {
    e.preventDefault();

    setError("");
    setMessage("");

    if (
      !form.operator_id ||
      !form.registration_number.trim() ||
      !form.bus_number.trim()
    ) {
      setError("Please fill all required fields.");
      return;
    }

    if (form.capacity && Number(form.capacity) < 1) {
      setError("Capacity must be at least 1.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        operator_id: Number(form.operator_id),
        registration_number: form.registration_number.trim(),
        bus_number: form.bus_number.trim(),
        bus_type: form.bus_type || null,
        capacity: form.capacity
          ? Number(form.capacity)
          : null,
        status: form.status,
      };

      await axios.post(`${API}/api/buses/`, payload, {
        headers: getAuthHeaders(),
      });

      setMessage("Bus added successfully!");

      setForm({
        operator_id: "1",
        registration_number: "",
        bus_number: "",
        bus_type: "AC",
        capacity: "40",
        status: "ACTIVE",
      });

      await loadBuses();
    } catch (err) {
      handleApiError(err, "Unable to add bus.");
    } finally {
      setSaving(false);
    }
  }

  // Delete bus
  async function deleteBus(busId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this bus?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await axios.delete(`${API}/api/buses/${busId}`, {
        headers: getAuthHeaders(),
      });

      setMessage("Bus deleted successfully!");

      await loadBuses();
    } catch (err) {
      handleApiError(err, "Unable to delete bus.");
    }
  }

  return (
    <section className="admin-content bus-management">

      <button
        className="back-button"
        onClick={onBack}
      >
        ← Back to Dashboard
      </button>

      <h1>Bus Management</h1>
      <p>Register and manage transport buses.</p>

      {error && (
        <p className="error">{error}</p>
      )}

      {message && (
        <p className="success">{message}</p>
      )}

      {/* ADD BUS FORM */}

      <form className="bus-form" onSubmit={addBus}>
        <h2>Add New Bus</h2>

        <label>Operator ID</label>
        <input
          type="number"
          name="operator_id"
          min="1"
          value={form.operator_id}
          onChange={updateField}
          required
        />

        <label>Registration Number</label>
        <input
          type="text"
          name="registration_number"
          placeholder="MH12AB1234"
          value={form.registration_number}
          onChange={updateField}
          maxLength="30"
          required
        />

        <label>Bus Number</label>
        <input
          type="text"
          name="bus_number"
          placeholder="BUS-002"
          value={form.bus_number}
          onChange={updateField}
          maxLength="30"
          required
        />

        <label>Bus Type</label>
        <select
          name="bus_type"
          value={form.bus_type}
          onChange={updateField}
        >
          <option value="AC">AC</option>
          <option value="NON_AC">Non AC</option>
          <option value="ELECTRIC">Electric</option>
          <option value="MINI">Mini Bus</option>
        </select>

        <label>Capacity</label>
        <input
          type="number"
          name="capacity"
          min="1"
          placeholder="40"
          value={form.capacity}
          onChange={updateField}
        />

        <label>Status</label>
        <select
          name="status"
          value={form.status}
          onChange={updateField}
        >
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="MAINTENANCE">Maintenance</option>
        </select>

        <button type="submit" disabled={saving}>
          {saving ? "Adding..." : "Add Bus"}
        </button>
      </form>

      {/* REGISTERED BUSES */}

      <div className="registered-buses">
        <div className="list-header">
          <h2>Registered Buses</h2>

          <button
            type="button"
            onClick={loadBuses}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <p>Loading buses...</p>
        ) : buses.length === 0 ? (
          <p>No buses registered yet.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Registration</th>
                  <th>Bus Number</th>
                  <th>Type</th>
                  <th>Capacity</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {buses.map((bus) => (
                  <tr key={bus.bus_id}>
                    <td>{bus.bus_id}</td>
                    <td>{bus.registration_number}</td>
                    <td>{bus.bus_number}</td>
                    <td>{bus.bus_type || "N/A"}</td>
                    <td>{bus.capacity ?? "N/A"}</td>
                    <td>{bus.status}</td>
                    <td>
                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => deleteBus(bus.bus_id)}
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
      </div>

    </section>
  );
}
