"""Does Llama pass the rule set before it read dev2 (evals/results/cloudflare-comparison.md)?

Run from the repo root:
    python3 evals/verdict.py --split dev2
    python3 evals/verdict.py --split test    field by field, against both versions of the rules (A4)

Against the local rules on the same listings, Llama's checked answers must have more
right on level, on languages, and on level, role family and languages all right
together, and at most one fewer on role family. Reads the answers files in evals/data/
and writes nothing. Standard library only.
"""

from __future__ import annotations

import argparse
import hashlib
import sys

from compare import FIELDS
from label import FIELD_NAMES, load_jsonl
from score import HERE, LABELS, percent, score

MODEL = "llama-3.3-70b-v3-checked"
RULES = "local-v1"
TOGETHER = ("level", "role_family", "languages_required")

# The test set (A4). Written on 24 Dec 2026, before Llama read it. local-v2 is pull request #21 at 83c2601.
TEST_RULES = ("local-v2", "local-v1")
TEST_COLUMNS = {"local-v1": "Rules, local-v1", "local-v2": "Rules, local-v2", "llama-3.3-70b-v3": "Llama, before the check", MODEL: "Llama, checked", "v3": "Gemini v3 (retired)"}
NOT_READ_BY_RULES = ("stack", "grad_years")
FROZEN = {
    "local-v1": "41095facdc3a34a1e7125940f1f070689288444b62b47e1e1e5916375e3c4328",
    "local-v2": "778db86aaf4f3d3979d87f87112c2223c92a27596700239679199570ad339100",
}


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


def wrong_jobs(labels: list[dict], answers: dict[int, dict]) -> dict[str, set[int]]:
    """The listings each field gets wrong; then all three together, and the two mistakes a visitor notices most."""
    wrong = {field: {job for job, _, _ in entry["misses"]} for field, entry in score(labels, answers).items()}
    wrong["all three"] = set().union(*(wrong[field] for field in TOGETHER))
    senior = {label["job_id"] for label in labels if label["level"] == "other"}
    wrong["shown"] = wrong["level"] & senior
    # A failed read has no level, so the job isn't shown.
    wrong["hidden"] = {job for job in wrong["level"] - senior if answers[job].get("level") in (None, "other")}
    return wrong


def test_tables(labels: list[dict], answers: dict[str, dict[int, dict]]) -> str:
    """Every field for every reader, then Llama's checked answers head to head with each version of the rules."""
    n = len(labels)
    wrong = {name: wrong_jobs(labels, answers[name]) for name in TEST_COLUMNS}
    names = {**FIELD_NAMES, "all three": "Level, role family and languages all right"}
    lines = ["| Field | " + " | ".join(TEST_COLUMNS.values()) + " |", "|---|" + "---|" * len(TEST_COLUMNS)]
    for field in (*FIELDS, "all three"):
        cells = ["not read" if name in TEST_RULES and field in NOT_READ_BY_RULES
                 else f"{percent(n - len(wrong[name][field]), n)} ({n - len(wrong[name][field])})" for name in TEST_COLUMNS]
        lines.append(f"| {names[field]} | " + " | ".join(cells) + " |")
    for key, title in (("hidden", "Early-career jobs wrongly hidden"), ("shown", "Senior or other jobs wrongly shown")):
        lines.append(f"| {title} | " + " | ".join(str(len(wrong[name][key])) for name in TEST_COLUMNS) + " |")
    for rules in TEST_RULES:
        lines += ["", f"| Llama, checked, against {rules} | Only Llama right | Only the rules right | Difference |", "|---|---|---|---|"]
        for field in (*FIELDS, "all three"):
            if field in NOT_READ_BY_RULES:
                continue
            ahead, behind = len(wrong[rules][field] - wrong[MODEL][field]), len(wrong[MODEL][field] - wrong[rules][field])
            lines.append(f"| {names[field]} | {ahead} | {behind} | {ahead - behind:+d} |")
    return "\n".join(lines)


def frozen_answers(name: str) -> bool:
    """`npm run local-eval` rewrites these files whenever the rules change, so check they're the ones named in advance."""
    return hashlib.sha256((HERE / "data" / f"answers-{name}.jsonl").read_bytes()).hexdigest() == FROZEN[name]


def main() -> int:
    parser = argparse.ArgumentParser(description="Apply the pass rule to Llama's checked answers.")
    parser.add_argument("--split", choices=["dev", "dev2", "test"], default="dev2")
    split = parser.parse_args().split
    labels = [label for label in load_jsonl(LABELS) if label.get("split") == split]
    counts, read = {}, {}
    for name in TEST_COLUMNS if split == "test" else (MODEL, RULES):
        file = HERE / "data" / f"answers-{name}.jsonl"
        answers = {answer["job_id"]: answer for answer in load_jsonl(file)} if file.exists() else {}
        missing = [label["job_id"] for label in labels if label["job_id"] not in answers]
        if missing:
            print(f"No verdict: {name} has no answer for {len(missing)} of the {len(labels)} {split} listings.")
            return 1
        counts[name], read[name] = rights(labels, answers), answers
    if split == "test":
        changed = [name for name in TEST_RULES if not frozen_answers(name)]
        if changed:
            print(f"No verdict: answers-{changed[0]}.jsonl isn't the file named before the test was read. Copy it again from ~/job-radar/evals/data/.")
            return 1
        print(test_tables(labels, read) + "\n")
    for rules in TEST_RULES if split == "test" else (RULES,):
        checks = verdict(counts[MODEL], counts[rules])
        for field, passed in checks.items():
            print(f"{field}: {counts[MODEL][field]} against {counts[rules][field]} of {len(labels)}: {'yes' if passed else 'NO'}")
        print(f"{split} against {rules}: {'PASS' if all(checks.values()) else 'FAIL'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
