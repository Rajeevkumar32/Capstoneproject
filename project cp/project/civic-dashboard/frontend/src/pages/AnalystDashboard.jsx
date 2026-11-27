import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { datasetService } from "../services/datasets";
import DataQualityCard from "../components/DataQualityCard";
import Charts from "../components/Charts";

export default function AnalystDashboard() {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState("");
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setError("");
    setUploadResult(null);
    setAnalytics(null);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please choose a file first");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const result = await datasetService.uploadDataset(file);
      setUploadResult(result);

      // Fetch analytics automatically
      setLoadingAnalytics(true);
      const analyticsData = await datasetService.getAnalytics(result.dataset_id);
      setAnalytics(analyticsData);
    } catch (err) {
      setError(err.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
      setLoadingAnalytics(false);
    }
  };

  return (
    <div className="container container-wide">
      <div className="page-header">
        <h1>📊 Analyst Dashboard</h1>
      </div>

      <p>Welcome, <strong>{user?.name}</strong> ({user?.role})</p>

      {/* Upload Section */}
      <div className="card">
        <h2>📤 Upload Dataset (CSV / Excel)</h2>
        <form onSubmit={handleUpload} className="form">
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileChange}
          />
          {file && <p className="file-info">Selected: <strong>{file.name}</strong></p>}

          {error && <p className="error">{error}</p>}

          <button type="submit" className="btn" disabled={uploading || !file}>
            {uploading ? "Uploading..." : "Upload & Analyze"}
          </button>
        </form>
      </div>

      {/* Data Quality */}
      {uploadResult && (
        <DataQualityCard quality={uploadResult.quality} />
      )}

      {/* Cleaning Actions */}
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

      {/* Insights */}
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

      {/* Loading state */}
      {loadingAnalytics && (
        <div className="card">
          <p>Analyzing data...</p>
        </div>
      )}

      {/* Charts */}
      {analytics?.charts && <Charts charts={analytics.charts} />}

      {/* Data Preview */}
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
    </div>
  );
}