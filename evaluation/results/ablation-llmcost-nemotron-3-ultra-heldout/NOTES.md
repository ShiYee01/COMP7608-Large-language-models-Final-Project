# Notes on the A3 ablation with Nemotron 3 Ultra 550B (`ablation-llmcost-nemotron-3-ultra-dev` and `-heldout`)

**What A3 tests.** PlanB runs on the correct event, so the plan and the list of affected bookings are right. Then,
instead of the cost engine, the LLM computes the cost from the affected bookings (with the flight's take-off time,
`target_end`) and the full booking data, using the same cost rules that the `structured` baseline gets. One call per
solvable case. Same model and settings as the other Nemotron runs (OpenRouter free tier, temperature 0,
`LLM_MIN_MAX_TOKENS=16000`). Run on 14 Dec after the daily quota reset; no 429 errors in `raw_outputs.jsonl`.

This is the second A3 run. The first one gave the model only the time the traveller reaches the airport; see
`ablation-llmcost-nemotron-3-ultra-dev-v1-no-takeoff-time/NOTES.md`. Its numbers are not used.

## Result

| set | cost exact (known costs) | "unknown" handled | tokens per call | seconds per call |
|---|---|---|---|---|
| dev (10 cases, 8 calls) | **7/7** | 1/1 | about 3.6k | about 44 |
| held-out (4 cases, 4 calls) | **3/3** | 1/1 | about 4.6k | about 67 |

The cost engine (`planb_gold`) gives the same answers with no LLM call, in under 0.01 s.

## Observations (from `raw_outputs.jsonl`)
- Every explanation is correct, not only the total. For example s01: change fee ¥200 + fare difference ¥350 + one
  night ¥600 = ¥1,150; h02: ¥200 + ¥100 − ¥400 hotel refund = −¥100; s02 and h04: "unknown" with the missing quote named.
- **Comparison with the baselines.** The same model left out change fees and answered "unknown" for ¥0 when it had to
  plan and cost everything in one answer (`nemotron-3-ultra-openrouter-free`, `heldout-nemotron-…`). Given only the
  cost step, with the affected bookings already decided, it made no error. The narrower the job, the more reliable the
  large model.
- **But this is not enough on its own:**
  - the small model failed this same job completely (`ablation-llmcost-qwen2.5-3b-dev`: 0/7 and 0/3);
  - the first A3 run shows how sensitive the answer is to the input: one ambiguous time (airport arrival instead of
    take-off) turned two correct costs into "unknown", while the cost engine has the rule in code;
  - each call costs 3.6–4.6k tokens and 44–67 s through the free tier.
