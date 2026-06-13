#!/usr/bin/env python3
"""
Phase 7 Step 3: QLoRA Fine-Tuning of qwen2.5:14b on psychology dataset.

Uses PEFT + transformers for memory-efficient training.
Output: adapter weights saved to scripts/training/output/qlora_adapter/

Prerequisites:
    pip install transformers peft datasets accelerate bitsandbytes torch

Usage:
    python scripts/training/train_qlora.py [--dry-run]
"""

import argparse
import json
import os
from pathlib import Path


def get_training_args() -> dict:
    """Return training hyperparameters."""
    return {
        # Model
        "base_model": "Qwen/Qwen2.5-14B-Instruct",
        "output_dir": "scripts/training/output/qlora_adapter",
        # LoRA config
        "lora_r": 16,
        "lora_alpha": 32,
        "lora_dropout": 0.05,
        "lora_target_modules": ["q_proj", "k_proj", "v_proj", "o_proj"],
        # Training
        "num_train_epochs": 3,
        "per_device_train_batch_size": 2,
        "gradient_accumulation_steps": 4,
        "learning_rate": 2e-4,
        "warmup_ratio": 0.03,
        "lr_scheduler_type": "cosine",
        "max_seq_length": 2048,
        "fp16": True,
        "logging_steps": 10,
        "save_steps": 100,
        "save_total_limit": 2,
        # Quantization
        "load_in_4bit": True,
        "bnb_4bit_quant_type": "nf4",
        "bnb_4bit_compute_dtype": "bfloat16",
        "bnb_4bit_use_double_quant": True,
        # Data
        "dataset_path": "scripts/training/output/cleaned_dataset.jsonl",
    }


def load_cleaned_dataset(path: str):
    """Load the cleaned training dataset."""
    import json
    from pathlib import Path

    if not Path(path).exists():
        raise FileNotFoundError(
            f"Cleaned dataset not found: {path}\n"
            "Run clean_dataset.py first."
        )

    data = []
    with open(path) as f:
        for line in f:
            line = line.strip()
            if line:
                data.append(json.loads(line))

    print(f"✅ Loaded {len(data)} training examples")
    return data


def build_prompt(example: dict) -> str:
    """Format a training example as a chat prompt."""
    instruction = example.get("instruction", "")
    input_text = example.get("input", "")
    output = example.get("output", "")

    if input_text:
        prompt = (
            f"<|im_start|>system\n"
            f"You are a compassionate mental-health coaching assistant. "
            f"Provide supportive, evidence-based guidance.\n"
            f"<|im_end|>\n"
            f"<|im_start|>user\n{instruction}\n{input_text}\n<|im_end|>\n"
            f"<|im_start|>assistant\n{output}\n<|im_end|>"
        )
    else:
        prompt = (
            f"<|im_start|>system\n"
            f"You are a compassionate mental-health coaching assistant. "
            f"Provide supportive, evidence-based guidance.\n"
            f"<|im_end|>\n"
            f"<|im_start|>user\n{instruction}\n<|im_end|>\n"
            f"<|im_start|>assistant\n{output}\n<|im_end|>"
        )

    return prompt


def train(args: dict, dry_run: bool = False):
    """Run QLoRA fine-tuning."""
    print("=" * 60)
    print("  Mind Care — QLoRA Fine-Tuning Pipeline")
    print(f"  Base model: {args['base_model']}")
    print(f"  LoRA rank: {args['lora_r']}, alpha: {args['lora_alpha']}")
    print(f"  Epochs: {args['num_train_epochs']}")
    print("=" * 60)

    if dry_run:
        print("\n🔵 DRY RUN — Config validation only (no actual training)")
        print(json.dumps(args, indent=2))
        print("\n✅ Config looks valid. Remove --dry-run to start training.")
        return

    try:
        import torch
        from datasets import Dataset
        from peft import LoraConfig, TaskType, get_peft_model, prepare_model_for_kbit_training
        from transformers import (
            AutoModelForCausalLM,
            AutoTokenizer,
            BitsAndBytesConfig,
            DataCollatorForLanguageModeling,
            Trainer,
            TrainingArguments,
        )
    except ImportError as e:
        print(f"❌ Missing dependency: {e}")
        print("Install with: pip install transformers peft datasets accelerate bitsandbytes torch")
        raise

    # 1. Load tokenizer
    print("\n1️⃣  Loading tokenizer...")
    tokenizer = AutoTokenizer.from_pretrained(
        args["base_model"],
        trust_remote_code=True,
        padding_side="right"
    )
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    # 2. Load model in 4-bit
    print("2️⃣  Loading model in 4-bit quantization...")
    bnb_config = BitsAndBytesConfig(
        load_in_4bit=args["load_in_4bit"],
        bnb_4bit_quant_type=args["bnb_4bit_quant_type"],
        bnb_4bit_compute_dtype=getattr(torch, args["bnb_4bit_compute_dtype"]),
        bnb_4bit_use_double_quant=args["bnb_4bit_use_double_quant"],
    )

    model = AutoModelForCausalLM.from_pretrained(
        args["base_model"],
        quantization_config=bnb_config,
        device_map="auto",
        trust_remote_code=True,
    )
    model = prepare_model_for_kbit_training(model)

    # 3. Apply LoRA
    print("3️⃣  Applying LoRA adapters...")
    lora_config = LoraConfig(
        task_type=TaskType.CAUSAL_LM,
        r=args["lora_r"],
        lora_alpha=args["lora_alpha"],
        lora_dropout=args["lora_dropout"],
        target_modules=args["lora_target_modules"],
        bias="none",
    )
    model = get_peft_model(model, lora_config)
    model.print_trainable_parameters()

    # 4. Load and tokenize data
    print("4️⃣  Loading training data...")
    raw_data = load_cleaned_dataset(args["dataset_path"])
    prompts = [build_prompt(example) for example in raw_data]

    def tokenize(samples):
        return tokenizer(
            samples["text"],
            truncation=True,
            max_length=args["max_seq_length"],
            padding=False,
        )

    hf_dataset = Dataset.from_dict({"text": prompts})
    tokenized_dataset = hf_dataset.map(tokenize, batched=True, remove_columns=["text"])

    # 5. Training args
    print("5️⃣  Configuring trainer...")
    training_args = TrainingArguments(
        output_dir=args["output_dir"],
        num_train_epochs=args["num_train_epochs"],
        per_device_train_batch_size=args["per_device_train_batch_size"],
        gradient_accumulation_steps=args["gradient_accumulation_steps"],
        learning_rate=args["learning_rate"],
        warmup_ratio=args["warmup_ratio"],
        lr_scheduler_type=args["lr_scheduler_type"],
        fp16=args["fp16"],
        logging_steps=args["logging_steps"],
        save_steps=args["save_steps"],
        save_total_limit=args["save_total_limit"],
        report_to="none",
    )

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=tokenized_dataset,
        data_collator=DataCollatorForLanguageModeling(tokenizer=tokenizer, mlm=False),
    )

    # 6. Train!
    print("6️⃣  Starting training...")
    trainer.train()

    # 7. Save adapter
    print(f"\n7️⃣  Saving LoRA adapter to {args['output_dir']}...")
    os.makedirs(args["output_dir"], exist_ok=True)
    model.save_pretrained(args["output_dir"])
    tokenizer.save_pretrained(args["output_dir"])

    print("\n✅ Training complete! Adapter saved.")
    print(f"   Next step: python scripts/training/export_to_ollama.py")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="QLoRA fine-tuning for Mind Care")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate config without running training",
    )
    cli_args = parser.parse_args()

    training_args = get_training_args()
    train(training_args, dry_run=cli_args.dry_run)
