# Evaluation run `ablation-llmcost-nemotron-3-ultra-heldout`

- LLM: nvidia/nemotron-3-ultra-550b-a55b:free @ https://openrouter.ai/api/v1
- Scenarios: 4
- Methods: planb_gold, planb_gold_llmcost

| method             |   cases |   task_success |   json_valid |   status_accuracy |   feasibility_rate(ok cases) |   avg_hard_violations |   plan_preservation |   avg_dropped_activities |   booking_f1 |   cost_exact_match(known) |   unknown_cost_handled | infeasible_detected   | unsafe_plan_refused   |   avg_latency_s |   avg_tokens |   avg_llm_calls |
|:-------------------|--------:|---------------:|-------------:|------------------:|-----------------------------:|----------------------:|--------------------:|-------------------------:|-------------:|--------------------------:|-----------------------:|:----------------------|:----------------------|----------------:|-------------:|----------------:|
| planb_gold         |       4 |              1 |            1 |                 1 |                            1 |                     0 |                   1 |                      0.5 |            1 |                         1 |                      1 |                       |                       |           0.008 |         0    |               0 |
| planb_gold_llmcost |       4 |              1 |            1 |                 1 |                            1 |                     0 |                   1 |                      0.5 |            1 |                         1 |                      1 |                       |                       |          66.528 |      4618.75 |               1 |
