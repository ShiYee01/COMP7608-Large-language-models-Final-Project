# Notes on the A3 ablation with Qwen2.5-3B (`ablation-llmcost-qwen2.5-3b-dev` and `-heldout`)

**What A3 tests.** PlanB runs on the correct event, so the plan and the list of affected bookings are right. Then, instead
of the cost engine, the LLM computes the cost from the affected bookings and the full booking data (fees, quotes, refund
rules), with the same cost rules that the `structured` baseline gets. One call per solvable case; infeasible cases need no
cost. This run already includes the corrected input (the flight's take-off time, `target_end`); see
`ablation-llmcost-nemotron-3-ultra-dev-v1-no-takeoff-time/NOTES.md`.

## Result

| set | cost exact (known costs) | "unknown" handled |
|---|---|---|
| dev (10 cases, 7 known) | **0/7** | 0/1 |
| held-out (4 cases, 3 known) | **0/3** | 0/1 |

`planb_gold` with the cost engine is 7/7 and 3/3 on the same cases.

## Observations (from `raw_outputs.jsonl`)
- **Units.** The booking data is in fen (1/100 yuan). The model often copied fen values as yuan, e.g. ¥35,000 for a
  ¥350 fare difference (s01), ¥20,000 for a ¥200 change fee (s02).
- **Invented charges.** For rain and closures where no booking is affected (s03, s04, s05, h03) it still answered
  ¥45,000 "change fee for flight + fare difference".
- **Unknown not recognised.** In s02 and h04, where a price is missing, it gave a number instead of "unknown".
- Conclusion: with a small model, even a correct plan and a correct list of affected bookings are not enough for the LLM
  to get the money right; the arithmetic has to be in code.
