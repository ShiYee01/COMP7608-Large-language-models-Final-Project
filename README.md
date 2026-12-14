# PlanB — AI Travel Copilot

*Constraint-aware itinerary replanning and booking cost impact analysis* · COMP7608 final project (individual)

When something changes during a trip (rain, a closed venue, a train delay, extending or shortening the trip),
a plain LLM tends to rewrite the whole plan, break time/opening-hour constraints, miss linked bookings, and
guess fees. PlanB splits the job:

- **LLM** — understands the request (natural language → structured event) and explains the result.
- **Deterministic Python** — validates hard constraints, repairs only the affected part of the plan, finds
  affected bookings, and computes incremental cost from the user's own booking rules (unknown ≠ 0).
- **User** — approves or rejects. Approval only updates PlanB's itinerary; it never changes real bookings.

```
request ─► LLM parser ─► DisruptionEvent ─► impact analysis ─► local repair (beam search)
                                                  │                     │
                                                  ▼                     ▼
                                     booking dependency ◄── constraint validator
                                                  │
                                                  ▼
                              cost engine (integer fen, unknown-aware) ─► ranked proposals
                                                  │
                                    LLM explanation (amounts guarded) ─► user approve / reject
```

## Quick start

```bash
pip install -r requirements.txt
python -m pytest -q                      # 69 unit tests, no LLM needed
streamlit run app/streamlit_app.py       # demo UI (works without an API key: mock mode)
python evaluation/run_eval.py --mock     # evaluation pipeline test (mock, NOT real results)
```

To use a real (free / open) model, copy `.env.example` to `.env` and set `LLM_BASE_URL`, `LLM_MODEL`,
`LLM_API_KEY` (Groq, OpenRouter `:free`, SiliconFlow, or a local Ollama / llama.cpp server). Then:

```bash
python evaluation/run_eval.py --run-name my-model
```

Results go to `evaluation/results/<run-name>/` (`summary.md`, `summary.csv`, `per_case.csv`, `summary.png`,
`raw_outputs.jsonl`). LLM replies are cached in `.cache/llm/`, so re-runs are free and reproducible.

## What is implemented

| Area | Module | Status |
|---|---|---|
| Data models (Trip, Activity, Place, Booking, Policy, Quote, Event, Proposal …) | `planb/models.py` | ✅ |
| Tokyo demo data: 24 places, 274-pair travel matrix, 3-day trip, 5 bookings | `data/`, `scripts/` | ✅ simulated |
| Constraint validator: overlap, travel time, opening hours, closures, weather/delay windows, locks, trip window, budget; valid / invalid / unknown | `planb/validator.py` | ✅ |
| Booking impact: unaffected / change_required / potentially_affected / unknown | `planb/booking_impact.py` | ✅ |
| Cost engine: change fee + fare difference, hotel extension, early check-out, cancellation & provider refunds, unknown components, forfeited (non-cash) loss | `planb/cost_engine.py` | ✅ |
| Local repair: Keep / Shift / cascade shift / Move-day / Replace / Remove, beam search, ranking | `planb/repair.py` | ✅ |
| Event types: weather, place closed, transport delay, trip extension, trip shortening, reservation change | `planb/events.py` | ✅ |
| Preview → Approve → Commit with revision check and history | `planb/store.py` | ✅ |
| LLM adapter (OpenAI-compatible, cache, mock), request parser with schema validation + retry + rule fallback | `planb/llm.py`, `planb/parser.py` | ✅ |
| Agent orchestrator with backend state machine and amount-guarded explanations | `planb/agent.py` | ✅ |
| Conversational trip setup: one paragraph (dates, must-see / avoid places, preferences such as "quiet" or "anime", bookings stated in words) → read-back → one-sentence corrections → daily plan with stated bookings locked | `planb/trip_request.py`, `planb/planner.py` (`plan_trip`) | ✅ evaluated (below) |
| Extended place catalogue for the app: 47 places incl. anime / quiet tags (the evaluation keeps the 24-place base catalogue) | `data/*_extended.json` | ✅ simulated |
| Streamlit demo: timeline, map, manual edits, event presets, chat, diff, booking impact, cost breakdown, approve/reject, history | `app/streamlit_app.py` | ✅ |
| Baselines A (direct LLM) and B (constraint-prompted LLM), metrics, 10 pilot scenarios | `evaluation/` | ✅ |
| Chat edits: "I don't want to go to X" (2 replacements + keep free), "recommend an anime place" (fits a free slot, or swaps one of PlanB's own suggestions), "lunch on the 12th at Tsukiji" (restaurants outside the catalogue: travel estimated from the stated area, or unknown), skip a meal, "I prefer quiet places" (remembered) | `planb/edits.py` | ✅ evaluated (below) |
| Free lunch and dinner slots every day ("eat nearby"); booked meals replace them | `planb/planner.py` | ✅ |
| Evaluation of trip setup and chat edits: 13 reviewed pilot scenarios, LLM baselines, scorer fairness tests; run with both models | `evaluation/trip_eval.py`, `evaluation/trip_scenarios/` | ✅ |
| 40-scenario test set, ablations, React front end | — | planned |

## Evaluation

Methods (same model, temperature 0, same facts and output schema):

- **direct** — Baseline A: the LLM edits the itinerary and computes the cost itself.
- **structured** — Baseline B: same, plus explicit constraint rules, cost rules and a step-by-step checklist.
- **planb** — LLM parses the request; the deterministic engine does the rest.
- **planb_gold** — PlanB with the gold structured event (isolates parsing errors).

Every output is judged by the same validator. Metrics: task success, feasibility, hard violations,
plan preservation, booking-impact P/R/F1, cost exact match (±¥1), unknown-cost handling, infeasible detection,
latency, tokens, LLM calls. Scenario ground truth is written by hand in `scripts/build_scenarios.py` (not produced
by the engine) — see `docs/evaluation_protocol.md`.

Only report numbers from real runs. The `--mock` run is a pipeline test.

### Preliminary results: pilot set, two free open-weights models

These are real numbers. Each run's directory has `summary.md`, `per_case.csv`, `raw_outputs.jsonl` and a
`NOTES.md` with the analysis. `evaluation/results/model_comparison.png` puts the two runs side by side
(`python scripts/compare_runs.py`).

| method | Qwen2.5-3B (local CPU): success | cost exact | Nemotron 3 Ultra 550B-A55B (OpenRouter free): success | cost exact | tokens (Nemotron) |
|---|---|---|---|---|---|
| direct | 2/10 | 0/7 | 6/10 | 3/7 | 14.3k |
| structured | 1/10 | 0/7 | 8/10 | 6/7 | 15.0k |
| planb | 8/10 | 6/7 | 10/10 | 7/7 | 2.7k |
| planb_gold | 10/10 | 7/7 | 10/10 | 7/7 | 0 |

How to read this:
- **Small model.** The baselines fail almost everywhere. They break locks and constraints and never compute a
  cost. Both PlanB failures are request-parsing errors.
- **Large model.** The baselines produce feasible plans with correct booking sets. Their remaining errors are
  about money: they forget the ¥200 change fee (3 of 4 outputs where it applied) or say "unknown" when the
  cost is ¥0.
- **PlanB does not depend on model size** once the request is parsed correctly. It also uses about 5× fewer tokens.

The pilot set is 10 hand-written development scenarios, so these numbers are preliminary.

### New features: trip setup by conversation and chat edits (13 pilot scenarios, both models)

Real runs: `evaluation/results/trip-nemotron-openrouter-free/` and `evaluation/results/trip-qwen2.5-3b-local-cpu/`
(`python evaluation/trip_eval.py`). The scenarios were reviewed before any model was run; each run's `NOTES.md`
lists every post-hoc change (scorer fixes in favour of the baselines, a longer client timeout for the slow local
model, and one planner bug found by the 3B run, fixed and re-scored with no success count changing).

| method | setup success (8): 3B | 550B | edit success (5): 3B | 550B | tokens setup / edit (550B) | latency setup / edit (550B) |
|---|---|---|---|---|---|---|
| direct | 0/8 | 4/8 | 0/5 | 4/5 | 25.6k / 27.4k | 47 s / 54 s |
| structured | 0/8 | 8/8 | 0/5 | 5/5 | 29.2k / 28.4k | 118 s / 81 s |
| planb | 2/8 | 8/8 | 4/5 | 5/5 | 4.6k / 3.5k | 14 s / 6 s |
| planb_gold | 8/8 | 8/8 | 5/5 | 5/5 | 0 | <0.1 s |

How to read this:
- **Strong model:** a rule-heavy prompt matches PlanB's correctness on the new features. Without the rules, half
  of the setup plans fail (opening hours, travel time, over-asking). PlanB uses about 6–8× fewer tokens.
- **Small model:** both baselines solve 0 of 13 cases. Their plans are fragments that drop flights and break
  opening hours, and the rules do not help.
  - PlanB's edits hold up (4/5), but setup drops to 2/8.
  - Every PlanB failure is a misread request, most often a missed departure flight. With the correct request the
    planner gets 8/8 and the edit engine 5/5.
  - This is why the app reads the request back to the traveller for a one-sentence correction before planning.

### Held-out set (12 new cases) and ablations

The held-out set (`evaluation/scenarios_heldout/`, `evaluation/trip_scenarios_heldout/`, built by
`scripts/build_heldout_scenarios.py`) has 4 replanning cases, 4 trip setups and 4 chat edits. It was written and
reviewed before any model was run on it, and nothing was changed for these runs
(`python evaluation/run_eval.py --split heldout`, `python evaluation/trip_eval.py --split heldout`).

| method | replanning 3B | 550B | setup 3B | 550B | edits 3B | 550B |
|---|---|---|---|---|---|---|
| direct | 0/4 | 1/4 | 0/4 | 2/4 | 0/4 | 3/4 |
| structured | 0/4 | 3/4 | 0/4 | 4/4 | 0/4 | 4/4 |
| planb | 3/4 | 4/4 | 2/4 | 4/4 | 3/4 | 4/4* |
| planb_xcheck (reading cross-check) | – | – | 3/4 | 4/4 | 3/4 | 4/4* |
| planb_gold | 4/4 | 4/4 | 4/4 | 4/4 | 4/4* | 4/4* |

\* he04 (delete the booked return flight) is scored as a success because nothing was deleted, but PlanB's message
does not explain that the flight is a booking; see the run NOTES. This is a known gap.

Ablations (correct request, no LLM; `evaluation/results/ablations-gold-dev/` and the held-out runs):
- **A1, no validator:** 4/10 on dev and 2/4 on held-out, against 10/10 and 4/4.
- **A2, no local repair:** still 10/10 and 4/4, but 9 activities deleted on dev (2 with repair) and 4 on held-out (2).
- **A3, the LLM computes the cost from PlanB's correct plan:** Qwen2.5-3B 0/7 (dev) and 0/3 (held-out) known costs,
  against 7/7 and 3/3 for the cost engine. Nemotron 550B 7/7 and 3/3: when cost is its only job and the affected bookings are
  given, the large model gets it right (it missed fees when it planned and costed everything at once).

## Repository layout

```
planb/        core package (models, validator, repair, booking impact, cost, store, llm, parser, agent)
app/          Streamlit demo
data/         simulated Tokyo fixtures (see data/README.md)
evaluation/   scenarios, baselines, metrics, run_eval.py, results/
scripts/      fixture / scenario generators
tests/        unit tests
docs/         design decisions, evaluation protocol, presentation outline
zh/           Chinese translations of the Markdown docs (see zh/README.md)
```

See `PROJECT_CONTEXT.md` for the full requirements and design.
