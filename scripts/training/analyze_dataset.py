#!/usr/bin/env python3
"""
Phase 7 Step 1: Analyze the jkhedri/psychology-dataset from HuggingFace.
Produces a quality report covering row count, schema, response length stats,
topic distribution, and safety flags.

Usage:
    pip install datasets pandas matplotlib
    python scripts/training/analyze_dataset.py
"""

import json
import os
from collections import Counter

import pandas as pd


def load_dataset() -> pd.DataFrame:
    """Load the psychology dataset from HuggingFace."""
    try:
        from datasets import load_dataset as hf_load
        dataset = hf_load("jkhedri/psychology-dataset", split="train")
        df = dataset.to_pandas()
        print(f"✅ Loaded {len(df)} rows from jkhedri/psychology-dataset")
        return df
    except ImportError:
        print("❌ 'datasets' not installed. Run: pip install datasets")
        raise
    except Exception as e:
        print(f"❌ Failed to load dataset: {e}")
        raise


def analyze_schema(df: pd.DataFrame) -> dict:
    """Analyze the dataset schema and column types."""
    print("\n📊 Schema Analysis:")
    schema = {}
    for col in df.columns:
        dtype = str(df[col].dtype)
        non_null = df[col].notna().sum()
        pct = (non_null / len(df)) * 100
        schema[col] = {"dtype": dtype, "non_null": int(non_null), "completeness_pct": round(pct, 2)}
        print(f"  {col}: {dtype} — {pct:.1f}% complete ({non_null} values)")
    return schema


def analyze_text_columns(df: pd.DataFrame) -> dict:
    """Compute text length statistics for string columns."""
    print("\n📏 Text Length Statistics:")
    stats = {}
    for col in df.select_dtypes(include="object").columns:
        lengths = df[col].dropna().str.len()
        col_stats = {
            "mean": round(lengths.mean(), 1),
            "median": round(lengths.median(), 1),
            "min": int(lengths.min()),
            "max": int(lengths.max()),
            "p95": round(lengths.quantile(0.95), 1),
        }
        stats[col] = col_stats
        print(f"  {col}: mean={col_stats['mean']}, median={col_stats['median']}, max={col_stats['max']}")
    return stats


def detect_safety_flags(df: pd.DataFrame) -> dict:
    """Detect potentially harmful content patterns."""
    print("\n🚨 Safety Flag Detection:")
    HARM_PATTERNS = [
        "kill yourself", "suicide method", "how to die", "self harm",
        "overdose on", "cut myself", "end my life", "harmful to",
    ]
    flagged = {}
    text_cols = df.select_dtypes(include="object").columns.tolist()

    for col in text_cols:
        col_flags = []
        for pattern in HARM_PATTERNS:
            matches = df[col].dropna().str.lower().str.contains(pattern, regex=False)
            count = matches.sum()
            if count > 0:
                col_flags.append({"pattern": pattern, "count": int(count)})
        if col_flags:
            flagged[col] = col_flags
            print(f"  ⚠️  {col}: {sum(f['count'] for f in col_flags)} flagged rows")
        else:
            print(f"  ✅ {col}: No harmful patterns detected")

    return flagged


def analyze_topics(df: pd.DataFrame, topic_col: str = None) -> dict:
    """Analyze topic distribution if a topic/category column exists."""
    print("\n🏷️  Topic Analysis:")
    if topic_col and topic_col in df.columns:
        counts = df[topic_col].value_counts()
        print(f"  {len(counts)} unique topics found")
        top_10 = counts.head(10).to_dict()
        for topic, count in top_10.items():
            print(f"    {topic}: {count} examples")
        return {"topic_column": topic_col, "total_topics": len(counts), "top_10": top_10}

    # Try to auto-detect topic-like columns
    possible = [c for c in df.columns if any(k in c.lower() for k in ["topic", "category", "type", "label"])]
    if possible:
        col = possible[0]
        counts = df[col].value_counts()
        print(f"  Auto-detected topic column '{col}' with {len(counts)} categories")
        return {"topic_column": col, "total_topics": len(counts), "top_10": counts.head(10).to_dict()}

    print("  No topic column found — analyzing first 3 text samples:")
    text_col = df.select_dtypes(include="object").columns[0]
    for i, row in df.head(3).iterrows():
        print(f"  [{i}] {str(row[text_col])[:120]}...")
    return {"topic_column": None}


def generate_report(df: pd.DataFrame) -> dict:
    """Generate a complete quality report."""
    print("=" * 60)
    print("  Mind Care — Dataset Quality Report")
    print("  Dataset: jkhedri/psychology-dataset")
    print("=" * 60)

    report = {
        "total_rows": len(df),
        "total_columns": len(df.columns),
        "columns": list(df.columns),
        "schema": analyze_schema(df),
        "text_stats": analyze_text_columns(df),
        "safety_flags": detect_safety_flags(df),
        "topics": analyze_topics(df),
        "duplicates": int(df.duplicated().sum()),
        "missing_any": int(df.isnull().any(axis=1).sum()),
    }

    print(f"\n📋 Summary:")
    print(f"  Total rows: {report['total_rows']}")
    print(f"  Duplicate rows: {report['duplicates']}")
    print(f"  Rows with any missing values: {report['missing_any']}")

    # Save report
    os.makedirs("scripts/training/output", exist_ok=True)
    with open("scripts/training/output/dataset_report.json", "w") as f:
        json.dump(report, f, indent=2, default=str)
    print("\n✅ Report saved to scripts/training/output/dataset_report.json")

    return report


if __name__ == "__main__":
    df = load_dataset()
    generate_report(df)
