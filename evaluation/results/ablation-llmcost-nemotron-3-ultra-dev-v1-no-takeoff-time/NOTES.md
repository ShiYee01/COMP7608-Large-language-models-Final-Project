# First A3 run (kept for the record; superseded)

This first run of the A3 ablation (the LLM computes the cost from PlanB's plan and the booking data) had a harness
bug: for each affected booking it gave the LLM only `target_start`. For a return flight that is the time the traveller
reaches the airport (e.g. 21:00), not the take-off time (23:00) that the cost engine uses and that the price quote
is for. In s09 and h02 the model therefore answered "unknown, no quote for 21:00", which is a fair reading of what it
was given. The harness now also passes `target_end` with one sentence explaining it (`evaluation/baselines.py`,
`run_planb_llmcost`), and A3 was run again for every case. The new results are in
`ablation-llmcost-nemotron-3-ultra-dev` / `-heldout`. This folder is not used in the report.
