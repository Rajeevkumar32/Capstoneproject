import pandas as pd
import numpy as np
import math


def _safe_float(v):
    """Convert value to a JSON-safe float (None if NaN/Infinity)."""
    try:
        f = float(v)
        if math.isnan(f) or math.isinf(f):
            return None
        return f
    except (TypeError, ValueError):
        return None


def _sanitize(obj):
    """Recursively replace NaN/Infinity in dicts and lists."""
    if isinstance(obj, dict):
        return {k: _sanitize(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [_sanitize(v) for v in obj]
    elif isinstance(obj, float):
        if math.isnan(obj) or math.isinf(obj):
            return None
        return obj
    elif hasattr(obj, "item"):
        # numpy scalars
        try:
            val = obj.item()
            if isinstance(val, float) and (math.isnan(val) or math.isinf(val)):
                return None
            return val
        except Exception:
            return None
    return obj


def generate_summary_stats(df: pd.DataFrame) -> dict:
    """Numeric summary stats."""
    numeric_df = df.select_dtypes(include=[np.number])
    if numeric_df.empty:
        return {}

    desc = numeric_df.describe().to_dict()
    summary = {}
    for col, stats in desc.items():
        summary[col] = {
            k: _safe_float(v) for k, v in stats.items()
        }
    return summary


def generate_chart_data(df: pd.DataFrame, max_categories: int = 20) -> dict:
    """
    Generate data for chart types — ANALYZE EVERY COLUMN.
    """
    charts = {
        "categorical": [],
        "numeric": [],
        "time_series": [],
        "scatter": [],
        "trends": [],
    }

    # =========================
    # COLUMN DISCOVERY
    # =========================
    cat_cols = df.select_dtypes(include=["object", "category"]).columns
    num_cols = df.select_dtypes(include=[np.number]).columns

    # Pick a "preferred" numeric column for categorical aggregation
    preferred = None
    for candidate in num_cols:
        name = candidate.lower()
        if ("total" in name or "count" in name) and "year" not in name:
            preferred = candidate
            break
    if preferred is None:
        for candidate in num_cols:
            if "year" not in candidate.lower():
                preferred = candidate
                break

    # =========================
    # CATEGORICAL COLUMNS
    # =========================
    for col in cat_cols:
        unique_count = df[col].nunique()
        if unique_count > 50:
            continue

        value_counts = df[col].value_counts().head(max_categories)
        row_count_data = [
            {"name": str(name), "value": int(count)}
            for name, count in value_counts.items()
        ]

        aggregated_data = []
        if preferred:
            try:
                grouped = (
                    df.groupby(col)[preferred]
                    .sum()
                    .sort_values(ascending=False)
                    .head(max_categories)
                )
                aggregated_data = [
                    {"name": str(name), "value": _safe_float(val)}
                    for name, val in grouped.items()
                ]
            except Exception:
                pass

        charts["categorical"].append({
            "column": col,
            "metric": preferred,
            "data": row_count_data,
            "aggregated": aggregated_data,
        })

    # =========================
    # NUMERIC COLUMNS
    # =========================
    for col in num_cols:
        series = df[col].dropna()
        if len(series) == 0:
            continue

        # Histogram
        try:
            if series.nunique() <= 20:
                vc = series.value_counts().sort_index()
                histogram_data = [
                    {
                        "range": str(int(v)) if float(v).is_integer() else f"{v:.2f}",
                        "count": int(c),
                    }
                    for v, c in vc.items()
                ]
            else:
                counts, bins = np.histogram(series, bins=10)
                histogram_data = [
                    {
                        "range": f"{bins[i]:.1f} - {bins[i+1]:.1f}",
                        "count": int(counts[i]),
                    }
                    for i in range(len(counts))
                ]
        except Exception as e:
            print(f"Histogram error for {col}: {e}")
            histogram_data = []

        # Bar data
        try:
            top_values = series.value_counts().sort_index().head(30)
            bar_data = [
                {"value": _safe_float(v), "count": int(c)}
                for v, c in top_values.items()
            ]
        except Exception:
            bar_data = []

        # Area data
        try:
            cumulative = series.sort_values().reset_index(drop=True)
            area_data = [
                {"index": i, "value": _safe_float(v)}
                for i, v in enumerate(cumulative.head(50))
            ]
        except Exception:
            area_data = []

        charts["numeric"].append({
            "column": col,
            "histogram": histogram_data,
            "bar": bar_data,
            "area": area_data,
        })

    # =========================
    # TIME SERIES
    # =========================
    date_cols = df.select_dtypes(include=["datetime64[ns]"]).columns
    for col in date_cols:
        ts = df.groupby(df[col].dt.to_period("M")).size()
        line_data = [
            {"date": str(period), "count": int(count)}
            for period, count in ts.items()
        ]

        cumulative = 0
        area_data = []
        for d in line_data:
            cumulative += d["count"]
            area_data.append({"date": d["date"], "total": cumulative})

        charts["time_series"].append({
            "column": col,
            "line": line_data,
            "area": area_data,
        })

    # =========================
    # TRENDS
    # =========================
    group_col = None
    all_cols = list(cat_cols) + list(num_cols)
    for c in all_cols:
        lc = c.lower()
        if "year" in lc or "date" in lc or "month" in lc:
            group_col = c
            break

    if group_col is None:
        for c in cat_cols:
            n = df[c].nunique()
            if 2 <= n <= 30:
                group_col = c
                break

    if group_col:
        for num_col in num_cols:
            if "year" in num_col.lower():
                continue

            try:
                grouped = (
                    df.groupby(group_col)[num_col]
                    .sum()
                    .reset_index()
                    .sort_values(group_col)
                )
                trend_data = [
                    {"name": str(row[group_col]), "value": _safe_float(row[num_col])}
                    for _, row in grouped.iterrows()
                ]

                if len(trend_data) > 0:
                    charts["trends"].append({
                        "column": num_col,
                        "grouped_by": group_col,
                        "data": trend_data,
                    })
            except Exception:
                continue

    # =========================
    # SCATTER
    # =========================
    if len(num_cols) >= 2:
        for i in range(min(3, len(num_cols) - 1)):
            x_col, y_col = num_cols[i], num_cols[i + 1]
            scatter_df = df[[x_col, y_col]].dropna().head(200)
            if len(scatter_df) > 0:
                charts["scatter"].append({
                    "x": x_col,
                    "y": y_col,
                    "data": [
                        {"x": _safe_float(row[x_col]), "y": _safe_float(row[y_col])}
                        for _, row in scatter_df.iterrows()
                    ],
                })

    return _sanitize(charts)


def generate_insights(df: pd.DataFrame) -> list:
    """Natural language insights."""
    insights = []

    if df.empty:
        return ["Dataset is empty."]

    insights.append(
        f"Dataset contains {len(df):,} rows and {len(df.columns)} columns."
    )

    cat_cols = df.select_dtypes(include=["object", "category"]).columns
    for col in cat_cols[:3]:
        if df[col].nunique() > 50:
            continue
        top = df[col].value_counts().head(1)
        if len(top) > 0:
            insights.append(
                f"Most frequent '{col}' is '{top.index[0]}' "
                f"({top.values[0]} occurrences)."
            )

    num_cols = df.select_dtypes(include=[np.number]).columns
    for col in num_cols[:5]:
        mean = df[col].mean()
        max_v = df[col].max()
        min_v = df[col].min()
        if pd.notna(mean) and pd.notna(max_v) and pd.notna(min_v):
            insights.append(
                f"'{col}' ranges from {min_v:,.0f} to {max_v:,.0f} (avg {mean:,.0f})."
            )

    missing_pct = (df.isnull().sum().sum() / (len(df) * len(df.columns))) * 100
    if pd.notna(missing_pct):
        insights.append(f"Missing data: {missing_pct:.2f}% of all cells.")

    return insights