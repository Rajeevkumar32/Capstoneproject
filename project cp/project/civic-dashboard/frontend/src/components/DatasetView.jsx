import { useEffect, useState } from "react";
import { departmentService } from "../services/departments";
import SingleChartView from "./SingleChartView";
import { buildChartCatalog } from "./ChartGallery";

export default function DatasetView({ dataset, onBack }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedChart, setSelectedChart] = useState(null);
  const [activeTab, setActiveTab] = useState("insights");
  const [chartSearch, setChartSearch] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await departmentService.getSingleDatasetAnalytics(
          dataset.id
        );
        setAnalytics(data);
      } catch (err) {
        setError(err.response?.data?.detail || "Failed to load analytics");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [dataset.id]);

  // ---- Chart detail view ----
  if (selectedChart) {
    return (
      <SingleChartView
        chart={selectedChart}
        onBack={() => setSelectedChart(null)}
      />
    );
  }

  // ---- Loading ----
  if (loading) {
    return (
      <div className="card">
        <p>Loading {dataset.filename}...</p>
      </div>
    );
  }

  // ---- Error ----
  if (error) {
    return (
      <div>
        <div className="card">
          <div className="page-header">
            <h2>📄 {dataset.filename}</h2>
            <button onClick={onBack} className="btn btn-secondary btn-sm">
              ← Back
            </button>
          </div>
          <p className="error">{error}</p>
        </div>
      </div>
    );
  }

  const catalog = buildChartCatalog(analytics.charts);

  // ---- Filter charts by search ----
  const filteredCatalog = catalog.filter((chart) => {
    if (!chartSearch.trim()) return true;
    const q = chartSearch.toLowerCase();
    return (
      chart.title?.toLowerCase().includes(q) ||
      chart.column?.toLowerCase().includes(q)
    );
  });

  const before = analytics.quality_before;
  const after = analytics.quality_after;

  return (
    <div>
      {/* ============ HEADER + STATS ============ */}
      <div className="card">
        <div className="page-header">
          <h2>📄 {dataset.filename}</h2>
          <button onClick={onBack} className="btn btn-secondary btn-sm">
            ← Back
          </button>
        </div>
        <div className="stats-grid" style={{ marginTop: 16 }}>
          <div className="stat-card">
            <p className="stat-value">{analytics.rows.toLocaleString()}</p>
            <p className="stat-label">Rows</p>
          </div>
          <div className="stat-card">
            <p className="stat-value">{analytics.columns.length}</p>
            <p className="stat-label">Columns</p>
          </div>
          <div className="stat-card">
            <p className="stat-value">{catalog.length}</p>
            <p className="stat-label">Charts</p>
          </div>
          {after && (
            <div className="stat-card">
              <p
                className="stat-value"
                style={{
                  color:
                    after.quality_score >= 90
                      ? "#16a34a"
                      : after.quality_score >= 70
                      ? "#f59e0b"
                      : "#dc2626",
                }}
              >
                {after.quality_score}%
              </p>
              <p className="stat-label">Quality</p>
            </div>
          )}
        </div>
      </div>

      {/* ============ TABS ============ */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === "insights" ? "tab-active" : ""}`}
          onClick={() => setActiveTab("insights")}
        >
          💡 Key Insights
        </button>
        <button
          className={`tab ${activeTab === "charts" ? "tab-active" : ""}`}
          onClick={() => setActiveTab("charts")}
        >
          📈 Choose a Visualization ({catalog.length})
        </button>
        <button
          className={`tab ${activeTab === "preview" ? "tab-active" : ""}`}
          onClick={() => setActiveTab("preview")}
        >
          👀 Data Preview
        </button>
      </div>

      {/* ============ TAB 1: INSIGHTS ============ */}
      {activeTab === "insights" && (
        <>
          {analytics.cleaning_actions?.length > 0 && (
            <div className="card">
              <h3>🧹 Data Preprocessing</h3>
              <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 12 }}>
                Actions applied to clean and prepare your data.
              </p>
              <ul className="insights-list">
                {analytics.cleaning_actions.map((action, i) => (
                  <li
                    key={i}
                    style={{
                      background: "rgba(37, 99, 235, 0.12)",
                      borderLeftColor: "#3b82f6",
                      color: "#cbd5e1",
                    }}
                  >
                    ✓ {action}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {before && after && (
            <div className="card">
              <h3>📊 Data Quality Improvement</h3>
              <div className="stats-grid" style={{ marginTop: 16 }}>
                <div className="stat-card">
                  <p
                    className="stat-value"
                    style={{
                      color:
                        before.quality_score >= 90
                          ? "#16a34a"
                          : before.quality_score >= 70
                          ? "#f59e0b"
                          : "#dc2626",
                    }}
                  >
                    {before.quality_score}%
                  </p>
                  <p className="stat-label">Before Cleaning</p>
                </div>
                <div className="stat-card">
                  <p
                    className="stat-value"
                    style={{
                      color:
                        after.quality_score >= 90
                          ? "#16a34a"
                          : after.quality_score >= 70
                          ? "#f59e0b"
                          : "#dc2626",
                    }}
                  >
                    {after.quality_score}%
                  </p>
                  <p className="stat-label">After Cleaning</p>
                </div>
                <div className="stat-card">
                  <p className="stat-value">
                    {before.missing_values} → {after.missing_values}
                  </p>
                  <p className="stat-label">Missing Values</p>
                </div>
                <div className="stat-card">
                  <p className="stat-value">
                    {before.duplicate_rows} → {after.duplicate_rows}
                  </p>
                  <p className="stat-label">Duplicates</p>
                </div>
              </div>
            </div>
          )}

          <div className="card">
            <h3>💡 Key Insights</h3>
            {analytics.insights?.length > 0 ? (
              <ul className="insights-list">
                {analytics.insights.map((ins, i) => (
                  <li key={i}>{ins}</li>
                ))}
              </ul>
            ) : (
              <p style={{ color: "#94a3b8" }}>
                No insights generated for this dataset.
              </p>
            )}
          </div>

          {analytics.summary_stats &&
            Object.keys(analytics.summary_stats).length > 0 && (
              <div className="card">
                <h3>📊 Summary Statistics</h3>
                <div style={{ overflowX: "auto", marginTop: 12 }}>
                  <table className="preview-table">
                    <thead>
                      <tr>
                        <th>Column</th>
                        <th>Count</th>
                        <th>Mean</th>
                        <th>Std</th>
                        <th>Min</th>
                        <th>25%</th>
                        <th>50%</th>
                        <th>75%</th>
                        <th>Max</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(analytics.summary_stats).map(
                        ([col, stats]) => (
                          <tr key={col}>
                            <td>
                              <strong>{col}</strong>
                            </td>
                            <td>{stats.count ?? "—"}</td>
                            <td>{stats.mean?.toFixed(2) ?? "—"}</td>
                            <td>{stats.std?.toFixed(2) ?? "—"}</td>
                            <td>{stats.min?.toFixed(2) ?? "—"}</td>
                            <td>{stats["25%"]?.toFixed(2) ?? "—"}</td>
                            <td>{stats["50%"]?.toFixed(2) ?? "—"}</td>
                            <td>{stats["75%"]?.toFixed(2) ?? "—"}</td>
                            <td>{stats.max?.toFixed(2) ?? "—"}</td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
        </>
      )}

      {/* ============ TAB 2: CHART GALLERY ============ */}
      {activeTab === "charts" && (
        <div className="card">
          <h3>📈 Choose a Visualization</h3>
          <p style={{ color: "#94a3b8", marginBottom: 12 }}>
            Click any chart type to see it visualized.
          </p>

          {/* 🔍 Search bar */}
          <input
            type="text"
            placeholder="🔍 Search charts... (e.g., 'schools', 'students', 'year')"
            value={chartSearch}
            onChange={(e) => setChartSearch(e.target.value)}
            className="search-input"
            style={{ marginBottom: 16 }}
          />

          {/* Results count */}
          {chartSearch.trim() && (
            <p
              style={{
                color: "#94a3b8",
                fontSize: 13,
                marginBottom: 12,
              }}
            >
              Showing {filteredCatalog.length} of {catalog.length} charts matching{" "}
              <strong style={{ color: "#60a5fa" }}>"{chartSearch}"</strong>
            </p>
          )}

          {catalog.length === 0 ? (
            <p style={{ color: "#94a3b8" }}>
              No visualizations available for this dataset.
            </p>
          ) : filteredCatalog.length === 0 ? (
            <div
              style={{
                padding: 40,
                textAlign: "center",
                color: "#94a3b8",
              }}
            >
              <p style={{ fontSize: 40, marginBottom: 8 }}>🔍</p>
              <p>No charts match "{chartSearch}"</p>
              <p style={{ fontSize: 13, marginTop: 8 }}>
                Try a different keyword or clear the search.
              </p>
              <button
                onClick={() => setChartSearch("")}
                className="btn btn-secondary btn-sm"
                style={{ marginTop: 12 }}
              >
                Clear Search
              </button>
            </div>
          ) : (
            <div className="chart-grid">
              {filteredCatalog.map((chart) => (
                <button
                  key={chart.id}
                  onClick={() => setSelectedChart(chart)}
                  className="chart-option"
                  type="button"
                >
                  <span className="chart-option-icon">{chart.icon}</span>
                  <span className="chart-option-title">{chart.title}</span>
                  {chart.column && (
                    <span className="chart-option-column">{chart.column}</span>
                  )}
                  <span className="chart-option-action">View →</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============ TAB 3: DATA PREVIEW ============ */}
      {activeTab === "preview" && (
        <div className="card">
          <h3>👀 Data Preview (first 20 rows — after cleaning)</h3>
          {analytics.preview?.length > 0 ? (
            <div style={{ overflowX: "auto" }}>
              <table className="preview-table">
                <thead>
                  <tr>
                    {analytics.columns.map((col) => (
                      <th key={col}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {analytics.preview.map((row, i) => (
                    <tr key={i}>
                      {analytics.columns.map((col) => (
                        <td key={col}>{row[col]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: "#94a3b8" }}>No preview available.</p>
          )}
        </div>
      )}
    </div>
  );
}