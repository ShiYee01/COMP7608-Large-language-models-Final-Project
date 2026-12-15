# Evaluation run `ablation-llmcost-nemotron-3-ultra-dev`

- LLM: nvidia/nemotron-3-ultra-550b-a55b:free @ https://openrouter.ai/api/v1
- Scenarios: 10
- Methods: planb_gold, planb_gold_llmcost

| method             |   cases |   task_success |   json_valid |   status_accuracy |   feasibility_rate(ok cases) |   avg_hard_violations |   plan_preservation |   avg_dropped_activities |   booking_f1 |   cost_exact_match(known) |   unknown_cost_handled |   infeasible_detected |   unsafe_plan_refused |   avg_latency_s |   avg_tokens |   avg_llm_calls |
|:-------------------|--------:|---------------:|-------------:|------------------:|-----------------------------:|----------------------:|--------------------:|-------------------------:|-------------:|--------------------------:|-----------------------:|----------------------:|----------------------:|----------------:|-------------:|----------------:|
| planb_gold         |      10 |              1 |            1 |                 1 |                            1 |                     0 |                   1 |                     0.25 |            1 |                         1 |                      1 |                     1 |                     1 |           0.006 |          0   |             0   |
| planb_gold_llmcost |      10 |              1 |            1 |                 1 |                            1 |                     0 |                   1 |                     0.25 |            1 |                         1 |                      1 |                     1 |                     1 |          34.936 |       2843.4 |             0.8 |
