import pandas as pd
import numpy as np
import math


def _safe_num(v):
    """Return None if NaN/Inf, else the numeric value."""
    try:
        f = float(v)
        if math.isnan(f) or math.isinf(f):
            return None
        return f
    except (TypeError, ValueError):
        return None


def analyze_quality(df: pd.DataFrame) -> dict:
    """
    Analyze data quality and return a report.
    All numeric outputs are JSON-safe (no NaN/Infinity).
    """
    total_rows = len(df)
    total_cols = len(df.columns)
    total_cells = total_rows * total_cols

    missing_values = int(df.isnull().sum().sum())
    duplicate_rows = int(df.duplicated().sum())

    missing_by_column = {
        col: int(df[col].isnull().sum())
        for col in df.columns
        if df[col].isnull().sum() > 0
    }

    column_types = {col: str(dtype) for col, dtype in df.dtypes.items()}

    # Compute quality score with safety
    if total_cells == 0:
        quality_score = 0.0
    else:
        missing_penalty = (missing_values / total_cells) * 100
        duplicate_penalty = (duplicate_rows / max(total_rows, 1)) * 100
        raw_score = max(0.0, 100 - missing_penalty - duplicate_penalty)
        quality_score = _safe_num(round(raw_score, 2))
        if quality_score is None:
            quality_score = 0.0

    return {
        "total_rows": total_rows,
        "total_columns": total_cols,
        "total_cells": total_cells,
        "missing_values": missing_values,
        "missing_by_column": missing_by_column,
        "duplicate_rows": duplicate_rows,
        "column_types": column_types,
        "quality_score": quality_score,
    }


def clean_dataframe(df: pd.DataFrame):
    """
    Robust preprocessing:
    - Drop fully empty columns
    - Remove fully empty rows
    - Drop duplicate rows
    - Auto-parse date columns
    - Strip whitespace from text
    - Fill missing numeric values with median
    - Fill missing categorical values with mode
    """
    actions = []
    original_rows = len(df)
    original_cols = len(df.columns)

    # 1. Drop columns that are 100% empty
    empty_cols = [c for c in df.columns if df[c].isnull().all()]
    if empty_cols:
        df = df.drop(columns=empty_cols)
        actions.append(f"Dropped {len(empty_cols)} empty columns")

    # 2. Remove fully empty rows
    df = df.dropna(how="all")
    if len(df) < original_rows:
        actions.append(f"Removed {original_rows - len(df)} fully empty rows")

    # 3. Drop duplicate rows
    dup_count = df.duplicated().sum()
    if dup_count > 0:
        df = df.drop_duplicates()
        actions.append(f"Removed {int(dup_count)} duplicate rows")

    # 4. Auto-parse date-like columns
    for col in df.columns:
        if df[col].dtype == "object":
            sample = df[col].dropna().astype(str).head(20)
            if len(sample) == 0:
                continue
            try:
                converted = pd.to_datetime(sample, errors="coerce")
                if converted.notna().sum() >= len(sample) * 0.8:
                    df[col] = pd.to_datetime(df[col], errors="coerce")
                    actions.append(f"Converted '{col}' to datetime")
            except Exception:
                pass

    # 5. Strip whitespace from text columns
    text_cols = df.select_dtypes(include=["object"]).columns
    for col in text_cols:
        df[col] = df[col].astype(str).str.strip()
    if len(text_cols) > 0:
        actions.append(f"Stripped whitespace from {len(text_cols)} text columns")

    # 6. Fill missing numeric values with median
    for col in df.select_dtypes(include=[np.number]).columns:
        missing = df[col].isnull().sum()
        if missing > 0:
            median_val = df[col].median()
            if pd.notna(median_val):
                df[col] = df[col].fillna(median_val)
                actions.append(
                    f"Filled {int(missing)} missing values in '{col}' with median ({median_val:.2f})"
                )
            else:
                # Median is also NaN — fill with 0
                df[col] = df[col].fillna(0)
                actions.append(
                    f"Filled {int(missing)} missing values in '{col}' with 0"
                )

    # 7. Fill missing categorical values with mode
    for col in df.select_dtypes(include=["object"]).columns:
        missing = df[col].isnull().sum()
        if missing > 0:
            mode_vals = df[col].mode()
            if len(mode_vals) > 0:
                df[col] = df[col].fillna(mode_vals[0])
                actions.append(
                    f"Filled {int(missing)} missing values in '{col}' with mode"
                )

    # 8. Final safety: replace any remaining NaN/Inf with None-safe values
    for col in df.select_dtypes(include=[np.number]).columns:
        if df[col].isnull().any():
            df[col] = df[col].fillna(0)

    if not actions:
        actions.append("No cleaning actions needed")

    return df, actions