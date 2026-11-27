import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { complaintService } from "../services/complaints";
import ActivityLog from "../components/ActivityLog";
import DepartmentUpload from "../components/DepartmentUpload";

const STATUS_OPTIONS = ["Submitted", "Under Review", "In Progress", "Resolved"];

const STATUS_COLORS = {
  Submitted: "#64748b",
  "Under Review": "#2563eb",
  "In Progress": "#f59e0b",
  Resolved: "#16a34a",
};

const API_BASE = "http://127.0.0.1:8000";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [view, setView] = useState(null); // null | "complaints" | "activity" | "departments"

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState(null);

  const loadComplaints = async () => {
    try {
      setLoading(true);
      const data = await complaintService.getAllComplaints();
      setComplaints(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load complaints");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  const handleDelete = async (id, category) => {
    if (
      !window.confirm(
        `Delete complaint #${id} (${category})?\n\nThis cannot be undone.`
      )
    ) {
      return;
    }
    try {
      await complaintService.deleteComplaint(id);
      setComplaints((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to delete complaint");
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      setUpdatingId(id);
      await complaintService.updateStatus(id, newStatus);
      setComplaints((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
      );
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered =
    filter === "All" ? complaints : complaints.filter((c) => c.status === filter);

  const stats = {
    total: complaints.length,
    submitted: complaints.filter((c) => c.status === "Submitted").length,
    inProgress: complaints.filter((c) => c.status === "In Progress").length,
    resolved: complaints.filter((c) => c.status === "Resolved").length,
  };

  // ==================================================
  // VIEW 1: MENU (DEFAULT)
  // ==================================================
  if (view === null) {
    return (
      <div className="container container-wide">
        <div className="page-header">
          <h1>👨‍💼 Admin Dashboard</h1>
        </div>

        <p>
          Welcome, <strong>{user?.name}</strong>
        </p>

        <div className="info-boxes info-boxes-3">
          <button
            className="info-box"
            onClick={() => setView("complaints")}
          >
            <div className="info-box-icon">📋</div>
            <div className="info-box-title">Complaints</div>
            <div className="info-box-value">{stats.total}</div>
            <div className="info-box-desc">Manage all citizen complaints</div>
          </button>

          <button
            className="info-box"
            onClick={() => setView("activity")}
          >
            <div className="info-box-icon">👥</div>
            <div className="info-box-title">Citizen Activity</div>
            <div className="info-box-value">📊</div>
            <div className="info-box-desc">
              Track logins, uploads, and actions
            </div>
          </button>

          <button
            className="info-box"
            onClick={() => setView("departments")}
          >
            <div className="info-box-icon">🏢</div>
            <div className="info-box-title">Departments</div>
            <div className="info-box-value">8</div>
            <div className="info-box-desc">
              Upload data to civic departments
            </div>
          </button>
        </div>
      </div>
    );
  }

  // ==================================================
  // VIEW 2: COMPLAINTS
  // ==================================================
  if (view === "complaints") {
    return (
      <div className="container container-wide">
        <div className="page-header">
          <h1>📋 Complaints</h1>
          <button
            onClick={() => setView(null)}
            className="btn btn-secondary btn-sm"
          >
            ← Back
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <p className="stat-value">{stats.total}</p>
            <p className="stat-label">Total</p>
          </div>
          <div className="stat-card">
            <p
              className="stat-value"
              style={{ color: STATUS_COLORS["Submitted"] }}
            >
              {stats.submitted}
            </p>
            <p className="stat-label">Submitted</p>
          </div>
          <div className="stat-card">
            <p
              className="stat-value"
              style={{ color: STATUS_COLORS["In Progress"] }}
            >
              {stats.inProgress}
            </p>
            <p className="stat-label">In Progress</p>
          </div>
          <div className="stat-card">
            <p
              className="stat-value"
              style={{ color: STATUS_COLORS["Resolved"] }}
            >
              {stats.resolved}
            </p>
            <p className="stat-label">Resolved</p>
          </div>
        </div>

        <div className="filter-row">
          <label>Filter by status:</label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>All</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="card">
            <p>Loading complaints...</p>
          </div>
        ) : error ? (
          <div className="card">
            <p className="error">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card">
            <p>No complaints found.</p>
          </div>
        ) : (
          <div className="complaints">
            {filtered.map((c) => (
              <div key={c.id} className="complaint-item">
                <div className="complaint-header">
                  <strong>
                    #{c.id} · {c.category}
                  </strong>
                  <span
                    className="badge"
                    style={{ background: STATUS_COLORS[c.status] }}
                  >
                    {c.status}
                  </span>
                </div>

                <p className="complaint-desc">{c.description}</p>

                {c.location && (
                  <p className="complaint-meta">📍 {c.location}</p>
                )}
                <p className="complaint-meta">
                  👤 User #{c.user_id} · 🕒{" "}
                  {new Date(c.created_at).toLocaleString()}
                </p>

                {c.photo_url && (
                  <img
                    src={`${API_BASE}${c.photo_url}`}
                    alt="Complaint"
                    style={{
                      maxWidth: "200px",
                      borderRadius: 8,
                      marginTop: 8,
                    }}
                  />
                )}

                {c.voice_note_url && (
                  <div style={{ marginTop: 12 }}>
                    <p className="complaint-meta">
                      🎤 Voice note from citizen:
                    </p>
                    <audio
                      controls
                      src={`${API_BASE}${c.voice_note_url}`}
                      style={{ width: "100%", maxWidth: 400 }}
                    />
                  </div>
                )}

                <div className="status-update-row">
                  <label>Update status:</label>
                  <select
                    value={c.status}
                    onChange={(e) => handleStatusChange(c.id, e.target.value)}
                    disabled={updatingId === c.id}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  {updatingId === c.id && (
                    <span className="saving">saving...</span>
                  )}

                  <button
                    onClick={() => handleDelete(c.id, c.category)}
                    className="btn btn-danger btn-sm"
                    style={{ marginLeft: "auto" }}
                    title="Delete complaint"
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ==================================================
  // VIEW 3: CITIZEN ACTIVITY
  // ==================================================
  if (view === "activity") {
    return (
      <div className="container container-wide">
        <div className="page-header">
          <h1>👥 Citizen Activity</h1>
          <button
            onClick={() => setView(null)}
            className="btn btn-secondary btn-sm"
          >
            ← Back
          </button>
        </div>
        <ActivityLog />
      </div>
    );
  }

  // ==================================================
  // VIEW 4: DEPARTMENTS
  // ==================================================
  if (view === "departments") {
    return (
      <div className="container container-wide">
        <div className="page-header">
          <h1>🏢 Departments</h1>
          <button
            onClick={() => setView(null)}
            className="btn btn-secondary btn-sm"
          >
            ← Back
          </button>
        </div>
        <DepartmentUpload />
      </div>
    );
  }

  return null;
}