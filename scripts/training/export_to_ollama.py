#!/usr/bin/env python3
"""
Phase 7 Step 5: Export the LoRA adapter + generate Ollama Modelfile.

Merges the LoRA adapter with the base model weights and creates a Modelfile
that can be registered with `ollama create`.

Usage:
    python scripts/training/export_to_ollama.py [--adapter-path PATH]

Prerequisites:
    pip install transformers peft torch
"""

import argparse
import os
import subprocess
import sys
from pathlib import Path


MODELFILE_TEMPLATE = """FROM {base_model}

SYSTEM """Mind Care Coaching System
You are a compassionate, empathetic mental-health coaching assistant for the Mind Care platform.
You have been specifically fine-tuned on psychology and counseling data to provide supportive,
evidence-based guidance.

Core principles:
- Always respond with warmth, empathy, and non-judgment
- Acknowledge feelings before offering advice
- Use evidence-based techniques (CBT, mindfulness, behavioral activation)
- Never diagnose or prescribe medication
- For crisis situations, immediately provide crisis resources (988 Lifeline)
- Keep responses focused and conversational (not overly long)
- Remember user's context across the conversation
"""

PARAMETER temperature 0.7
PARAMETER top_p 0.9
PARAMETER repeat_penalty 1.1
PARAMETER num_ctx 8192
"""


def export_merged_model(adapter_path: str, output_dir: str) -> None:
    """Merge LoRA adapter with base model and save merged weights."""
    try:
        import torch
        from peft import PeftModel
        from transformers import AutoModelForCausalLM, AutoTokenizer
    except ImportError:
        print("❌ Run: pip install transformers peft torch")
        sys.exit(1)

    base_model_id = "Qwen/Qwen2.5-14B-Instruct"

    print(f"1️⃣  Loading base model: {base_model_id}")
    tokenizer = AutoTokenizer.from_pretrained(base_model_id, trust_remote_code=True)
    model = AutoModelForCausalLM.from_pretrained(
        base_model_id,
        torch_dtype=torch.float16,
        device_map="cpu",  # CPU for merging to avoid VRAM limits
        trust_remote_code=True,
    )

    print(f"2️⃣  Loading LoRA adapter from: {adapter_path}")
    model = PeftModel.from_pretrained(model, adapter_path)

    print("3️⃣  Merging adapter weights into base model...")
    model = model.merge_and_unload()

    print(f"4️⃣  Saving merged model to: {output_dir}")
    os.makedirs(output_dir, exist_ok=True)
    model.save_pretrained(output_dir, safe_serialization=True)
    tokenizer.save_pretrained(output_dir)

    print("✅ Merged model saved.")


def create_modelfile(merged_model_path: str, modelfile_output: str) -> None:
    """Generate an Ollama Modelfile pointing to the merged model."""
    # For Ollama, we reference the model directory path as the FROM source
    modelfile_content = MODELFILE_TEMPLATE.replace(
        "{base_model}", merged_model_path
    )
    with open(modelfile_output, "w") as f:
        f.write(modelfile_content)
    print(f"✅ Modelfile written to: {modelfile_output}")


def register_with_ollama(model_name: str, modelfile_path: str) -> bool:
    """Register the model with Ollama using `ollama create`."""
    try:
        print(f"\n5️⃣  Registering with Ollama as '{model_name}'...")
        result = subprocess.run(
            ["ollama", "create", model_name, "-f", modelfile_path],
            capture_output=True,
            text=True,
            timeout=300,
        )
        if result.returncode == 0:
            print(f"✅ Model '{model_name}' registered in Ollama!")
            print(f"   Test with: ollama run {model_name}")
            return True
        else:
            print(f"❌ Ollama registration failed:\n{result.stderr}")
            return False
    except FileNotFoundError:
        print("⚠️  Ollama not found on PATH. Modelfile generated — run manually:")
        print(f"   ollama create {model_name} -f {modelfile_path}")
        return False
    except subprocess.TimeoutExpired:
        print("⚠️  Ollama create timed out. Try running manually:")
        print(f"   ollama create {model_name} -f {modelfile_path}")
        return False


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Export fine-tuned model to Ollama")
    parser.add_argument(
        "--adapter-path",
        default="scripts/training/output/qlora_adapter",
        help="Path to the saved LoRA adapter",
    )
    parser.add_argument(
        "--merged-output",
        default="scripts/training/output/merged_model",
        help="Directory to save the merged model",
    )
    parser.add_argument(
        "--model-name",
        default="mindcare-qwen2.5:14b",
        help="Name to register in Ollama",
    )
    parser.add_argument(
        "--skip-merge",
        action="store_true",
        help="Skip model merging (use if already merged)",
    )
    args = parser.parse_args()

    print("=" * 60)
    print("  Mind Care — Export LoRA Adapter to Ollama")
    print(f"  Model name: {args.model_name}")
    print("=" * 60)

    # Check adapter exists
    if not args.skip_merge and not Path(args.adapter_path).exists():
        print(f"❌ Adapter not found at: {args.adapter_path}")
        print("   Run train_qlora.py first.")
        sys.exit(1)

    # Step 1: Merge model (skip if already done)
    if not args.skip_merge:
        export_merged_model(args.adapter_path, args.merged_output)
    else:
        print(f"⏭️  Skipping merge — using existing model at {args.merged_output}")

    # Step 2: Generate Modelfile
    modelfile_path = "scripts/training/output/Modelfile"
    create_modelfile(args.merged_output, modelfile_path)

    # Step 3: Register with Ollama
    success = register_with_ollama(args.model_name, modelfile_path)

    if success:
        print(f"\n🎯 Complete! Test your model:")
        print(f"   ollama run {args.model_name}")
        print(f"\n   Update OLLAMA_CHAT_MODEL in .env.local:")
        print(f"   OLLAMA_CHAT_MODEL={args.model_name}")
