"""Does Llama pass the rule set before it read dev2 (evals/results/cloudflare-comparison.md)?

Run from the repo root:
    python3 evals/verdict.py --split dev2

Against the local rules on the same listings, Llama's checked answers must have more
right on level, on languages, and on level, role family and languages all right
together, and at most one fewer on role family. Reads the answers files in evals/data/
and writes nothing. Standard library only.
"""

from __future__ import annotations

import argparse
import sys

from label import load_jsonl
from score import HERE, LABELS, score

MODEL = "llama-3.3-70b-v3-checked"
RULES = "local-v1"
TOGETHER = ("level", "role_family", "languages_required")


def rights(labels: list[dict], answers: dict[int, dict]) -> dict[str, int]:
    """Listings right per field the rule looks at, and with all three right."""
    result = score(labels, answers)
    wrong = {job for field in TOGETHER for job, _, _ in result[field]["misses"]}
    return {**{field: result[field]["correct"] for field in TOGETHER}, "all three": len(labels) - len(wrong)}


def verdict(model: dict[str, int], rules: dict[str, int]) -> dict[str, bool]:
    """The pass rule, one line per condition."""
    return {
        "level": model["level"] > rules["level"],
        "languages_required": model["languages_required"] > rules["languages_required"],
        "all three": model["all three"] > rules["all three"],
        "role_family": model["role_family"] >= rules["role_family"] - 1,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Apply the pass rule to Llama's checked answers.")
    parser.add_argument("--split", choices=["dev", "dev2"], default="dev2")
    split = parser.parse_args().split
    labels = [label for label in load_jsonl(LABELS) if label.get("split") == split]
    counts = {}
    for name in (MODEL, RULES):
        file = HERE / "data" / f"answers-{name}.jsonl"
        answers = {answer["job_id"]: answer for answer in load_jsonl(file)} if file.exists() else {}
        missing = [label["job_id"] for label in labels if label["job_id"] not in answers]
        if missing:
            print(f"No verdict: {name} has no answer for {len(missing)} of the {len(labels)} {split} listings.")
            return 1
        counts[name] = rights(labels, answers)
    checks = verdict(counts[MODEL], counts[RULES])
    for field, passed in checks.items():
        print(f"{field}: {counts[MODEL][field]} against {counts[RULES][field]} of {len(labels)}: {'yes' if passed else 'NO'}")
    print(f"{split}: {'PASS' if all(checks.values()) else 'FAIL'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
