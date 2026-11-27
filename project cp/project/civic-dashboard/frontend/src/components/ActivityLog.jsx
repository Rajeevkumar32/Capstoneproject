import { useEffect, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar, ResponsiveContainer,
} from "recharts";
import { adminService } from "../services/admin";

const ACTION_LABELS = {
  login: "🔐 Login",
  signup: "🆕 Signup",
  complaint_created: "📝 Complaint",
  complaint_status_changed: "🔄 Status Change",
  dataset_uploaded: "📊 Dataset Upload",
  department_upload: "🏢 Department Upload",
  dataset_deleted: "🗑️ Dataset Deleted",
  complaint_deleted: "🗑️ Complaint Deleted",
  complaint_withdrawn: "🗑️ Withdrawn",
  password_reset: "🔑 Password Reset",
};

export default function ActivityLog() {
  const [activity, setActivity] = useState([]);
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeView, setActiveView] = useState(null); // null | "recent" | "summary" | "actions" | "trend"

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [a, u, s] = await Promise.all([
          adminService.getActivity(50),
          adminService.getUsersStats(),
          adminService.getActivitySummary(7),
        ]);
        setActivity(a.recent_activity);
        setUsers(u.users);
        setSummary(s);
      } catch (err) {
        setError(err.response?.data?.detail || "Failed to load activity");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="card"><p>Loading activity...</p></div>;
  if (error) return <div className="card"><p className="error">{error}</p></div>;

  const toggleView = (view) => {
    setActiveView(activeView === view ? null : view);
  };

  return (
    <div>
      {/* ============ 4 SELECTABLE BOXES ============ */}
      <div className="info-boxes">
        <button
          className={`info-box ${activeView === "recent" ? "info-box-active" : ""}`}
          onClick={() => toggleView("recent")}
        >
          <div className="info-box-icon">📋</div>
          <div className="info-box-title">Recent Activity</div>
          <div className="info-box-value">{activity.length}</div>
          <div className="info-box-desc">Latest actions by citizens</div>
        </button>

        <button
          className={`info-box ${activeView === "summary" ? "info-box-active" : ""}`}
          onClick={() => toggleView("summary")}
        >
          <div className="info-box-icon">👥</div>
          <div className="info-box-title">Citizen Summary</div>
          <div className="info-box-value">{users.length}</div>
          <div className="info-box-desc">Per-user activity totals</div>
        </button>

        <button
          className={`info-box ${activeView === "actions" ? "info-box-active" : ""}`}
          onClick={() => toggleView("actions")}
        >
          <div className="info-box-icon">📊</div>
          <div className="info-box-title">Actions Breakdown</div>
          <div className="info-box-value">{summary?.by_action?.length || 0}</div>
          <div className="info-box-desc">Types of actions performed</div>
        </button>

        <button
          className={`info-box ${activeView === "trend" ? "info-box-active" : ""}`}
          onClick={() => toggleView("trend")}
        >
          <div className="info-box-icon">📈</div>
          <div className="info-box-title">Last 7 Days</div>
          <div className="info-box-value">{summary?.daily?.length || 0}</div>
          <div className="info-box-desc">Daily activity trend</div>
        </button>
      </div>

      {/* ============ CONTENT SHOWN ON CLICK ============ */}

      {/* Recent Activity */}
      {activeView === "recent" && (
        <div className="card">
          <h3>📋 Recent Citizen Activity</h3>
          <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 12 }}>
            Latest 50 actions performed by citizens and analysts.
          </p>

          {activity.length === 0 ? (
            <p style={{ color: "#94a3b8" }}>No activity yet.</p>
          ) : (
            <div className="complaints">
              {activity.map((a) => (
                <div key={a.id} className="complaint-item">
                  <div className="complaint-header">
                    <strong>{ACTION_LABELS[a.action] || a.action}</strong>
                    <span className="complaint-meta">
                      {new Date(a.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="complaint-meta">
                    👤 {a.user_name} ({a.user_email}) · {a.user_role}
                  </p>
                  {a.details && (
                    <p className="complaint-desc" style={{ fontSize: 13 }}>
                      {a.details}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Citizen Summary */}
      {activeView === "summary" && (
        <div className="card">
          <h3>👥 Citizen Activity Summary</h3>
          <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 12 }}>
            Per-user totals: logins, complaints, and datasets uploaded.
          </p>

          {users.length === 0 ? (
            <p style={{ color: "#94a3b8" }}>No citizen activity yet.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="preview-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Logins</th>
                    <th>Complaints</th>
                    <th>Datasets</th>
                    <th>Last Login</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>
                        <span
                          className="badge"
                          style={{ background: "#3b82f6" }}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td>{u.total_logins}</td>
                      <td>{u.total_complaints}</td>
                      <td>{u.total_datasets}</td>
                      <td>
                        {u.last_login
                          ? new Date(u.last_login).toLocaleString()
                          : "Never"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Actions Breakdown */}
      {activeView === "actions" && (
        <div className="card">
          <h3>📊 Actions Breakdown</h3>
          <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 12 }}>
            How many times each type of action has been performed.
          </p>

          {summary?.by_action?.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={summary.by_action}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis
                  dataKey="action"
                  stroke="#94a3b8"
                  angle={-20}
                  textAnchor="end"
                  height={80}
                />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    background: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: 8,
                    color: "#e2e8f0",
                  }}
                />
                <Bar dataKey="count" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p style={{ color: "#94a3b8" }}>No action data yet.</p>
          )}
        </div>
      )}

      {/* Last 7 Days */}
      {activeView === "trend" && (
        <div className="card">
          <h3>📈 Activity — Last 7 Days</h3>
          <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 12 }}>
            Daily breakdown of logins, signups, complaints, and uploads.
          </p>

          {summary?.daily?.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={summary.daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    background: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: 8,
                    color: "#e2e8f0",
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="login"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  dot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="signup"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  dot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="complaint_created"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  dot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="dataset_uploaded"
                  stroke="#16a34a"
                  strokeWidth={3}
                  dot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p style={{ color: "#94a3b8" }}>No recent activity to chart.</p>
          )}
        </div>
      )}
    </div>
  );
}