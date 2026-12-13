# Evaluation run `ablations-gold-dev`

- LLM: none (all three methods use the gold event and no LLM call)
- Scenarios: 10
- Methods: planb_gold, planb_gold_novalid, planb_gold_norepair

| method              |   cases |   task_success |   json_valid |   status_accuracy |   feasibility_rate(ok cases) |   avg_hard_violations |   plan_preservation |   avg_dropped_activities |   booking_f1 |   cost_exact_match(known) |   unknown_cost_handled |   infeasible_detected |   unsafe_plan_refused |   avg_latency_s |   avg_tokens |   avg_llm_calls |
|:--------------------|--------:|---------------:|-------------:|------------------:|-----------------------------:|----------------------:|--------------------:|-------------------------:|-------------:|--------------------------:|-----------------------:|----------------------:|----------------------:|----------------:|-------------:|----------------:|
| planb_gold          |      10 |            1   |            1 |                 1 |                         1    |                 0     |                   1 |                    0.25  |        1     |                     1     |                      1 |                     1 |                     1 |           0.005 |            0 |               0 |
| planb_gold_novalid  |      10 |            0.4 |            1 |                 1 |                         0.25 |                 1.125 |                   1 |                    0     |        0.875 |                     0.857 |                      1 |                     1 |                     1 |           0.005 |            0 |               0 |
| planb_gold_norepair |      10 |            1   |            1 |                 1 |                         1    |                 0     |                   1 |                    1.125 |        1     |                     1     |                      1 |                     1 |                     1 |           0.002 |            0 |               0 |
