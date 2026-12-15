"""Figures for the final report, built only from evaluation/results/*/summary.csv (real runs).

Run:  python scripts/make_report_figures.py
Out:  docs/report/figures/*.png
Palette: validated categorical slots 1-4 (blue, orange, aqua, yellow); every bar carries a value label,
because three of the four colours are below 3:1 contrast on white.
"""
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import pandas as pd  # noqa: E402
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "evaluation" / "results"
OUT = ROOT / "docs" / "report" / "figures"
METHODS = [("direct", "Direct LLM"), ("structured", "LLM + rules"), ("planb", "PlanB"),
           ("planb_gold", "PlanB + correct request")]
COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600"]
INK, MUTED, GRID = "#191919", "#666666", "#e6e6e6"
MODELS = [("qwen2.5-3b-local-cpu", "Qwen2.5-3B (small, CPU)"),
          ("nemotron-3-ultra-openrouter-free", "Nemotron 3 Ultra 550B (large)")]
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 9, "axes.edgecolor": MUTED,
                     "axes.labelcolor": INK, "xtick.color": INK, "ytick.color": MUTED})


# the dev trip run of the large model was saved under a shorter folder name
DEV_TRIP = {"qwen2.5-3b-local-cpu": "trip-qwen2.5-3b-local-cpu",
            "nemotron-3-ultra-openrouter-free": "trip-nemotron-openrouter-free"}


def _replan(run: str) -> dict:
    df = pd.read_csv(RES / run / "summary.csv").set_index("method")
    return {m: (round(df.loc[m, "task_success"] * df.loc[m, "cases"]), int(df.loc[m, "cases"]))
            for m, _ in METHODS if m in df.index}


def _trip(run: str) -> dict:
    df = pd.read_csv(RES / run / "summary.csv")
    out = {}
    for m, _ in METHODS:
        g = df[df.method == m]
        if len(g):
            out[m] = (round((g.success * g.cases).sum()), int(g.cases.sum()))
    return out


def _add(a: dict, b: dict) -> dict:
    return {m: (a[m][0] + b[m][0], a[m][1] + b[m][1]) for m in a if m in b}


def _style(ax):
    ax.spines[["top", "right"]].set_visible(False)
    ax.yaxis.grid(True, color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)


def success_figure():
    groups = []
    for key, label in MODELS:
        dev = _add(_replan(key), _trip(DEV_TRIP[key]))
        held = _add(_replan(f"heldout-{key}"), _trip(f"trip-heldout-{key}"))
        groups.append((label, [("Dev set (23 cases)", dev), ("Held-out set (12 cases)", held)]))
    fig, axes = plt.subplots(1, 2, figsize=(7.2, 2.9), sharey=True)
    w = 0.19
    for ax, (title, sets) in zip(axes, groups):
        for j, (m, name) in enumerate(METHODS):
            xs, ys, labels = [], [], []
            for i, (_, d) in enumerate(sets):
                k, n = d[m]
                xs.append(i + (j - 1.5) * (w + 0.02))
                ys.append(100 * k / n)
                labels.append(f"{k}/{n}")
            bars = ax.bar(xs, ys, width=w, color=COLORS[j], label=name, edgecolor="white", linewidth=1)
            for b, t in zip(bars, labels):
                ax.text(b.get_x() + b.get_width() / 2, b.get_height() + 1.5, t, ha="center", va="bottom",
                        fontsize=6.5, color=INK)
        ax.set_xticks(range(len(sets)), [s for s, _ in sets])
        ax.set_title(title, fontsize=9.5, color=INK, loc="left")
        ax.set_ylim(0, 112)
        _style(ax)
    axes[0].set_ylabel("Cases solved (%)")
    fig.legend(*axes[0].get_legend_handles_labels(), loc="lower center", ncol=4, frameon=False, fontsize=8)
    fig.tight_layout(rect=(0, 0.08, 1, 1))
    fig.savefig(OUT / "fig2_success.png", dpi=220)
    plt.close(fig)


def cost_figure():
    """Small model only: average tokens per request and average seconds per request, two separate charts."""
    rows = []
    for name, run, kind in [("Replanning", "qwen2.5-3b-local-cpu", "replan"),
                            ("Trip setup", "trip-qwen2.5-3b-local-cpu", "setup"),
                            ("Chat edits", "trip-qwen2.5-3b-local-cpu", "edit")]:
        df = pd.read_csv(RES / run / "summary.csv")
        if kind != "replan":
            df = df[df.type == kind]
        tok = "avg_tokens"
        lat = "avg_latency_s"
        for m, label in METHODS[:3]:
            r = df[df.method == m].iloc[0]
            rows.append((name, label, r[tok], r[lat]))
    d = pd.DataFrame(rows, columns=["task", "method", "tokens", "seconds"])
    fig, axes = plt.subplots(1, 2, figsize=(7.2, 2.6))
    tasks = list(dict.fromkeys(d.task))
    w = 0.25
    for ax, col, ylab, fmt in [(axes[0], "tokens", "Tokens per request", lambda v: f"{v / 1000:.1f}k"),
                               (axes[1], "seconds", "Seconds per request (CPU)", lambda v: f"{v:.0f}")]:
        for j, (_, label) in enumerate(METHODS[:3]):
            vals = [d[(d.task == t) & (d.method == label)][col].iloc[0] for t in tasks]
            xs = [i + (j - 1) * (w + 0.02) for i in range(len(tasks))]
            bars = ax.bar(xs, vals, width=w, color=COLORS[j], label=label, edgecolor="white", linewidth=1)
            for b, v in zip(bars, vals):
                ax.text(b.get_x() + b.get_width() / 2, b.get_height(), fmt(v), ha="center", va="bottom",
                        fontsize=6.5, color=INK)
        ax.set_xticks(range(len(tasks)), tasks)
        ax.set_ylabel(ylab)
        _style(ax)
    fig.legend(*axes[0].get_legend_handles_labels(), loc="lower center", ncol=3, frameon=False, fontsize=8)
    fig.tight_layout(rect=(0, 0.09, 1, 1))
    fig.savefig(OUT / "fig3_small_model_cost.png", dpi=220)
    plt.close(fig)


def architecture_figure():
    fig, ax = plt.subplots(figsize=(7.2, 2.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 36)
    ax.axis("off")
    roles = {"USER": "#191919", "LLM": "#f47230", "CODE": "#257de0"}
    top = [("USER", "Traveller request\n(natural language)"), ("LLM", "Read the request\n(checked JSON)"),
           ("CODE", "Plan / repair\n(only affected parts)"), ("CODE", "Check hard rules\n(hours, travel, locks)")]
    bottom = [("USER", "Approve or reject"), ("LLM", "Explain the result\n(amounts checked)"),
              ("CODE", "Cost engine\n(unknown ≠ 0)"), ("CODE", "Affected bookings")]
    xs = [2, 27, 52, 77]
    for row, y in [(top, 21), (bottom, 3)]:
        for (role, text), x in zip(row, xs):
            ax.add_patch(FancyBboxPatch((x, y), 21, 11, boxstyle="round,pad=0.2,rounding_size=1.2",
                                        linewidth=1.6, edgecolor=roles[role], facecolor="white"))
            ax.text(x + 1.2, y + 9.2, role, fontsize=7, fontweight="bold", color=roles[role], va="center")
            ax.text(x + 10.5, y + 4.3, text, fontsize=7.4, color=INK, ha="center", va="center")

    def arrow(x0, y0, x1, y1):
        ax.add_patch(FancyArrowPatch((x0, y0), (x1, y1), arrowstyle="-|>", mutation_scale=9, color=MUTED, lw=1.1))
    for a, b in [(0, 1), (1, 2), (2, 3)]:
        arrow(xs[a] + 21.4, 26.5, xs[b] - 0.4, 26.5)
    arrow(87.5, 20.6, 87.5, 14.4)
    for a, b in [(3, 2), (2, 1), (1, 0)]:
        arrow(xs[a] - 0.4, 8.5, xs[b] + 21.4, 8.5)
    fig.savefig(OUT / "fig1_architecture.png", dpi=220, bbox_inches="tight")
    plt.close(fig)


def ablation_figure():
    df = pd.read_csv(RES / "ablations-gold-dev" / "summary.csv").set_index("method")
    names = [("planb_gold", "Full PlanB"), ("planb_gold_novalid", "A1: no validator"),
             ("planb_gold_norepair", "A2: no local repair")]
    fig, axes = plt.subplots(1, 2, figsize=(7.2, 2.3))
    for ax, col, ylab, scale, fmt in [
            (axes[0], "task_success", "Cases solved (of 10)", 10, lambda v: f"{v:.0f}/10"),
            (axes[1], "avg_dropped_activities", "Activities deleted (total, 8 cases)", 8, lambda v: f"{v:.0f}")]:
        vals = [df.loc[m, col] * scale for m, _ in names]
        bars = ax.bar(range(3), vals, width=0.55, color=COLORS[2], edgecolor="white")
        for b, v in zip(bars, vals):
            ax.text(b.get_x() + b.get_width() / 2, b.get_height(), fmt(v), ha="center", va="bottom", fontsize=7.5)
        ax.set_xticks(range(3), [n for _, n in names], fontsize=8)
        ax.set_ylabel(ylab)
        _style(ax)
    fig.tight_layout()
    fig.savefig(OUT / "fig4_ablation.png", dpi=220)
    plt.close(fig)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    architecture_figure()
    cost_figure()
    ablation_figure()
    if (RES / "heldout-nemotron-3-ultra-openrouter-free").exists() and (RES / "heldout-qwen2.5-3b-local-cpu").exists():
        success_figure()
    print("figures ->", OUT)
