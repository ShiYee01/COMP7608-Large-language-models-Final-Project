# Trip-setup and edit evaluation `trip-heldout-qwen2.5-3b-local-cpu`

- LLM: qwen2.5-3b-instruct @ http://127.0.0.1:8080/v1
- Scenarios: 8

| type   | method       |   cases |   success |   status_correct |   extraction_acc |   feasible |   checks_passed |   pref_match |   avg_tokens |   avg_latency_s |   avg_llm_calls |   options_feasible |
|:-------|:-------------|--------:|----------:|-----------------:|-----------------:|-----------:|----------------:|-------------:|-------------:|----------------:|----------------:|-------------------:|
| setup  | direct       |       4 |      0    |             1    |            0.625 |       0.25 |           0.775 |        1     |        20090 |           287.5 |               1 |             nan    |
| setup  | structured   |       4 |      0    |             1    |            0.719 |       0.25 |           0.775 |        1     |        20419 |           298.1 |               1 |             nan    |
| setup  | planb        |       4 |      0.5  |             1    |            0.75  |       1    |           0.925 |        0.754 |         3723 |            64.1 |               1 |             nan    |
| setup  | planb_xcheck |       4 |      0.75 |             1    |            0.781 |       1    |           0.95  |        0.754 |         3723 |            64.1 |               1 |             nan    |
| setup  | planb_gold   |       4 |      1    |             1    |            1     |       1    |           1     |        0.783 |            0 |             0   |               0 |             nan    |
| edit   | direct       |       4 |      0    |             0.5  |          nan     |     nan    |         nan     |      nan     |        21788 |           376.5 |               1 |               0    |
| edit   | structured   |       4 |      0    |             0.75 |          nan     |     nan    |         nan     |      nan     |        22456 |           453.1 |               1 |               0.25 |
| edit   | planb        |       4 |      0.75 |             0.75 |          nan     |     nan    |         nan     |      nan     |         2831 |            19.6 |               1 |               1    |
| edit   | planb_xcheck |       4 |      0.75 |             0.75 |          nan     |     nan    |         nan     |      nan     |         2831 |            19.6 |               1 |               1    |
| edit   | planb_gold   |       4 |      1    |             1    |          nan     |     nan    |         nan     |      nan     |            0 |             0   |               0 |               1    |
