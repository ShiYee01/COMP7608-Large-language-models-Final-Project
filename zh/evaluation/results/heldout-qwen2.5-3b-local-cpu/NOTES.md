# 运行 `heldout-qwen2.5-3b-local-cpu` 的说明（留出集，4 个改计划场景，中文版）

> 原文：`evaluation/results/heldout-qwen2.5-3b-local-cpu/NOTES.md`

**实验设置。** 模型和设置与 `qwen2.5-3b-local-cpu` 相同：Qwen2.5-3B-Instruct Q4_K_M，用 `llama-cpp-python` 在 4 个 CPU
线程上运行，temperature 0，`LLM_TIMEOUT=2400`。服务器上下文为 28,672 token（够放下最长的基线提示词和它的回答）。
提示词和评分器与开发集相同，这次运行没有做任何修改。每种方法先在各自的文件夹里运行（这样连续的提示词有相同的前缀，读得更快）；
这个文件夹是从缓存重新评分合并的结果，延迟是最初实际测得的。

**状态。** 留出场景 h01–h04，在任何模型运行之前写好并核对过（`REVIEW.md`）。数字仅供参考。
A1/A2（`planb_gold_novalid`、`planb_gold_norepair`）不调用 LLM，结果与 `heldout-nemotron-3-ultra-openrouter-free` 相同。

## 汇总

| 方法 | 任务成功 | 费用完全正确（已知） | 硬性违规 | 延迟（秒） | token 数 |
|---|---|---|---|---|---|
| direct | 0/4 | 0/3 | 2.0 | 350 | 10,034 |
| structured | 0/4 | 0/3 | 1.25 | 338 | 10,467 |
| planb | **3/4** | **2/3** | 0 | 19 | 2,192 |
| planb_gold | 4/4 | 3/3 | 0 | 0.01 | 0 |

## 观察

- **基线从来没有给出金额。** 在 h01–h03 中两个基线的费用都返回 `null`，但所有价格其实都在输入里。在 h02（提前一天走）中，
  它们把活动留在了被取消的那一天（`TRIP_WINDOW`，4–5 个违规）；在 h03（下雨）中，户外活动留在了下雨时段（`EVENT_BLOCKED`）。
  在 h04 中，`direct` 没有给方案而是要求更多信息；`structured` 正确回答了“未知”，但标出的订单不对。
- **PlanB 3/4。** h01、h02、h04 都读对了，所以费用（¥1,600、−¥100、未知）、订单和方案都完全正确。
  **h03 失败在读取上**：对“12号早上8点到11点要下雨”，模型给出了开始时间，但 `affected_end = null`，
  所以 PlanB 询问更多信息而不是去猜。这和开发集上 s07 的错误属于同一类。
- PlanB 每个案例约 2.2k token、19 秒；基线约 10k token、5–6 分钟。
