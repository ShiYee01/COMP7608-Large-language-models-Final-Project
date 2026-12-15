# Trip-setup and edit evaluation `trip-heldout-nemotron-3-ultra-openrouter-free`

- LLM: nvidia/nemotron-3-ultra-550b-a55b:free @ https://openrouter.ai/api/v1
- Scenarios: 8

| type   | method       |   cases |   success |   status_correct |   extraction_acc |   feasible |   checks_passed |   pref_match |   avg_tokens |   avg_latency_s |   avg_llm_calls |   options_feasible |
|:-------|:-------------|--------:|----------:|-----------------:|-----------------:|-----------:|----------------:|-------------:|-------------:|----------------:|----------------:|-------------------:|
| setup  | direct       |       4 |      0.5  |             1    |                1 |        0.5 |            0.95 |        0.683 |        28453 |           234   |               1 |             nan    |
| setup  | structured   |       4 |      1    |             1    |                1 |        1   |            1    |        0.725 |        29884 |           247.3 |               1 |             nan    |
| setup  | planb        |       4 |      1    |             1    |                1 |        1   |            1    |        0.783 |         4709 |            46.6 |               1 |             nan    |
| setup  | planb_xcheck |       4 |      1    |             1    |                1 |        1   |            1    |        0.783 |         4709 |            46.6 |               1 |             nan    |
| setup  | planb_gold   |       4 |      1    |             1    |                1 |        1   |            1    |        0.783 |            0 |             0   |               0 |             nan    |
| edit   | direct       |       4 |      0.75 |             0.75 |              nan |      nan   |          nan    |      nan     |        24682 |            60.3 |               1 |               0.75 |
| edit   | structured   |       4 |      1    |             1    |              nan |      nan   |          nan    |      nan     |        26178 |            92.9 |               1 |               0.75 |
| edit   | planb        |       4 |      1    |             1    |              nan |      nan   |          nan    |      nan     |         3518 |            31.3 |               1 |               1    |
| edit   | planb_xcheck |       4 |      1    |             1    |              nan |      nan   |          nan    |      nan     |         3518 |            31.3 |               1 |               1    |
| edit   | planb_gold   |       4 |      1    |             1    |              nan |      nan   |          nan    |      nan     |            0 |             0   |               0 |               1    |
