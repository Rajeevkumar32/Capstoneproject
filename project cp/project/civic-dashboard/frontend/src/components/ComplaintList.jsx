import { useState } from "react";
import { complaintService } from "../services/complaints";

const STATUS_COLORS = {
  "Submitted": "#64748b",
  "Under Review": "#2563eb",
  "In Progress": "#f59e0b",
  "Resolved": "#16a34a",
};

const API_BASE = "http://127.0.0.1:8000";

export default function ComplaintList({ complaints, onWithdraw }) {
  const [withdrawingId, setWithdrawingId] = useState(null);

  const handleWithdraw = async (c) => {
    if (
      !window.confirm(
        `Withdraw complaint #${c.id} (${c.category})?\n\nThis will permanently remove it.`
      )
    ) {
      return;
    }
    try {
      setWithdrawingId(c.id);
      await complaintService.withdrawComplaint(c.id);
      if (onWithdraw) onWithdraw(c.id);
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to withdraw complaint");
    } finally {
      setWithdrawingId(null);
    }
  };

  if (!complaints || complaints.length === 0) {
    return (
      <div className="card">
        <h2>📋 My Complaints</h2>
        <p>No complaints yet. Report your first issue above.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>📋 My Complaints ({complaints.length})</h2>

      <div className="complaints">
        {complaints.map((c) => {
          const canWithdraw = ["Submitted", "Under Review"].includes(c.status);

          return (
            <div key={c.id} className="complaint-item">
              <div className="complaint-header">
                <strong>#{c.id} · {c.category}</strong>
                <span
                  className="badge"
                  style={{ background: STATUS_COLORS[c.status] || "#64748b" }}
                >
                  {c.status}
                </span>
              </div>

              <p className="complaint-desc">{c.description}</p>

              {c.location && <p className="complaint-meta">📍 {c.location}</p>}

              <p className="complaint-meta">
                🕒 {new Date(c.created_at).toLocaleString()}
              </p>

              {c.photo_url && (
                <img
                  src={`${API_BASE}${c.photo_url}`}
                  alt="Complaint"
                  style={{ maxWidth: "200px", borderRadius: 8, marginTop: 8 }}
                />
              )}

              {c.voice_note_url && (
                <div style={{ marginTop: 12 }}>
                  <p className="complaint-meta">🎤 Your voice note:</p>
                  <audio
                    controls
                    src={`${API_BASE}${c.voice_note_url}`}
                    style={{ width: "100%", maxWidth: 400 }}
                  />
                </div>
              )}

              <div className="status-update-row">
                {canWithdraw ? (
                  <button
                    onClick={() => handleWithdraw(c)}
                    className="btn btn-danger btn-sm"
                    style={{ marginLeft: "auto" }}
                    disabled={withdrawingId === c.id}
                  >
                    {withdrawingId === c.id ? "Withdrawing..." : "🗑️ Withdraw"}
                  </button>
                ) : (
                  <p className="complaint-meta" style={{ marginLeft: "auto" }}>
                    ⚠️ Can't withdraw — {c.status}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}