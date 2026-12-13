# Evaluation run `ablation-llmcost-qwen2.5-3b-heldout`

- LLM: qwen2.5-3b-instruct @ http://127.0.0.1:8080/v1
- Scenarios: 4
- Methods: planb_gold, planb_gold_llmcost

| method             |   cases |   task_success |   json_valid |   status_accuracy |   feasibility_rate(ok cases) |   avg_hard_violations |   plan_preservation |   avg_dropped_activities |   booking_f1 |   cost_exact_match(known) |   unknown_cost_handled | infeasible_detected   | unsafe_plan_refused   |   avg_latency_s |   avg_tokens |   avg_llm_calls |
|:-------------------|--------:|---------------:|-------------:|------------------:|-----------------------------:|----------------------:|--------------------:|-------------------------:|-------------:|--------------------------:|-----------------------:|:----------------------|:----------------------|----------------:|-------------:|----------------:|
| planb_gold         |       4 |              1 |            1 |                 1 |                            1 |                     0 |                   1 |                      0.5 |            1 |                         1 |                      1 |                       |                       |           0.008 |         0    |               0 |
| planb_gold_llmcost |       4 |              0 |            1 |                 1 |                            1 |                     0 |                   1 |                      0.5 |            1 |                         0 |                      0 |                       |                       |          20.729 |      2156.25 |               1 |
