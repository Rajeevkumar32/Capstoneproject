import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { complaintService } from "../services/complaints";
import { datasetService } from "../services/datasets";
import ComplaintForm from "../components/ComplaintForm";
import ComplaintList from "../components/ComplaintList";
import DataQualityCard from "../components/DataQualityCard";
import Charts from "../components/Charts";
import ExploreData from "./ExploreData";

export default function CitizenDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("report"); // report | mycomplaints | analytics | explore

  // Complaints state
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Dataset state
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [uploadError, setUploadError] = useState("");
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const loadComplaints = async () => {
    try {
      setLoading(true);
      const data = await complaintService.getMyComplaints();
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

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setUploadError("");
    setUploadResult(null);
    setAnalytics(null);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setUploadError("Please choose a file first");
      return;
    }
    setUploading(true);
    setUploadError("");
    try {
      const result = await datasetService.uploadDataset(file);
      setUploadResult(result);
      setLoadingAnalytics(true);
      const analyticsData = await datasetService.getAnalytics(result.dataset_id);
      setAnalytics(analyticsData);
    } catch (err) {
      setUploadError(err.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
      setLoadingAnalytics(false);
    }
  };

  return (
    <div className="dashboard-full">
      <div className="page-header">
        <h1>👤 Citizen Dashboard</h1>
      </div>

      <p>Welcome, <strong>{user?.name}</strong></p>

      {/* ============ TABS ============ */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === "report" ? "tab-active" : ""}`}
          onClick={() => setActiveTab("report")}
        >
          📝 Report Issue
        </button>
        <button
          className={`tab ${activeTab === "mycomplaints" ? "tab-active" : ""}`}
          onClick={() => setActiveTab("mycomplaints")}
        >
          📋 My Complaints {complaints.length > 0 && `(${complaints.length})`}
        </button>
        <button
          className={`tab ${activeTab === "analytics" ? "tab-active" : ""}`}
          onClick={() => setActiveTab("analytics")}
        >
          📊 Data Analytics
        </button>
        <button
          className={`tab ${activeTab === "explore" ? "tab-active" : ""}`}
          onClick={() => setActiveTab("explore")}
        >
          🔍 Explore Data
        </button>
      </div>

      {/* ============ TAB 1: REPORT ISSUE ============ */}
      {activeTab === "report" && (
        <ComplaintForm
          onSuccess={() => {
            loadComplaints();
            setActiveTab("mycomplaints");
          }}
        />
      )}

      {/* ============ TAB 2: MY COMPLAINTS ============ */}
      {activeTab === "mycomplaints" && (
        <>
          {loading ? (
            <div className="card"><p>Loading complaints...</p></div>
          ) : error ? (
            <div className="card"><p className="error">{error}</p></div>
          ) : (
            <ComplaintList
              complaints={complaints}
              onWithdraw={(id) =>
                setComplaints((prev) => prev.filter((c) => c.id !== id))
              }
            />
          )}
        </>
      )}

      {/* ============ TAB 3: DATA ANALYTICS ============ */}
      {activeTab === "analytics" && (
        <>
          <div className="card">
            <h2>📊 Upload Dataset for Analysis (CSV / Excel)</h2>
            <form onSubmit={handleUpload} className="form">
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
              />
              {file && (
                <p className="file-info">
                  Selected: <strong>{file.name}</strong>
                </p>
              )}
              {uploadError && <p className="error">{uploadError}</p>}
              <button type="submit" className="btn" disabled={uploading || !file}>
                {uploading ? "Uploading..." : "Upload & Analyze"}
              </button>
            </form>
          </div>

          {uploadResult && <DataQualityCard quality={uploadResult.quality} />}

          {uploadResult?.cleaning_actions?.length > 0 && (
            <div className="card">
              <h3>🧹 Automatic Cleaning Actions</h3>
              <ul>
                {uploadResult.cleaning_actions.map((a, i) => (
                  <li key={i}>✓ {a}</li>
                ))}
              </ul>
            </div>
          )}

          {analytics?.insights?.length > 0 && (
            <div className="card">
              <h2>💡 Auto-Generated Insights</h2>
              <ul className="insights-list">
                {analytics.insights.map((insight, i) => (
                  <li key={i}>{insight}</li>
                ))}
              </ul>
            </div>
          )}

          {loadingAnalytics && (
            <div className="card"><p>Analyzing data...</p></div>
          )}

          {analytics?.charts && <Charts charts={analytics.charts} />}

          {uploadResult?.preview?.length > 0 && (
            <div className="card">
              <h2>👀 Data Preview (first 10 rows)</h2>
              <div style={{ overflowX: "auto" }}>
                <table className="preview-table">
                  <thead>
                    <tr>
                      {uploadResult.columns.map((col) => (
                        <th key={col}>{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {uploadResult.preview.map((row, i) => (
                      <tr key={i}>
                        {uploadResult.columns.map((col) => (
                          <td key={col}>{row[col]}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ============ TAB 4: EXPLORE DATA ============ */}
      {activeTab === "explore" && <ExploreData />}
    </div>
  );
}