import { useEffect, useState } from "react";
import { departmentService } from "../services/departments";
import DataQualityCard from "./DataQualityCard";
import Charts from "./Charts";

const ICONS = {
  Education: "🎓",
  Health: "🏥",
  Transport: "🚌",
  Roads: "🛣️",
  Water: "💧",
  Electricity: "⚡",
  Environment: "🌱",
  General: "📁",
};

export default function DepartmentUpload() {
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState(null);
  const [deptTab, setDeptTab] = useState(null); // null | "datasets" | "analytics" | "upload"

  // Upload state
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [uploadError, setUploadError] = useState("");

  // Datasets list state
  const [datasets, setDatasets] = useState([]);
  const [loadingDatasets, setLoadingDatasets] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Analytics state
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");

  const loadDepartments = async () => {
    try {
      const data = await departmentService.listDepartments();
      setDepartments(data.departments);
    } catch (err) {
      console.error(err);
    }
  };

  const loadDepartmentDetails = async (deptName) => {
    // Datasets
    try {
      setLoadingDatasets(true);
      const res = await departmentService.getDepartmentDatasets(deptName);
      setDatasets(res.datasets);
    } catch (err) {
      setDatasets([]);
    } finally {
      setLoadingDatasets(false);
    }

    // Analytics
    try {
      setLoadingAnalytics(true);
      setAnalyticsError("");
      const data = await departmentService.getDepartmentAnalytics(deptName);
      setAnalytics(data);
    } catch (err) {
      setAnalytics(null);
      setAnalyticsError(
        err.response?.data?.detail || "No analytics available yet"
      );
    } finally {
      setLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const openDepartment = (name) => {
    setSelectedDept(name);
    setDeptTab(null); // nothing selected initially
    setUploadResult(null);
    setUploadError("");
    setFile(null);
    loadDepartmentDetails(name);
  };

  const goBack = () => {
    setSelectedDept(null);
    setDatasets([]);
    setAnalytics(null);
    setUploadResult(null);
    setFile(null);
    loadDepartments();
  };

  const toggleTab = (tab) => {
    setDeptTab(deptTab === tab ? null : tab);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setUploadError("Please choose a file");
      return;
    }
    setUploading(true);
    setUploadError("");
    setUploadResult(null);
    try {
      const res = await departmentService.uploadDepartment(selectedDept, file);
      setUploadResult(res);
      setFile(null);
      loadDepartmentDetails(selectedDept);
      loadDepartments();
    } catch (err) {
      setUploadError(err.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (datasetId, filename) => {
    if (
      !window.confirm(
        `Delete dataset "${filename}"?\n\nThis will permanently remove the file and its data.`
      )
    ) {
      return;
    }
    try {
      setDeletingId(datasetId);
      await departmentService.deleteDepartmentDataset(datasetId);
      setDatasets((prev) => prev.filter((d) => d.id !== datasetId));
      loadDepartments();
      loadDepartmentDetails(selectedDept);
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to delete dataset");
    } finally {
      setDeletingId(null);
    }
  };

  // ============ VIEW 1: DEPARTMENT GRID ============
  if (!selectedDept) {
    return (
      <div>
        <div className="card">
          <h2>🏢 Department Data Manager</h2>
          <p style={{ color: "#94a3b8", marginBottom: 12 }}>
            Click a department to manage its datasets.
          </p>

          <div className="dept-grid">
            {departments.map((d) => (
              <button
                key={d.name}
                className="dept-card"
                onClick={() => openDepartment(d.name)}
                type="button"
              >
                <span className="dept-icon">{ICONS[d.name] || "📁"}</span>
                <span className="dept-name">{d.name}</span>
                <span className="dept-count">
                  {d.dataset_count} dataset{d.dataset_count !== 1 ? "s" : ""}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ============ VIEW 2: DEPARTMENT DETAIL ============
  return (
    <div>
      {/* Header */}
      <div className="card">
        <div className="page-header">
          <h2>
            {ICONS[selectedDept]} {selectedDept} Department
          </h2>
          <button onClick={goBack} className="btn btn-secondary btn-sm">
            ← Back to Departments
          </button>
        </div>

        {analytics && (
          <div className="stats-grid" style={{ marginTop: 16 }}>
            <div className="stat-card">
              <p className="stat-value">{analytics.total_datasets}</p>
              <p className="stat-label">Datasets</p>
            </div>
            <div className="stat-card">
              <p className="stat-value">
                {analytics.total_rows.toLocaleString()}
              </p>
              <p className="stat-label">Total Records</p>
            </div>
            <div className="stat-card">
              <p className="stat-value">{analytics.columns.length}</p>
              <p className="stat-label">Columns</p>
            </div>
          </div>
        )}
      </div>

      {/* ============ 3 INFO BOXES ============ */}
      <div className="info-boxes info-boxes-3">
        <button
          className={`info-box ${deptTab === "datasets" ? "info-box-active" : ""}`}
          onClick={() => toggleTab("datasets")}
        >
          <div className="info-box-icon">📄</div>
          <div className="info-box-title">Datasets</div>
          <div className="info-box-value">{datasets.length}</div>
          <div className="info-box-desc">Uploaded files in this department</div>
        </button>

        <button
          className={`info-box ${deptTab === "analytics" ? "info-box-active" : ""}`}
          onClick={() => toggleTab("analytics")}
        >
          <div className="info-box-icon">📊</div>
          <div className="info-box-title">Analytics</div>
          <div className="info-box-value">
            {analytics?.columns?.length || 0}
          </div>
          <div className="info-box-desc">Combined insights and charts</div>
        </button>

        <button
          className={`info-box ${deptTab === "upload" ? "info-box-active" : ""}`}
          onClick={() => toggleTab("upload")}
        >
          <div className="info-box-icon">📤</div>
          <div className="info-box-title">Upload</div>
          <div className="info-box-value">+</div>
          <div className="info-box-desc">Add a new CSV or Excel file</div>
        </button>
      </div>

      {/* Hint when nothing is selected */}
      {deptTab === null && (
        <div
          className="card"
          style={{ textAlign: "center", color: "#94a3b8" }}
        >
          <p>👆 Click one of the boxes above to view its content.</p>
        </div>
      )}

      {/* ============ TAB 1: DATASETS ============ */}
      {deptTab === "datasets" && (
        <div className="card">
          <h3>📄 Uploaded Datasets</h3>

          {loadingDatasets ? (
            <p>Loading datasets...</p>
          ) : datasets.length === 0 ? (
            <p style={{ color: "#94a3b8" }}>
              No datasets uploaded yet for {selectedDept}.
              <br />
              Go to <strong>📤 Upload</strong> to add one.
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="preview-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Filename</th>
                    <th>Rows</th>
                    <th>Columns</th>
                    <th>Quality</th>
                    <th>Uploaded</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {datasets.map((d) => (
                    <tr key={d.id}>
                      <td>#{d.id}</td>
                      <td>{d.filename}</td>
                      <td>{d.rows_count.toLocaleString()}</td>
                      <td>{d.columns_count}</td>
                      <td>{d.quality_score}%</td>
                      <td>{new Date(d.uploaded_at).toLocaleString()}</td>
                      <td>
                        <button
                          onClick={() => handleDelete(d.id, d.filename)}
                          className="btn btn-danger btn-sm"
                          disabled={deletingId === d.id}
                        >
                          {deletingId === d.id ? "Deleting..." : "🗑️ Delete"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ============ TAB 2: ANALYTICS ============ */}
      {deptTab === "analytics" && (
        <>
          {loadingAnalytics ? (
            <div className="card">
              <p>Loading analytics...</p>
            </div>
          ) : analyticsError ? (
            <div className="card">
              <p className="error">{analyticsError}</p>
            </div>
          ) : analytics ? (
            <>
              {analytics.insights?.length > 0 && (
                <div className="card">
                  <h3>💡 Key Insights</h3>
                  <ul className="insights-list">
                    {analytics.insights.map((ins, i) => (
                      <li key={i}>{ins}</li>
                    ))}
                  </ul>
                </div>
              )}
              {analytics.charts && <Charts charts={analytics.charts} />}
            </>
          ) : (
            <div className="card">
              <p style={{ color: "#94a3b8" }}>
                No data available. Upload a dataset first.
              </p>
            </div>
          )}
        </>
      )}

      {/* ============ TAB 3: UPLOAD ============ */}
      {deptTab === "upload" && (
        <>
          <div className="card">
            <h3>📤 Upload New Dataset</h3>
            <p style={{ color: "#94a3b8", marginBottom: 12 }}>
              Upload a CSV or Excel file to add data to {selectedDept}.
            </p>
            <form onSubmit={handleUpload} className="form">
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => setFile(e.target.files[0])}
              />
              {file && (
                <p className="file-info">
                  Selected: <strong>{file.name}</strong>
                </p>
              )}
              {uploadError && <p className="error">{uploadError}</p>}
              <button
                type="submit"
                className="btn"
                disabled={uploading || !file}
              >
                {uploading ? "Uploading..." : "Upload to Department"}
              </button>
            </form>
          </div>

          {uploadResult && (
            <>
              <div className="card">
                <p className="success">
                  ✅ Uploaded <strong>{uploadResult.filename}</strong>
                </p>
              </div>
              <DataQualityCard quality={uploadResult.quality} />
            </>
          )}
        </>
      )}
    </div>
  );
}