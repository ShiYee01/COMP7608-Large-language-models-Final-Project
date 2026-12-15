# Notes on run `heldout-qwen2.5-3b-local-cpu` (held-out set, 4 replanning cases)

**Setup.** Same model and settings as `qwen2.5-3b-local-cpu`: Qwen2.5-3B-Instruct Q4_K_M with `llama-cpp-python` on
4 CPU threads, temperature 0, `LLM_TIMEOUT=2400`. The server context was 28,672 tokens (enough for the longest baseline
prompt plus its answer). Same prompts and scorer as the development runs; nothing was changed for this run. Each method
was first run in its own folder (so consecutive prompts share a prefix); this folder is the combined re-score from the
cache, and latencies are the originally measured ones.

**Status.** Held-out cases h01–h04, written and checked before any model run (`REVIEW.md`). Only indicative.
A1/A2 (`planb_gold_novalid`, `planb_gold_norepair`) use no LLM and give the same results as in
`heldout-nemotron-3-ultra-openrouter-free`.

## Summary

| method | task success | cost exact (known) | hard violations | latency (s) | tokens |
|---|---|---|---|---|---|
| direct | 0/4 | 0/3 | 2.0 | 350 | 10,034 |
| structured | 0/4 | 0/3 | 1.25 | 338 | 10,467 |
| planb | **3/4** | **2/3** | 0 | 19 | 2,192 |
| planb_gold | 4/4 | 3/3 | 0 | 0.01 | 0 |

## Observations

- **The baselines never gave an amount.** In h01–h03 both returned `null` for the cost, although every price was in the
  input. In h02 (leave one day early) they left activities on the removed day (`TRIP_WINDOW`, 4–5 violations), and in h03
  (rain) they left an outdoor activity in the rain window (`EVENT_BLOCKED`). In h04 `direct` asked for more information
  instead of planning; `structured` answered "unknown" correctly but flagged the wrong set of bookings.
- **PlanB 3/4.** h01, h02 and h04 were read correctly, so cost (¥1,600, −¥100, unknown), bookings and plan are exact.
  **h03 failed** on reading: for "it will rain from 8 to 11 on the morning of the 12th" (request in Chinese) the model returned the start time but `affected_end = null`,
  so PlanB asked for more information instead of guessing. This is the same kind of error as s07 on the development set.
- PlanB used about 2.2k tokens and 19 s per case, against about 10k tokens and 5–6 minutes for a baseline.
