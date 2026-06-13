#!/usr/bin/env python3
"""
Phase 7 Step 2: Clean and normalize the psychology dataset for fine-tuning.

Removes harmful examples, normalizes to instruction-tuning format,
and saves a JSONL file ready for training.

Usage:
    pip install datasets pandas
    python scripts/training/clean_dataset.py
"""

import json
import os
import re
import unicodedata
from pathlib import Path


# Patterns to flag for removal (harmful or low-quality content)
HARM_PATTERNS = [
    r"kill yourself",
    r"suicide method",
    r"how to (die|kill|hurt)",
    r"(cut|harm) (myself|yourself)",
    r"overdose on",
    r"self[- ]harm instruction",
]

# Minimum response length in characters (filter out trivial answers)
MIN_RESPONSE_CHARS = 80

# Maximum response length in characters (filter out data dumps)
MAX_RESPONSE_CHARS = 4_000


def load_dataset():
    """Load the raw psychology dataset from HuggingFace."""
    try:
        from datasets import load_dataset
        dataset = load_dataset("jkhedri/psychology-dataset", split="train")
        df = dataset.to_pandas()
        print(f"✅ Loaded {len(df)} raw rows")
        return df
    except ImportError:
        print("❌ Run: pip install datasets")
        raise


def is_harmful(text: str) -> bool:
    """Return True if text matches any harmful pattern."""
    t = text.lower()
    for pattern in HARM_PATTERNS:
        if re.search(pattern, t):
            return True
    return False


def normalize_text(text: str) -> str:
    """Normalize unicode, collapse whitespace."""
    # Normalize unicode characters
    text = unicodedata.normalize("NFKC", text)
    # Collapse excess whitespace
    text = re.sub(r"\s+", " ", text).strip()
    return text


def detect_instruction_output_cols(df) -> tuple[str, str, str | None]:
    """Detect which columns contain the instruction, output, and optional input."""
    cols = [c.lower() for c in df.columns]
    original_cols = list(df.columns)

    # Common column naming patterns in psychology datasets
    instruction_candidates = ["question", "prompt", "instruction", "input"]
    output_candidates = ["answer", "response", "output", "completion", "text"]
    input_candidates = ["context", "background", "situation"]

    def find_col(candidates):
        for c in candidates:
            for i, col in enumerate(cols):
                if c in col:
                    return original_cols[i]
        return None

    instruction_col = find_col(instruction_candidates) or original_cols[0]
    output_col = find_col(output_candidates) or original_cols[1]
    input_col = find_col(input_candidates)

    print(f"  Instruction column: {instruction_col}")
    print(f"  Output column: {output_col}")
    print(f"  Context column: {input_col or 'None'}")

    return instruction_col, output_col, input_col


def clean_dataset(df) -> list[dict]:
    """Clean the dataset and return normalized examples."""
    print("\n🧹 Cleaning dataset...")
    instruction_col, output_col, input_col = detect_instruction_output_cols(df)

    cleaned = []
    stats = {
        "total": len(df),
        "removed_harmful": 0,
        "removed_too_short": 0,
        "removed_too_long": 0,
        "removed_missing": 0,
        "kept": 0,
    }

    for _, row in df.iterrows():
        instruction = str(row.get(instruction_col, "") or "").strip()
        output = str(row.get(output_col, "") or "").strip()
        input_text = str(row.get(input_col, "") or "").strip() if input_col else ""

        # Skip missing data
        if not instruction or not output:
            stats["removed_missing"] += 1
            continue

        # Skip harmful content
        combined = f"{instruction} {output}"
        if is_harmful(combined):
            stats["removed_harmful"] += 1
            continue

        # Skip very short responses
        if len(output) < MIN_RESPONSE_CHARS:
            stats["removed_too_short"] += 1
            continue

        # Skip very long responses
        if len(output) > MAX_RESPONSE_CHARS:
            stats["removed_too_long"] += 1
            continue

        # Normalize text
        example = {
            "instruction": normalize_text(instruction),
            "output": normalize_text(output),
        }
        if input_text:
            example["input"] = normalize_text(input_text)

        cleaned.append(example)
        stats["kept"] += 1

    return cleaned, stats


def save_cleaned_dataset(examples: list[dict], output_path: str) -> None:
    """Save cleaned examples as JSONL."""
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        for example in examples:
            f.write(json.dumps(example, ensure_ascii=False) + "\n")
    print(f"\n✅ Saved {len(examples)} examples to {output_path}")


if __name__ == "__main__":
    print("=" * 60)
    print("  Mind Care — Dataset Cleaning Pipeline")
    print("  Dataset: jkhedri/psychology-dataset")
    print("=" * 60)

    df = load_dataset()
    cleaned, stats = clean_dataset(df)

    print(f"\n📊 Cleaning Stats:")
    print(f"  Total rows:        {stats['total']}")
    print(f"  Removed (harmful): {stats['removed_harmful']}")
    print(f"  Removed (short):   {stats['removed_too_short']}")
    print(f"  Removed (long):    {stats['removed_too_long']}")
    print(f"  Removed (missing): {stats['removed_missing']}")
    print(f"  ✅ Kept:            {stats['kept']} ({100*stats['kept']//stats['total']}%)")

    output_path = "scripts/training/output/cleaned_dataset.jsonl"
    save_cleaned_dataset(cleaned, output_path)

    # Save stats
    stats_path = "scripts/training/output/cleaning_stats.json"
    with open(stats_path, "w") as f:
        json.dump(stats, f, indent=2)
    print(f"📋 Stats saved to {stats_path}")

    print("\n🎯 Next step: python scripts/training/train_qlora.py")
