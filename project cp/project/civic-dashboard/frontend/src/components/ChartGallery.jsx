import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell,
  LineChart, Line,
  AreaChart, Area,
  ScatterChart, Scatter, ZAxis,
  ResponsiveContainer,
} from "recharts";

const COLORS = [
  "#3b82f6", "#16a34a", "#f59e0b", "#dc2626",
  "#7c3aed", "#0891b2", "#db2777", "#65a30d",
  "#f97316", "#06b6d4",
];

const TOOLTIP_STYLE = {
  background: "#1e293b",
  border: "1px solid #475569",
  borderRadius: 8,
  color: "#e2e8f0",
};

const truncate = (v) => {
  const s = String(v);
  return s.length > 15 ? s.slice(0, 15) + "…" : s;
};

export function buildChartCatalog(charts) {
  const catalog = [];

  // ============================================
  // 1. TREND CHARTS — most important (real insights)
  // ============================================
  charts?.trends?.forEach((t) => {
    if (!t.data || t.data.length === 0) return;

    // Line
    catalog.push({
      id: `trend-line-${t.column}-${t.grouped_by}`,
      icon: "📈",
      title: `${t.column} by ${t.grouped_by}`,
      column: `${t.column} per ${t.grouped_by}`,
      render: () => (
        <ResponsiveContainer width="100%" height={420}>
          <LineChart
            data={t.data}
            margin={{ top: 20, right: 30, left: 60, bottom: 40 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis
              dataKey="name"
              stroke="#94a3b8"
              tick={{ fontSize: 11 }}
              tickFormatter={truncate}
            />
            <YAxis stroke="#94a3b8" />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line
              type="monotone"
              dataKey="value"
              stroke="#f59e0b"
              strokeWidth={3}
              dot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      ),
      tableData: t.data,
    });

    // Bar
    catalog.push({
      id: `trend-bar-${t.column}-${t.grouped_by}`,
      icon: "📊",
      title: `${t.column} per ${t.grouped_by} (Bar)`,
      column: `${t.column} per ${t.grouped_by}`,
      render: () => (
        <ResponsiveContainer width="100%" height={420}>
          <BarChart
            data={t.data}
            margin={{ top: 20, right: 30, left: 60, bottom: 60 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis
              dataKey="name"
              stroke="#94a3b8"
              angle={-30}
              textAnchor="end"
              interval={0}
              height={70}
              tick={{ fontSize: 11 }}
              tickFormatter={truncate}
            />
            <YAxis stroke="#94a3b8" />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="value" fill="#0891b2" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ),
      tableData: t.data,
    });

    // Area
    catalog.push({
      id: `trend-area-${t.column}-${t.grouped_by}`,
      icon: "📉",
      title: `${t.column} per ${t.grouped_by} (Area)`,
      column: `${t.column} per ${t.grouped_by}`,
      render: () => (
        <ResponsiveContainer width="100%" height={420}>
          <AreaChart
            data={t.data}
            margin={{ top: 20, right: 30, left: 60, bottom: 40 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis
              dataKey="name"
              stroke="#94a3b8"
              tick={{ fontSize: 11 }}
              tickFormatter={truncate}
            />
            <YAxis stroke="#94a3b8" />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#7c3aed"
              fill="#7c3aed"
              fillOpacity={0.4}
            />
          </AreaChart>
        </ResponsiveContainer>
      ),
      tableData: t.data,
    });
  });

  // ============================================
  // 2. CATEGORICAL CHARTS
  // ============================================
  charts?.categorical?.forEach((c) => {
    const hasMultiple = c.data?.length > 1;
    if (!hasMultiple) return;

    // Bar (row count)
    catalog.push({
      id: `bar-count-${c.column}`,
      icon: "📊",
      title: `Bar — ${c.column}`,
      column: c.column,
      render: () => (
        <ResponsiveContainer width="100%" height={420}>
          <BarChart
            data={c.data}
            margin={{ top: 20, right: 30, left: 40, bottom: 100 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis
              dataKey="name"
              stroke="#94a3b8"
              angle={-45}
              textAnchor="end"
              interval={0}
              height={100}
              tick={{ fontSize: 11 }}
              tickFormatter={truncate}
            />
            <YAxis stroke="#94a3b8" allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar
              dataKey="value"
              fill="#3b82f6"
              radius={[8, 8, 0, 0]}
              minPointSize={2}
            />
          </BarChart>
        </ResponsiveContainer>
      ),
      tableData: c.data,
    });

    // Horizontal bar
    catalog.push({
      id: `hbar-count-${c.column}`,
      icon: "📊",
      title: `Horizontal Bar — ${c.column}`,
      column: c.column,
      render: () => (
        <ResponsiveContainer
          width="100%"
          height={Math.max(400, c.data.length * 30)}
        >
          <BarChart
            data={c.data}
            layout="vertical"
            margin={{ top: 20, right: 30, left: 150, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis type="number" stroke="#94a3b8" allowDecimals={false} />
            <YAxis
              dataKey="name"
              type="category"
              stroke="#94a3b8"
              width={140}
              tick={{ fontSize: 11 }}
              tickFormatter={truncate}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="value" fill="#7c3aed" radius={[0, 8, 8, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ),
      tableData: c.data,
    });

    // Pie (row count)
    if (c.data.length <= 15) {
      catalog.push({
        id: `pie-count-${c.column}`,
        icon: "🥧",
        title: `Pie — ${c.column}`,
        column: c.column,
        render: () => (
          <ResponsiveContainer width="100%" height={420}>
            <PieChart>
              <Pie
                data={c.data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={140}
                label={({ name, percent }) =>
                  `${truncate(name)} (${(percent * 100).toFixed(0)}%)`
                }
              >
                {c.data.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        ),
        tableData: c.data,
      });
    }

    // Aggregated charts
    if (c.aggregated && c.aggregated.length > 0 && c.metric) {
      catalog.push({
        id: `bar-agg-${c.column}`,
        icon: "📊",
        title: `Bar — ${c.metric} by ${c.column}`,
        column: `${c.metric} per ${c.column}`,
        render: () => (
          <ResponsiveContainer width="100%" height={420}>
            <BarChart
              data={c.aggregated}
              margin={{ top: 20, right: 30, left: 60, bottom: 100 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="name"
                stroke="#94a3b8"
                angle={-45}
                textAnchor="end"
                interval={0}
                height={100}
                tick={{ fontSize: 11 }}
                tickFormatter={truncate}
              />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                dataKey="value"
                fill="#0891b2"
                radius={[8, 8, 0, 0]}
                minPointSize={2}
              />
            </BarChart>
          </ResponsiveContainer>
        ),
        tableData: c.aggregated,
      });

      catalog.push({
        id: `hbar-agg-${c.column}`,
        icon: "📊",
        title: `Horizontal — ${c.metric} by ${c.column}`,
        column: `${c.metric} per ${c.column}`,
        render: () => (
          <ResponsiveContainer
            width="100%"
            height={Math.max(400, c.aggregated.length * 30)}
          >
            <BarChart
              data={c.aggregated}
              layout="vertical"
              margin={{ top: 20, right: 30, left: 150, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis type="number" stroke="#94a3b8" />
              <YAxis
                dataKey="name"
                type="category"
                stroke="#94a3b8"
                width={140}
                tick={{ fontSize: 11 }}
                tickFormatter={truncate}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="value" fill="#db2777" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ),
        tableData: c.aggregated,
      });

      if (c.aggregated.length <= 15) {
        catalog.push({
          id: `pie-agg-${c.column}`,
          icon: "🥧",
          title: `Pie — ${c.metric} by ${c.column}`,
          column: `${c.metric} per ${c.column}`,
          render: () => (
            <ResponsiveContainer width="100%" height={420}>
              <PieChart>
                <Pie
                  data={c.aggregated}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={140}
                  label={({ name, percent }) =>
                    `${truncate(name)} (${(percent * 100).toFixed(0)}%)`
                  }
                >
                  {c.aggregated.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ),
          tableData: c.aggregated,
        });
      }
    }
  });

  // ============================================
  // 3. NUMERIC CHARTS
  // ============================================
  charts?.numeric?.forEach((c) => {
    if (c.histogram && c.histogram.length > 0) {
      catalog.push({
        id: `hist-${c.column}`,
        icon: "📊",
        title: `Histogram — ${c.column}`,
        column: c.column,
        render: () => (
          <ResponsiveContainer width="100%" height={420}>
            <BarChart
              data={c.histogram}
              margin={{ top: 20, right: 30, left: 40, bottom: 100 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="range"
                stroke="#94a3b8"
                angle={-45}
                textAnchor="end"
                interval={0}
                height={100}
                tick={{ fontSize: 10 }}
                tickFormatter={truncate}
              />
              <YAxis stroke="#94a3b8" allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                dataKey="count"
                fill="#16a34a"
                radius={[8, 8, 0, 0]}
                minPointSize={2}
              />
            </BarChart>
          </ResponsiveContainer>
        ),
        tableData: c.histogram,
      });
    }

    if (c.bar && c.bar.length > 0) {
      catalog.push({
        id: `num-bar-${c.column}`,
        icon: "📊",
        title: `Values — ${c.column}`,
        column: c.column,
        render: () => (
          <ResponsiveContainer width="100%" height={420}>
            <BarChart
              data={c.bar}
              margin={{ top: 20, right: 30, left: 40, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="value"
                stroke="#94a3b8"
                angle={-45}
                textAnchor="end"
                interval={0}
                height={80}
                tick={{ fontSize: 10 }}
                tickFormatter={truncate}
              />
              <YAxis stroke="#94a3b8" allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                dataKey="count"
                fill="#f59e0b"
                radius={[8, 8, 0, 0]}
                minPointSize={2}
              />
            </BarChart>
          </ResponsiveContainer>
        ),
        tableData: c.bar,
      });
    }

    if (c.area && c.area.length > 0) {
      catalog.push({
        id: `area-${c.column}`,
        icon: "📉",
        title: `Area — ${c.column}`,
        column: c.column,
        render: () => (
          <ResponsiveContainer width="100%" height={420}>
            <AreaChart
              data={c.area}
              margin={{ top: 20, right: 30, left: 40, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="index" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#0891b2"
                fill="#0891b2"
                fillOpacity={0.4}
              />
            </AreaChart>
          </ResponsiveContainer>
        ),
        tableData: c.area,
      });
    }
  });

  // ============================================
  // 4. TIME SERIES
  // ============================================
  charts?.time_series?.forEach((c) => {
    if (c.line && c.line.length > 0) {
      catalog.push({
        id: `line-${c.column}`,
        icon: "📈",
        title: `Line — ${c.column}`,
        column: c.column,
        render: () => (
          <ResponsiveContainer width="100%" height={420}>
            <LineChart
              data={c.line}
              margin={{ top: 20, right: 30, left: 40, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#f59e0b"
                strokeWidth={3}
                dot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ),
        tableData: c.line,
      });
    }

    if (c.area && c.area.length > 0) {
      catalog.push({
        id: `tsarea-${c.column}`,
        icon: "📉",
        title: `Cumulative — ${c.column}`,
        column: c.column,
        render: () => (
          <ResponsiveContainer width="100%" height={420}>
            <AreaChart
              data={c.area}
              margin={{ top: 20, right: 30, left: 40, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#7c3aed"
                fill="#7c3aed"
                fillOpacity={0.4}
              />
            </AreaChart>
          </ResponsiveContainer>
        ),
        tableData: c.area,
      });
    }
  });

  // ============================================
  // 5. SCATTER PLOTS
  // ============================================
  charts?.scatter?.forEach((c) => {
    catalog.push({
      id: `scatter-${c.x}-${c.y}`,
      icon: "⚬",
      title: `Scatter — ${c.x} vs ${c.y}`,
      column: `${c.x} vs ${c.y}`,
      render: () => (
        <ResponsiveContainer width="100%" height={420}>
          <ScatterChart margin={{ top: 20, right: 30, left: 40, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis
              type="number"
              dataKey="x"
              name={c.x}
              stroke="#94a3b8"
              tick={{ fontSize: 11 }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name={c.y}
              stroke="#94a3b8"
              tick={{ fontSize: 11 }}
            />
            <ZAxis range={[60, 60]} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              cursor={{ strokeDasharray: "3 3" }}
            />
            <Scatter data={c.data} fill="#dc2626" />
          </ScatterChart>
        </ResponsiveContainer>
      ),
      tableData: c.data,
    });
  });

  return catalog;
}