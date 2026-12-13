"""Collect every number the final report uses from evaluation/results/*/summary.csv (real runs only).

Run:  python scripts/report_numbers.py   ->  docs/report/numbers.json
The report generator (docs/report/make_report.js) reads this file for its tables, so no table value is typed by hand.
"""
import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "evaluation" / "results"
MODELS = {"3b": "qwen2.5-3b-local-cpu", "550b": "nemotron-3-ultra-openrouter-free"}
# the dev trip run of the large model was saved under a shorter folder name
DEV_TRIP = {"3b": "trip-qwen2.5-3b-local-cpu", "550b": "trip-nemotron-openrouter-free"}
METHODS = ["direct", "structured", "planb", "planb_xcheck", "planb_gold"]


def frac(k, n):
    return f"{int(round(k))}/{int(n)}"


def replan(run):
    p = RES / run / "summary.csv"
    if not p.exists():
        return None
    df = pd.read_csv(p).set_index("method")
    out = {}
    for m in df.index:
        r = df.loc[m]
        ok_known = r.get("cost_exact_match(known)")
        out[m] = {"success": frac(r.task_success * r.cases, r.cases),
                  "cost_exact": None if pd.isna(ok_known) else round(float(ok_known), 3),
                  "violations": None if pd.isna(r.get("avg_hard_violations")) else round(float(r.avg_hard_violations), 2),
                  "dropped": None if pd.isna(r.get("avg_dropped_activities", float("nan"))) else round(float(r.avg_dropped_activities), 3),
                  "tokens": round(float(r.avg_tokens)), "latency_s": round(float(r.avg_latency_s), 1),
                  "cases": int(r.cases), "k": int(round(r.task_success * r.cases))}
    return out


def trip(run):
    p = RES / run / "summary.csv"
    if not p.exists():
        return None
    df = pd.read_csv(p)
    out = {}
    for _, r in df.iterrows():
        out.setdefault(r.method, {})[r.type] = {
            "success": frac(r.success * r.cases, r.cases), "k": int(round(r.success * r.cases)), "cases": int(r.cases),
            "extraction_acc": None if pd.isna(r.get("extraction_acc")) else round(float(r.extraction_acc), 2),
            "tokens": round(float(r.avg_tokens)), "latency_s": round(float(r.avg_latency_s), 1)}
    return out


def cost_counts(run):
    """Exact-cost counts over cases with a known cost (k of n), from per_case.csv."""
    p = RES / run / "per_case.csv"
    if not p.exists():
        return None
    df = pd.read_csv(p)
    out = {}
    for m, g in df.groupby("method"):
        known = g[(g.expected_status == "ok") & ~g["cost_hallucinated"].notna()] if "cost_hallucinated" in g else g[g.expected_status == "ok"]
        out[m] = frac(known.cost_correct.fillna(False).astype(bool).sum(), len(known))
    return out


def main():
    N = {"dev": {}, "heldout": {}, "ablation": {}}
    for key, run in MODELS.items():
        N["dev"][key] = {"replan": replan(run), "trip": trip(DEV_TRIP[key]), "cost": cost_counts(run)}
        N["heldout"][key] = {"replan": replan(f"heldout-{run}"), "trip": trip(f"trip-heldout-{run}"),
                             "cost": cost_counts(f"heldout-{run}")}
    N["ablation"]["gold_dev"] = replan("ablations-gold-dev")
    N["ablation"]["gold_heldout_3b"] = replan("heldout-qwen2.5-3b-local-cpu")
    N["ablation"]["gold_heldout_550b"] = replan("heldout-nemotron-3-ultra-openrouter-free")
    for key, model in [("3b", "qwen2.5-3b"), ("550b", "nemotron-3-ultra")]:
        for split in ["dev", "heldout"]:
            N["ablation"][f"llmcost_{key}_{split}"] = cost_counts(f"ablation-llmcost-{model}-{split}")
    out = ROOT / "docs" / "report" / "numbers.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(N, indent=1, ensure_ascii=False))
    print("->", out)


if __name__ == "__main__":
    main()
