
import { useEffect, useState } from "react";
import axios from "axios";

const API =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function DriverManagement({ onBack }) {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const initialForm = {
    user_id: "",
    operator_id: "1",
    license_number: "",
  };

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const token = localStorage.getItem("admin_token");

  const config = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  // LOAD ALL DRIVERS
  async function loadDrivers() {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        `${API}/api/drivers/`,
        config
      );

      setDrivers(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load drivers. Please login again."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDrivers();
  }, []);

  // FORM INPUT CHANGE
  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  // RESET FORM
  function resetForm() {
    setForm(initialForm);
    setEditingId(null);
    setError("");
  }

  // ADD OR UPDATE DRIVER
  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.user_id || !form.operator_id || !form.license_number.trim()) {
      setError("Please fill all required fields.");
      return;
    }

    const payload = {
      operator_id: Number(form.operator_id),
      license_number: form.license_number.trim(),
    };

    setSaving(true);

    try {
      if (editingId) {
        await axios.put(
          `${API}/api/drivers/${editingId}`,
          payload,
          config
        );

        setSuccess("Driver updated successfully.");
      } else {
        await axios.post(
          `${API}/api/drivers/`,
          {
            user_id: Number(form.user_id),
            ...payload,
          },
          config
        );

        setSuccess("Driver added successfully.");
      }

      resetForm();
      await loadDrivers();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Operation failed. Please check the entered details."
      );
    } finally {
      setSaving(false);
    }
  }

  // EDIT DRIVER
  function handleEdit(driver) {
    setEditingId(driver.driver_id);

    setForm({
      user_id: String(driver.user_id),
      operator_id: String(driver.operator_id),
      license_number: driver.license_number,
    });

    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ACTIVATE / DEACTIVATE
  async function toggleStatus(driver) {
    const newStatus =
      driver.employment_status === "ACTIVE"
        ? "INACTIVE"
        : "ACTIVE";

    const confirmed = window.confirm(
      `Change driver status to ${newStatus}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await axios.put(
        `${API}/api/drivers/${driver.driver_id}`,
        {
          employment_status: newStatus,
        },
        config
      );

      setSuccess(`Driver status changed to ${newStatus}.`);
      await loadDrivers();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to update driver status."
      );
    }
  }

  // DELETE DRIVER
  async function handleDelete(driver) {
    const confirmed = window.confirm(
      `Are you sure you want to delete driver ${driver.license_number}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await axios.delete(
        `${API}/api/drivers/${driver.driver_id}`,
        config
      );

      setSuccess("Driver deleted successfully.");
      await loadDrivers();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to delete driver."
      );
    }
  }

  return (
    <div className="management-page">

      <button className="back-button" onClick={onBack}>
        ← Back to Dashboard
      </button>

      <div className="management-heading">
        <div>
          <h1>Driver Management</h1>
          <p>Register and manage transport drivers.</p>
        </div>

        <div className="driver-count">
          <span>Total Drivers</span>
          <strong>{drivers.length}</strong>
        </div>
      </div>

      {error && (
        <div className="message error">
          {error}
        </div>
      )}

      {success && (
        <div className="message success">
          {success}
        </div>
      )}

      {/* ADD / EDIT FORM */}
      <section className="bus-form driver-form">
        <h2>
          {editingId ? "Edit Driver" : "Add New Driver"}
        </h2>

        <form onSubmit={handleSubmit}>
          <label>User ID *</label>
          <input
            type="number"
            name="user_id"
            value={form.user_id}
            onChange={handleChange}
            placeholder="Enter existing DRIVER user ID"
            min="1"
            required
            disabled={Boolean(editingId)}
          />
          <small>
            The user must already exist in the users table
            with role DRIVER.
          </small>

          <label>Operator ID *</label>
          <input
            type="number"
            name="operator_id"
            value={form.operator_id}
            onChange={handleChange}
            min="1"
            required
          />

          <label>License Number *</label>
          <input
            type="text"
            name="license_number"
            value={form.license_number}
            onChange={handleChange}
            placeholder="Example: MH2026DRIVER002"
            minLength="5"
            maxLength="50"
            required
          />

          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? "Please wait..."
                : editingId
                  ? "Update Driver"
                  : "Add Driver"}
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

      {/* DRIVER LIST */}
      <section className="bus-list">
        <div className="bus-list-heading">
          <div>
            <h2>Registered Drivers</h2>
            <p>View and manage all registered drivers.</p>
          </div>

          <button
            type="button"
            onClick={loadDrivers}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <p className="empty-message">Loading drivers...</p>
        ) : drivers.length === 0 ? (
          <p className="empty-message">
            No drivers registered yet.
          </p>
        ) : (
          <div className="table-wrapper">
            <table className="management-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>User ID</th>
                  <th>Operator ID</th>
                  <th>License Number</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {drivers.map((driver) => (
                  <tr key={driver.driver_id}>
                    <td>{driver.driver_id}</td>
                    <td>{driver.user_id}</td>
                    <td>{driver.operator_id}</td>
                    <td>{driver.license_number}</td>

                    <td>
                      <span
                        className={
                          driver.employment_status === "ACTIVE"
                            ? "status-active"
                            : "status-inactive"
                        }
                      >
                        {driver.employment_status}
                      </span>
                    </td>

                    <td>
                      <div className="action-buttons">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() => handleEdit(driver)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="status-button"
                          onClick={() => toggleStatus(driver)}
                        >
                          {driver.employment_status === "ACTIVE"
                            ? "Deactivate"
                            : "Activate"}
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => handleDelete(driver)}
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
