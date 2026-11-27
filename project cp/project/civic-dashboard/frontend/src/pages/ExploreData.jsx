import { useEffect, useState } from "react";
import { departmentService } from "../services/departments";
import VoiceInput from "../components/VoiceInput";
import DatasetView from "../components/DatasetView";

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

export default function ExploreData() {
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState(null);
  const [deptDatasets, setDeptDatasets] = useState([]);
  const [loadingDatasets, setLoadingDatasets] = useState(false);
  const [selectedDataset, setSelectedDataset] = useState(null);

  useEffect(() => {
    departmentService.listDepartments().then((data) => {
      setDepartments(data.departments);
    });
  }, []);

  const filteredDepts = departments.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase().trim())
  );

  const openDepartment = async (name) => {
    setSelectedDept(name);
    setLoadingDatasets(true);
    try {
      const res = await departmentService.getDepartmentDatasets(name);
      setDeptDatasets(res.datasets);
    } catch (err) {
      setDeptDatasets([]);
    } finally {
      setLoadingDatasets(false);
    }
  };

  const goBackToDepartments = () => {
    setSelectedDept(null);
    setDeptDatasets([]);
    setSelectedDataset(null);
    setSearch("");
  };

  const goBackToDatasets = () => {
    setSelectedDataset(null);
  };

  // ============ LEVEL 3: SINGLE DATASET VIEW ============
  if (selectedDataset) {
    return (
      <DatasetView
        dataset={selectedDataset}
        onBack={goBackToDatasets}
      />
    );
  }

  // ============ LEVEL 2: DEPARTMENT DATASETS ============
  if (selectedDept) {
    return (
      <div>
        {/* Header */}
        <div className="card">
          <div className="page-header">
            <h2>
              {ICONS[selectedDept]} {selectedDept} Department
            </h2>
            <button onClick={goBackToDepartments} className="btn btn-secondary btn-sm">
              ← Back to Departments
            </button>
          </div>
          <p style={{ color: "#94a3b8", marginTop: 8 }}>
            Available datasets published by this department. Click a dataset to
            view its analysis.
          </p>
        </div>

        {/* Dataset list */}
        <div className="card">
          <h3>📄 Available Datasets ({deptDatasets.length})</h3>

          {loadingDatasets ? (
            <p>Loading datasets...</p>
          ) : deptDatasets.length === 0 ? (
            <p style={{ color: "#94a3b8" }}>
              No datasets published for this department yet.
            </p>
          ) : (
            <div className="dataset-list">
              {deptDatasets.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDataset(d)}
                  className="dataset-card"
                  type="button"
                >
                  <div className="dataset-card-icon">📄</div>
                  <div className="dataset-card-body">
                    <div className="dataset-card-name">{d.filename}</div>
                    <div className="dataset-card-meta">
                      📊 {d.rows_count.toLocaleString()} rows ·{" "}
                      {d.columns_count} columns · ⭐ {d.quality_score}% quality
                    </div>
                    <div className="dataset-card-date">
                      Uploaded {new Date(d.uploaded_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="dataset-card-action">View →</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============ LEVEL 1: DEPARTMENT GRID ============
  return (
    <div>
      {/* Search bar with mic */}
      <div className="card">
        <h2>🔍 Explore Department Data</h2>
        <p style={{ color: "#94a3b8", marginBottom: 12 }}>
          Search or speak a department to view its data.
        </p>
        <div className="label-row" style={{ marginBottom: 6 }}>
          <label>Search department</label>
          <VoiceInput
            onResult={(text) => setSearch(text)}
            label="Speak department name"
          />
        </div>
        <input
          type="text"
          placeholder="Try 'health', 'education', 'roads'..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
      </div>

      {/* Department cards */}
      <div className="dept-grid">
        {filteredDepts.map((d) => (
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
        {filteredDepts.length === 0 && (
          <p
            style={{
              gridColumn: "1 / -1",
              textAlign: "center",
              color: "#94a3b8",
            }}
          >
            No departments match "{search}"
          </p>
        )}
      </div>
    </div>
  );
}