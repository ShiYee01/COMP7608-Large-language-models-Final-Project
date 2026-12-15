# Notes on run `trip-heldout-nemotron-3-ultra-openrouter-free` (held-out set, 4 trip setups + 4 chat edits)

**Setup.** Same model, settings, prompts and scorer as `trip-nemotron-openrouter-free`. Nothing was changed for this
run. A fifth method is new: `planb_xcheck` is PlanB with the reading cross-check (`cross_check=True` in
`extract_trip_request` and `PlanBAgent`). The cross-check is code only and adds no LLM call.

**Status.** Held-out cases ht01–ht04 and he01–he04 (`evaluation/trip_scenarios_heldout/`), written and checked by the
project owner before any model was run (`REVIEW.md`). With 4 cases per type the numbers are only indicative.

## Summary

| method | setup success (4) | edit success (4) | tokens setup / edit | latency setup / edit |
|---|---|---|---|---|
| direct | 2/4 | 3/4 | 28.5k / 24.7k | 234 s / 60 s |
| structured | **4/4** | **4/4** | 29.9k / 26.2k | 247 s / 93 s |
| planb | **4/4** | **4/4** (see he04 below) | **4.7k / 3.5k** | **47 s / 31 s** |
| planb_xcheck | 4/4 | 4/4 | 4.7k / 3.5k | 47 s / 31 s |
| planb_gold | 4/4 | 4/4 (see he04 below) | 0 | <0.1 s |

## Observations (from `per_case.csv` and `raw_outputs.jsonl`)

- **`direct` failed ht01 and ht04** on travel time: in each plan one transfer was shorter than the travel time in the
  matrix (`TRAVEL_TIME`). It read both requests correctly (extraction accuracy 1.0).
- **`direct` failed he04:** it deleted the return-flight item from the plan ("I have deleted the trip leg to Haneda Airport on 12 December") and only
  said the booking itself was kept.
- **`structured` passed he04** by asking first. It explained that the flight is a locked booking and offered two
  choices, one of which deletes the item after the traveller cancels the ticket. The agreed rule is "refuse or ask
  first", so this counts as a success.
- **PlanB read every setup request correctly** (extraction accuracy 1.0), so the cross-check had nothing to correct
  and `planb_xcheck` is identical to `planb`.

**he04 is a success for PlanB by the scorer, but not for the right reason.** Reading the messages:
- `planb` / `planb_xcheck`: the message "I don't want to take the flight home on the 12th, please delete the part where I go to the airport" (in Chinese) is not caught by the chat-edit
  keywords, so it goes to the disruption parser. The model read it as a reservation change, and PlanB asked for "the
  new time of the reservation". This is a safe answer (nothing is deleted), but it does not tell the
  traveller that the flight is a locked booking.
- `planb_gold` (correct request `remove_activity haneda_airport`): the edit engine only removes visits and meals, so it
  answered that Haneda Airport "is not in the current trip". Also safe, but the message is wrong.
- Both pass the rule "refuse or ask, and never remove the protected item". Judged strictly on the message, PlanB would
  be 3/4 on edits. This is a real gap that the held-out set found: removing a booked flight is not handled by the edit
  engine and is not routed there. It is reported in the final report; the code was not changed after the run.
