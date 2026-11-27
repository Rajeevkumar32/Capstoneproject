export default function DataQualityCard({ quality }) {
  if (!quality) return null;

  const score = quality.quality_score || 0;
  const scoreColor =
    score >= 90 ? "#16a34a" : score >= 70 ? "#f59e0b" : "#dc2626";

  return (
    <div className="card">
      <h2>📊 Data Quality Report</h2>

      <div className="quality-grid">
        <div className="quality-item">
          <p className="quality-value">{quality.total_rows.toLocaleString()}</p>
          <p className="quality-label">Total Rows</p>
        </div>
        <div className="quality-item">
          <p className="quality-value">{quality.total_columns}</p>
          <p className="quality-label">Columns</p>
        </div>
        <div className="quality-item">
          <p className="quality-value">{quality.missing_values}</p>
          <p className="quality-label">Missing Values</p>
        </div>
        <div className="quality-item">
          <p className="quality-value">{quality.duplicate_rows}</p>
          <p className="quality-label">Duplicates</p>
        </div>
        <div className="quality-item quality-score-item">
          <p className="quality-value" style={{ color: scoreColor }}>
            {score}%
          </p>
          <p className="quality-label">Quality Score</p>
        </div>
      </div>
    </div>
  );
}