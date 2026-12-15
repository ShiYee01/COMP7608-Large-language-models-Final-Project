# Notes on run `trip-heldout-qwen2.5-3b-local-cpu` (held-out set, 4 trip setups + 4 chat edits)

**Setup.** Same model and settings as `heldout-qwen2.5-3b-local-cpu`; same prompts and scorer as
`trip-qwen2.5-3b-local-cpu`. `planb_xcheck` is PlanB with the reading cross-check (code only, no extra LLM call).
Combined re-score from the per-method runs; latencies are the originally measured ones.

## Summary

| method | setup success (4) | edit success (4) | tokens setup / edit | latency setup / edit |
|---|---|---|---|---|
| direct | 0/4 | 0/4 | 20.1k / 21.8k | 288 s / 377 s |
| structured | 0/4 | 0/4 | 20.4k / 22.5k | 298 s / 453 s |
| planb | 2/4 | 3/4 | 3.7k / 2.8k | 64 s / 20 s |
| planb_xcheck | **3/4** | 3/4 | 3.7k / 2.8k | 64 s / 20 s |
| planb_gold | 4/4 | 4/4 | 0 | <0.1 s |

## Observations

- **Baselines.** Every baseline plan broke at least one check. Three of four setup plans per baseline had hard
  violations (opening hours, travel time, overlapping or out-of-order times), and no baseline kept all bookings at their
  stated times. In the edits, every option they returned changed a locked item or was infeasible. In he03 `direct`
  returned JSON that stopped half-way (scored as an error). In he04 `structured` kept the flight but answered "ok"
  instead of refusing or asking.
- **PlanB setup 2/4; with the cross-check 3/4.** Every PlanB plan was feasible; the failures are reading errors.
  - ht02: the model missed the departure flight ("take off from Haneda at 9 pm on the 22nd"). The cross-check's pattern reader found it and
    added it (marked "please confirm"), which turned the case into a success.
  - ht01: the model returned no bookings at all and missed the must-see Shimokitazawa. The cross-check added the
    departure flight, but not the arrival ("arrive at Haneda at 9 am on the 19th": the pattern reader needs a word such as "land") and not the
    izakaya and teamLab bookings, so the case still failed.
  - ht03 and ht04 passed although the model missed a must-see or an avoid item, because the plan still met every check.
- **PlanB edits 3/4.** he04 ("I don't want to take the flight home on the 12th, please delete the part where I go to the airport") is not caught by the edit keywords and
  goes to the disruption parser; the model read it as "shorten the trip to 12 December", which is already the last day,
  and PlanB offered a plan with no changes instead of refusing. See also the he04 note in
  `trip-heldout-nemotron-3-ultra-openrouter-free`. The code was not changed after the run.
