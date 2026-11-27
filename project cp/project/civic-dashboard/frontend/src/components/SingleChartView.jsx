export default function SingleChartView({ chart, onBack }) {
  if (!chart) return null;

  return (
    <div>
      {/* Header */}
      <div className="card">
        <div className="page-header">
          <h2>
            {chart.icon} {chart.title}
          </h2>
          <button onClick={onBack} className="btn btn-secondary btn-sm">
            ← Back
          </button>
        </div>
        <p style={{ color: "#94a3b8", marginTop: 8 }}>
          {chart.description}
        </p>
      </div>

      {/* Chart */}
      <div className="card">{chart.render()}</div>

      {/* Data table */}
      {chart.tableData?.length > 0 && (
        <div className="card">
          <h3>📋 Raw Data</h3>
          <div style={{ overflowX: "auto" }}>
            <table className="preview-table">
              <thead>
                <tr>
                  {Object.keys(chart.tableData[0]).map((key) => (
                    <th key={key}>{key}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {chart.tableData.map((row, i) => (
                  <tr key={i}>
                    {Object.keys(row).map((key) => (
                      <td key={key}>
                        {typeof row[key] === "number"
                          ? row[key].toLocaleString()
                          : row[key]}
                      </td>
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