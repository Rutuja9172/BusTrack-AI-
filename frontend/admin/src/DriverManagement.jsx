
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const emptyForm = {
  user_id: "",
  operator_id: "1",
  license_number: "",
};

export default function DriverManagement({ onBack }) {
  const [drivers, setDrivers] = useState([]);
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
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  }

  async function loadDrivers() {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        `${API}/api/drivers/`,
        getConfig()
      );

      setDrivers(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Load drivers:", err.response?.data || err);
      setError(
        err.response?.data?.detail || "Unable to load drivers."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDrivers();
  }, []);

  const filteredDrivers = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return drivers;

    return drivers.filter((driver) =>
      [
        driver.driver_id,
        driver.user_id,
        driver.operator_id,
        driver.license_number,
        driver.employment_status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [drivers, search]);

  const activeCount = drivers.filter(
    (driver) => driver.employment_status === "ACTIVE"
  ).length;

  const inactiveCount = drivers.length - activeCount;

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

    if (!form.operator_id || !form.license_number.trim()) {
      setError("Please fill all required fields.");
      return;
    }

    if (!editingId && !form.user_id) {
      setError("Please enter an existing DRIVER User ID.");
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await axios.put(
          `${API}/api/drivers/${editingId}`,
          {
            operator_id: Number(form.operator_id),
            license_number: form.license_number.trim(),
          },
          getConfig()
        );

        setMessage("Driver updated successfully.");
      } else {
        await axios.post(
          `${API}/api/drivers/`,
          {
            user_id: Number(form.user_id),
            operator_id: Number(form.operator_id),
            license_number: form.license_number.trim(),
          },
          getConfig()
        );

        setMessage("Driver added successfully.");
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadDrivers();
    } catch (err) {
      console.error("Save driver:", err.response?.data || err);
      setError(
        err.response?.data?.detail || "Unable to save driver."
      );
    } finally {
      setSaving(false);
    }
  }

  function editDriver(driver) {
    setEditingId(driver.driver_id);

    setForm({
      user_id: String(driver.user_id),
      operator_id: String(driver.operator_id),
      license_number: driver.license_number,
    });

    setError("");
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleStatus(driver) {
    const newStatus =
      driver.employment_status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    setActionId(driver.driver_id);
    setError("");
    setMessage("");

    try {
      await axios.put(
        `${API}/api/drivers/${driver.driver_id}`,
        { employment_status: newStatus },
        getConfig()
      );

      setMessage(`Driver status changed to ${newStatus}.`);
      await loadDrivers();
    } catch (err) {
      console.error("Update status:", err.response?.data || err);
      setError(
        err.response?.data?.detail || "Unable to update driver status."
      );
    } finally {
      setActionId(null);
    }
  }

  async function deleteDriver(driver) {
    const confirmed = window.confirm(
      `Delete driver record #${driver.driver_id} (${driver.license_number})?`
    );

    if (!confirmed) return;

    setActionId(driver.driver_id);
    setError("");
    setMessage("");

    try {
      await axios.delete(
        `${API}/api/drivers/${driver.driver_id}`,
        getConfig()
      );

      setMessage("Driver deleted successfully.");

      if (editingId === driver.driver_id) {
        cancelEdit();
      }

      await loadDrivers();
    } catch (err) {
      console.error("Delete driver:", err.response?.data || err);
      setError(
        err.response?.data?.detail ||
          "Unable to delete driver. Check whether this driver is assigned to a trip."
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

      <div className="management-heading">
        <div>
          <span className="page-eyebrow">ADMINISTRATION</span>
          <h1>Driver Management</h1>
          <p>Add, update and manage your transport drivers.</p>
        </div>

        <button
          className="refresh-button"
          onClick={loadDrivers}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="driver-stats">
        <div className="driver-stat-card">
          <span>Total Drivers</span>
          <strong>{drivers.length}</strong>
        </div>

        <div className="driver-stat-card">
          <span>Active Drivers</span>
          <strong className="stat-active">{activeCount}</strong>
        </div>

        <div className="driver-stat-card">
          <span>Inactive Drivers</span>
          <strong className="stat-inactive">{inactiveCount}</strong>
        </div>
      </div>

      {error && (
        <div className="driver-alert driver-alert-error">
          {error}
        </div>
      )}

      {message && (
        <div className="driver-alert driver-alert-success">
          {message}
        </div>
      )}

      <form className="driver-form-card" onSubmit={handleSubmit}>
        <div className="driver-form-heading">
          <div>
            <h2>{editingId ? "Update Driver" : "Add New Driver"}</h2>
            <p>
              {editingId
                ? "Update the selected driver's information."
                : "Enter the details to register a driver."}
            </p>
          </div>

          <span className="form-icon">+</span>
        </div>

        <div className="driver-form-grid">
          {!editingId && (
            <div className="driver-field">
              <label htmlFor="user_id">Driver User ID *</label>
              <input
                id="user_id"
                type="number"
                name="user_id"
                min="1"
                value={form.user_id}
                onChange={updateField}
                placeholder="Enter existing DRIVER user ID"
                required
              />
              <small>
                The user account must already exist with DRIVER role.
              </small>
            </div>
          )}

          <div className="driver-field">
            <label htmlFor="operator_id">Operator ID *</label>
            <input
              id="operator_id"
              type="number"
              name="operator_id"
              min="1"
              value={form.operator_id}
              onChange={updateField}
              placeholder="Enter operator ID"
              required
            />
          </div>

          <div className="driver-field">
            <label htmlFor="license_number">License Number *</label>
            <input
              id="license_number"
              type="text"
              name="license_number"
              value={form.license_number}
              onChange={updateField}
              placeholder="Example: MH2026DRIVER002"
              maxLength="50"
              required
            />
          </div>
        </div>

        <div className="driver-form-actions">
          <button type="submit" disabled={saving}>
            {saving
              ? "Please wait..."
              : editingId
                ? "Save Changes"
                : "+ Add Driver"}
          </button>

          {editingId && (
            <button
              type="button"
              className="cancel-button"
              onClick={cancelEdit}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="driver-list-card">
        <div className="driver-list-heading">
          <div>
            <h2>Registered Drivers</h2>
            <p>Driver records retrieved from the database.</p>
          </div>

          <span className="driver-total">
            {filteredDrivers.length} Records
          </span>
        </div>

        <div className="driver-search">
          <span>⌕</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by driver ID, user ID or license number..."
          />
          {search && (
            <button
              type="button"
              className="clear-search"
              onClick={() => setSearch("")}
            >
              Clear
            </button>
          )}
        </div>

        {loading ? (
          <div className="driver-empty">
            <div className="driver-spinner" />
            <p>Loading driver records...</p>
          </div>
        ) : filteredDrivers.length === 0 ? (
          <div className="driver-empty">
            <h3>{search ? "No matching drivers" : "No drivers registered"}</h3>
            <p>
              {search
                ? "Try another search term."
                : "Add your first driver using the form above."}
            </p>
          </div>
        ) : (
          <div className="driver-table-wrapper">
            <table className="driver-table">
              <thead>
                <tr>
                  <th>Driver ID</th>
                  <th>User ID</th>
                  <th>Operator ID</th>
                  <th>License Number</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredDrivers.map((driver) => (
                  <tr key={driver.driver_id}>
                    <td>#{driver.driver_id}</td>
                    <td>{driver.user_id}</td>
                    <td>{driver.operator_id}</td>
                    <td className="license-cell">
                      {driver.license_number}
                    </td>
                    <td>
                      <span
                        className={`driver-status ${
                          driver.employment_status === "ACTIVE"
                            ? "is-active"
                            : "is-inactive"
                        }`}
                      >
                        {driver.employment_status || "ACTIVE"}
                      </span>
                    </td>
                    <td>
                      <div className="driver-actions">
                        <button
                          type="button"
                          className="driver-edit"
                          disabled={actionId === driver.driver_id}
                          onClick={() => editDriver(driver)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="driver-toggle"
                          disabled={actionId === driver.driver_id}
                          onClick={() => toggleStatus(driver)}
                        >
                          {driver.employment_status === "ACTIVE"
                            ? "Deactivate"
                            : "Activate"}
                        </button>

                        <button
                          type="button"
                          className="driver-delete"
                          disabled={actionId === driver.driver_id}
                          onClick={() => deleteDriver(driver)}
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
