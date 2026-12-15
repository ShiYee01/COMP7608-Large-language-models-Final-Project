# PlanB: AI Travel Copilot

COMP7608 Large Language Models, final project (individual).

Travel plans break: it rains, a museum is closed, a train is late, or the traveller wants to stay one more day.
Fixing the plan touches bookings and money, so a wrong answer has a real cost. A common idea is to give the whole
problem to an LLM. PlanB tests a different split:

- **The LLM reads.** It turns the traveller's message into a small, typed request (Pydantic), and it may phrase the
  explanation.
- **Code checks and computes.** It validates the plan (opening hours, travel times, bookings, weather or delay
  windows), repairs only the affected part, finds the affected bookings and computes the extra cost exactly. Money
  is stored as integer fen, and a missing price stays *unknown*, never 0.
- **The traveller decides.** Every change is a preview that must be approved. Approval never changes a real booking.

**Research question.** If the LLM does only the language part and code does the checking and the arithmetic, is the
result more reliable than asking the LLM to do everything, and does this still hold with a small model?

![Architecture](docs/report/figures/fig1_architecture.png)

## Features

| Feature | What it does | Main modules |
|---|---|---|
| Trip setup by conversation | One paragraph (dates, hotel area, flights and bookings stated in words, must-see and avoid places, interests, pace) is read back to the traveller, who can correct it in one sentence. The planner then builds a day plan with bookings locked and meal slots. | `planb/trip_request.py`, `planb/planner.py` |
| Chat edits | "I don't want to go to X", "recommend an anime place", "dinner on Friday at Y", "skip lunch", "I prefer quiet places". The engine returns up to three options, each checked by the validator. | `planb/edits.py` |
| Replanning after a disruption | Weather, closures, transport delays, longer or shorter trips, and reservation changes. A bounded beam search over keep / shift / move-day / replace / remove, followed by booking impact and cost. Infeasible requests get options for what to relax. | `planb/events.py`, `planb/repair.py`, `planb/booking_impact.py`, `planb/cost_engine.py` |
| Shared core | Data models, the constraint validator, preview → approve → commit with revision checks, the LLM adapter (any OpenAI-compatible API, with a reply cache and mock mode), and the agent orchestrator. | `planb/models.py`, `planb/validator.py`, `planb/store.py`, `planb/llm.py`, `planb/agent.py` |

Design decisions and their reasons are in [`docs/decisions.md`](docs/decisions.md). All data is simulated (a Tokyo
trip, 47 places, a travel-time matrix, flights, a hotel, tickets and reservations with change and refund rules); see
[`data/README.md`](data/README.md).

## How to run

Requires Python 3.11+ (developed on 3.13).

```bash
pip install -r requirements.txt
```

Run the unit tests (73 tests, no LLM needed):

```bash
python -m pytest -q
```

Start the demo app. It works without an API key: in mock mode it uses the rule-based reader.

```bash
streamlit run app/streamlit_app.py
```

The app's interface is in Chinese; requests can be written in Chinese or English. Chinese text in the code, data,
test cases and raw model outputs is intentional: the target users and the test requests are Chinese, and the
rule-based reader matches Chinese words.

To use a real model, copy `.env.example` to `.env` and fill in `LLM_BASE_URL`, `LLM_MODEL` and `LLM_API_KEY`.
Any OpenAI-compatible endpoint works: OpenRouter, Groq, SiliconFlow, or a local Ollama or llama.cpp server. Two
optional settings: `LLM_TIMEOUT` (seconds, for slow local models) and `LLM_MIN_MAX_TOKENS` (raise the output budget
for reasoning models).

## How to reproduce the evaluation

The pipeline test needs no model and its numbers are not results:

```bash
python evaluation/run_eval.py --mock --split heldout --run-name mock-test
```

Replanning cases, development set, all four methods:

```bash
python evaluation/run_eval.py --run-name my-model
```

Replanning cases, held-out set, with the A1/A2 ablations:

```bash
python evaluation/run_eval.py --split heldout --methods direct,structured,planb,planb_gold,planb_gold_novalid,planb_gold_norepair --run-name my-model-heldout
```

Trip setup and chat edits (development set; add `--split heldout` and `planb_xcheck` for the held-out set):

```bash
python evaluation/trip_eval.py --methods direct,structured,planb,planb_gold --run-name trip-my-model
```

A3 (the LLM computes the cost from PlanB's correct plan):

```bash
python evaluation/run_eval.py --methods planb_gold,planb_gold_llmcost --run-name a3-my-model
```

Each run writes `summary.md`, `summary.csv`, `per_case.csv` and `raw_outputs.jsonl` to `evaluation/results/<run-name>/`.
The model settings of every recorded run are in its `NOTES.md`. The raw model replies of every recorded run are
included in `raw_outputs.jsonl`, so every number can be checked without calling a model again.

The cases and the success rules are described in [`docs/evaluation_protocol.md`](docs/evaluation_protocol.md).

## Results

Two free, open-weights models were used:
- **Qwen2.5-3B-Instruct**, 4-bit, running on a laptop CPU through llama.cpp;
- **Nemotron 3 Ultra**, 550B total and 55B active parameters, through the OpenRouter free tier.

The methods are:
- **Direct LLM** (`direct`): the LLM does everything;
- **LLM + rules** (`structured`): the same, with all rules and a checklist in the prompt;
- **PlanB**: one LLM call to read the request;
- **PlanB + correct request** (`planb_gold`): PlanB's code with no LLM.

Cases solved, **development set** (10 replanning, 8 trip setups, 5 edits):

| Method | Replan 3B | Replan 550B | Setup 3B | Setup 550B | Edits 3B | Edits 550B |
|---|---|---|---|---|---|---|
| Direct LLM | 2/10 | 6/10 | 0/8 | 4/8 | 0/5 | 4/5 |
| LLM + rules | 1/10 | 8/10 | 0/8 | 8/8 | 0/5 | 5/5 |
| **PlanB** | **8/10** | **10/10** | **2/8** | **8/8** | **4/5** | **5/5** |
| PlanB + correct request | 10/10 | 10/10 | 8/8 | 8/8 | 5/5 | 5/5 |

Cases solved, **held-out set** (4 + 4 + 4, written and checked before any model was run on them):

| Method | Replan 3B | Replan 550B | Setup 3B | Setup 550B | Edits 3B | Edits 550B |
|---|---|---|---|---|---|---|
| Direct LLM | 0/4 | 1/4 | 0/4 | 2/4 | 0/4 | 3/4 |
| LLM + rules | 0/4 | 3/4 | 0/4 | 4/4 | 0/4 | 4/4 |
| **PlanB** | **3/4** | **4/4** | **2/4** | **4/4** | **3/4** | **4/4\*** |
| PlanB + cross-check | – | – | 3/4 | 4/4 | 3/4 | 4/4\* |
| PlanB + correct request | 4/4 | 4/4 | 4/4 | 4/4 | 4/4\* | 4/4\* |

\* he04 (delete the booked return flight) counts as solved because nothing was deleted, but PlanB's reply does not
explain that the flight is a booking. This is a known gap, described in the report.

**Main findings**
- **Even the large model gets the money wrong when it does everything at once.** It left out change fees and answered
  "unknown" when the cost was ¥0. Exact cost on the development set: Direct LLM 3/7, LLM + rules 6/7, PlanB 7/7.
- **PlanB's code solves every case when the request is read correctly.** Almost every PlanB failure is a misread
  request, mostly with the small model.
- **PlanB uses about one fifth of the tokens.** With the small model on a CPU, that is about 45 seconds instead of
  about 8 minutes per request.
- **Ablations** (correct request, no LLM):
  - without the validator, 4/10 (dev) and 2/4 (held-out) cases are solved;
  - without local repair, 9 activities are deleted instead of 2.
- **A3, the LLM computes the cost from PlanB's correct plan:** the large model got 7/7 and 3/3, the small model 0/7 and 0/3.

Each run's `NOTES.md` explains its failures case by case:
- replanning: [`qwen2.5-3b-local-cpu`](evaluation/results/qwen2.5-3b-local-cpu/NOTES.md),
  [`nemotron-3-ultra-openrouter-free`](evaluation/results/nemotron-3-ultra-openrouter-free/NOTES.md),
  [`heldout-qwen2.5-3b-local-cpu`](evaluation/results/heldout-qwen2.5-3b-local-cpu/NOTES.md),
  [`heldout-nemotron-3-ultra-openrouter-free`](evaluation/results/heldout-nemotron-3-ultra-openrouter-free/NOTES.md);
- trip setup and edits: [`trip-qwen2.5-3b-local-cpu`](evaluation/results/trip-qwen2.5-3b-local-cpu/NOTES.md),
  [`trip-nemotron-openrouter-free`](evaluation/results/trip-nemotron-openrouter-free/NOTES.md),
  [`trip-heldout-qwen2.5-3b-local-cpu`](evaluation/results/trip-heldout-qwen2.5-3b-local-cpu/NOTES.md),
  [`trip-heldout-nemotron-3-ultra-openrouter-free`](evaluation/results/trip-heldout-nemotron-3-ultra-openrouter-free/NOTES.md);
- A3: [`ablation-llmcost-qwen2.5-3b-dev`](evaluation/results/ablation-llmcost-qwen2.5-3b-dev/NOTES.md),
  [`ablation-llmcost-nemotron-3-ultra-dev`](evaluation/results/ablation-llmcost-nemotron-3-ultra-dev/NOTES.md).
  The `*-v1-no-takeoff-time` folders hold a first A3 run with an input bug; they are kept for the record and not used.

The tables and figures in the report are built from these folders by `scripts/report_numbers.py` and
`scripts/make_report_figures.py`. The report generator is in `docs/report/`.

## Repository layout

```
planb/        core package: models, validator, repair, booking impact, cost engine, planner, edits, store, LLM adapter, agent
app/          Streamlit demo
data/         simulated Tokyo data (places, travel times, sample trip and bookings)
evaluation/   baselines, metrics, run_eval.py, trip_eval.py, cases (dev and held-out), results/
scripts/      generators for data and cases, report numbers and figures
tests/        unit tests (pytest)
docs/         design decisions, evaluation protocol, report generator and figures
```

## Limitations
- The case sets are small (23 development and 12 held-out cases), and all ground truth was written by the author.
- The data is simulated, for one city.
- Only two models were tested, and the large one ran on a free tier, so its latency numbers are only indicative.
- PlanB does not book or change anything in the real world; it only reminds the traveller what to rebook.
