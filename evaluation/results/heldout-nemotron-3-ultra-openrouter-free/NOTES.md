# Notes on run `heldout-nemotron-3-ultra-openrouter-free` (held-out set, 4 replanning cases)

**Setup.** Same model and settings as `nemotron-3-ultra-openrouter-free`: `nvidia/nemotron-3-ultra-550b-a55b:free`
through the OpenRouter free tier, temperature 0, `LLM_MIN_MAX_TOKENS=16000` for every method. Same scorer and
prompts as the development runs; nothing was changed for this run.

**Status.** Held-out cases h01–h04 (`evaluation/scenarios_heldout/`, built by `scripts/build_heldout_scenarios.py`).
They were written and checked by the project owner (`REVIEW.md`) before any model was run on them. With 4 cases,
these numbers only show whether the development-set pattern repeats; they are not a statistical test.

The run also contains the ablations A1 (`planb_gold_novalid`, no validator) and A2 (`planb_gold_norepair`, no local
repair). Both use the correct event and make no LLM call.

## Summary

| method | task success | cost exact (known) | hard violations | activities deleted (total) | latency (s) | tokens |
|---|---|---|---|---|---|---|
| direct | 1/4 | 0/3 | 0 | 3 | 120 | 12,925 |
| structured | 3/4 | 2/3 | 0 | 3 | 174 | 15,347 |
| planb | **4/4** | **3/3** | 0 | 2 | 17 | 2,571 |
| planb_gold | 4/4 | 3/3 | 0 | 2 | 0.01 | 0 |
| A1: planb_gold_novalid | 2/4 | 3/3 | 4 (in 2 plans) | 0 | 0.01 | 0 |
| A2: planb_gold_norepair | 4/4 | 3/3 | 0 | 4 | 0.004 | 0 |

"Cost exact (known)" counts h01–h03; h04 has an unknown hotel price, and every method correctly answered "unknown".
The 2 activities PlanB deletes are the ones on the day that h02 removes from the trip (required by the ground truth).

## Observations (from `per_case.csv` and `raw_outputs.jsonl`)

**The baseline errors are again about money, and they are the same kinds as on the development set.**
- **A change fee was left out.** h01 (stay one more day): `direct` answered ¥1,300; its explanation says the flight
  "change fee and fare difference" were ¥500 together, but ¥500 is only the fare difference. The ¥300 change fee is
  missing (correct: ¥300 + ¥500 + ¥800 hotel night = ¥1,600). h02 (leave one day early): `direct` answered −¥300; it
  called the ¥100 fare difference a "change fee" and left out the real ¥200 fee (correct: ¥200 + ¥100 − ¥400 hotel
  refund = −¥100).
- **"Unknown" when the answer was ¥0.** h03 (rain on the last morning): both baselines returned `null` for the cost,
  although no booking is affected. `direct` also moved two activities that the rain did not touch
  (preservation 0.82).
- `structured` (with the cost rules in the prompt) got h01 and h02 right; its only failure was h03.

**PlanB** read all four requests correctly (identical to `planb_gold`), so every cost, booking set and repair is exact.
One LLM call of about 2.6k tokens, about 5–6× fewer than a baseline, and 17 s against 120–174 s.

**Ablations.**
- A1 (no validator) failed h02 (3 activities outside the shortened trip, `TRIP_WINDOW`) and h03 (an outdoor activity
  left in the rain, `EVENT_BLOCKED`). The cost engine still gave the right amount in both, because the bookings
  affected did not change.
- A2 (no repair) still succeeds on every case, but deletes 4 activities against PlanB's 2: in h02 it deletes one more
  activity than needed, and in h03 it deletes the rained-out activity instead of moving it.
