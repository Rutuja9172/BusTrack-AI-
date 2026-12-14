
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const emptyForm = {
  full_name: "",
  email: "",
  phone: "",
  password: "",
  role: "PASSENGER",
};

export default function UserManagement({ onBack }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const currentUser = JSON.parse(
    localStorage.getItem("admin_user") || "null"
  );

  function getConfig() {
    const token = localStorage.getItem("admin_token");
    return {
      headers: { Authorization: `Bearer ${token}` },
    };
  }

  async function loadUsers() {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(`${API}/api/users/`, getConfig());
      setUsers(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const query = search.toLowerCase();

      const matchesSearch =
        String(user.user_id).includes(query) ||
        user.full_name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        (user.phone || "").toLowerCase().includes(query);

      const matchesRole =
        roleFilter === "ALL" || user.role === roleFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && user.is_active) ||
        (statusFilter === "INACTIVE" && !user.is_active);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (editingId) {
        const payload = {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          role: form.role,
        };

        await axios.put(
          `${API}/api/users/${editingId}`,
          payload,
          getConfig()
        );

        setMessage("User updated successfully!");
      } else {
        const payload = {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          password: form.password,
          role: form.role,
        };

        await axios.post(
          `${API}/api/users/`,
          payload,
          getConfig()
        );

        setMessage("User created successfully!");
      }

      resetForm();
      await loadUsers();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to save user."
      );
    } finally {
      setSaving(false);
    }
  }

  function startEdit(user) {
    setEditingId(user.user_id);
    setForm({
      full_name: user.full_name,
      email: user.email,
      phone: user.phone || "",
      password: "",
      role: user.role,
    });

    setError("");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleStatus(user) {
    if (
      user.user_id === currentUser?.user_id &&
      user.is_active
    ) {
      setError("You cannot deactivate your own account.");
      return;
    }

    const action = user.is_active ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} this user?`)) {
      return;
    }

    try {
      await axios.put(
        `${API}/api/users/${user.user_id}`,
        { is_active: !user.is_active },
        getConfig()
      );

      setMessage(`User ${action}d successfully.`);
      await loadUsers();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to update user status."
      );
    }
  }

  async function deleteUser(user) {
    if (user.user_id === currentUser?.user_id) {
      setError("You cannot delete your own account.");
      return;
    }

    if (
      !window.confirm(
        `Delete ${user.full_name}? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await axios.delete(
        `${API}/api/users/${user.user_id}`,
        getConfig()
      );

      setMessage("User deleted successfully!");
      await loadUsers();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to delete user."
      );
    }
  }

  const totalActive = users.filter((u) => u.is_active).length;
  const totalInactive = users.length - totalActive;

  return (
    <section className="admin-content user-management">
      <button className="back-button" onClick={onBack}>
        ← Back to Dashboard
      </button>

      <div className="dashboard-heading">
        <div>
          <small>ADMINISTRATION</small>
          <h1>User Management</h1>
          <p>Create and manage passenger, driver and admin accounts.</p>
        </div>

        <button onClick={loadUsers} disabled={loading}>
          ↻ Refresh
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {message && <p className="success-message">{message}</p>}

      <div className="user-stat-grid">
        <article className="user-stat">
          <span>Total Users</span>
          <h2>{users.length}</h2>
        </article>
        <article className="user-stat">
          <span>Active Users</span>
          <h2>{totalActive}</h2>
        </article>
        <article className="user-stat">
          <span>Inactive Users</span>
          <h2>{totalInactive}</h2>
        </article>
      </div>

      <div className="user-panel">
        <h2>{editingId ? "Edit User" : "Add New User"}</h2>
        <p>Enter the account details below.</p>

        <form onSubmit={handleSubmit} className="user-form">
          <label>
            Full Name *
            <input
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              minLength={2}
              maxLength={100}
              required
            />
          </label>

          <label>
            Email *
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Phone
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              maxLength={20}
            />
          </label>

          {!editingId && (
            <label>
              Password *
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                minLength={8}
                maxLength={72}
                required
              />
            </label>
          )}

          <label>
            Role *
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              required
            >
              <option value="PASSENGER">Passenger</option>
              <option value="DRIVER">Driver</option>
              <option value="ADMIN">Admin</option>
              <option value="OPERATOR_ADMIN">Operator Admin</option>
            </select>
          </label>

          <div className="user-form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId
                ? "Update User"
                : "+ Add User"}
            </button>

            {editingId && (
              <button type="button" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="user-panel">
        <div className="dashboard-heading">
          <div>
            <h2>Registered Users</h2>
            <p>{filteredUsers.length} records found</p>
          </div>
        </div>

        <div className="user-filters">
          <input
            placeholder="Search by ID, name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="ALL">All Roles</option>
            <option value="PASSENGER">Passenger</option>
            <option value="DRIVER">Driver</option>
            <option value="ADMIN">Admin</option>
            <option value="OPERATOR_ADMIN">Operator Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {loading ? (
          <p>Loading users...</p>
        ) : (
          <div className="user-table-wrap">
            <table className="user-table">
              <thead>
                <tr>
                  <th>User ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.user_id}>
                    <td>#{user.user_id}</td>
                    <td>{user.full_name}</td>
                    <td>{user.email}</td>
                    <td>{user.phone || "—"}</td>
                    <td>{user.role.replace("_", " ")}</td>
                    <td>
                      <span
                        className={
                          user.is_active
                            ? "user-status active"
                            : "user-status inactive"
                        }
                      >
                        {user.is_active ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td>
                      <div className="user-actions">
                        <button onClick={() => startEdit(user)}>
                          Edit
                        </button>
                        <button
                          onClick={() => toggleStatus(user)}
                          disabled={user.user_id === currentUser?.user_id}
                        >
                          {user.is_active ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          className="delete-button"
                          onClick={() => deleteUser(user)}
                          disabled={user.user_id === currentUser?.user_id}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan="7">No users found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
