# Nemotron 3 Ultra 550B 上 A3 消融实验的说明（`ablation-llmcost-nemotron-3-ultra-dev` 和 `-heldout`，中文版）

> 原文：`evaluation/results/ablation-llmcost-nemotron-3-ultra-dev/NOTES.md`

**A3 测什么。** PlanB 用正确的事件运行，所以方案和受影响订单的列表都是对的。然后不用费用引擎，而是让 LLM 根据受影响的订单
（包括航班的起飞时间 `target_end`）和完整的订单数据来算费用，费用规则与 `structured` 基线相同。每个可解案例调用一次。
模型和设置与其他 Nemotron 运行相同（OpenRouter 免费层，temperature 0，`LLM_MIN_MAX_TOKENS=16000`）。
12 月 14 日每日额度恢复后运行；`raw_outputs.jsonl` 里没有 429 错误。

这是 A3 的第二次运行。第一次只给了模型“到达机场的时间”，见 `ablation-llmcost-nemotron-3-ultra-dev-v1-no-takeoff-time/NOTES.md`，
它的数字不使用。

## 结果

| 数据集 | 费用完全正确（已知费用） | 正确回答“未知” | 每次调用 token | 每次调用秒数 |
|---|---|---|---|---|
| 开发集（10 个案例，8 次调用） | **7/7** | 1/1 | 约 3.6k | 约 44 |
| 留出集（4 个案例，4 次调用） | **3/3** | 1/1 | 约 4.6k | 约 67 |

费用引擎（`planb_gold`）不调用 LLM，给出相同的答案，耗时不到 0.01 秒。

## 观察（来自 `raw_outputs.jsonl`）
- 每个解释都是对的，不只是总数对。例如 s01：改签费 ¥200 + 票价差 ¥350 + 一晚 ¥600 = ¥1,150；h02：¥200 + ¥100 − 酒店退款 ¥400 = −¥100；
  s02 和 h04 回答“未知”，并指出缺少哪个报价。
- **和基线比较。** 同一个模型在一次回答里既要排行程又要算钱时，漏掉了改签费，还把 ¥0 说成“未知”
  （`nemotron-3-ultra-openrouter-free`、`heldout-nemotron-…`）。只让它做算钱这一步、受影响的订单已经确定时，它一个都没算错。
  任务越窄，大模型越可靠。
- **但这还不够：**
  - 小模型在同样的任务上完全失败（`ablation-llmcost-qwen2.5-3b-dev`：0/7 和 0/3）；
  - 第一次 A3 运行说明答案对输入很敏感：一个有歧义的时间（到机场的时间而不是起飞时间）就让两个本来能算对的费用变成了“未知”，
    而费用引擎把这条规则写在代码里；
  - 每次调用要花 3.6–4.6k token、44–67 秒（免费层）。
