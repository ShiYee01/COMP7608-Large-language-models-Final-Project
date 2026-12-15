# PlanB：AI 旅行副驾驶（中文版）

> 原文：`README.md`（给老师看的英文版）。本中文版只在开发仓库里，不放进交给老师的 PlanB-Travel-Copilot 仓库。

COMP7608 大语言模型，期末项目（个人）。

旅行计划经常被打乱：下雨、博物馆闭馆、火车晚点，或者旅行者想多待一天。修改计划会牵涉到订单和钱，答错会造成真实损失。常见的做法是把整个问题都交给 LLM，PlanB 试的是另一种分工：

- **LLM 负责读。** 把旅行者的话变成一个小的、有类型的请求（Pydantic），也可以负责润色解释。
- **代码负责检查和计算。** 校验行程（营业时间、交通时间、订单、下雨或延误时段），只修复受影响的部分，找出受影响的订单，并精确计算额外费用。金额用整数“分”存储，缺失的价格保持*未知*，绝不当成 0。
- **旅行者做决定。** 每个改动都是一个需要批准的预览，批准也不会改动真实订单。

**研究问题。** 如果 LLM 只做语言部分、代码负责检查和计算，结果会不会比让 LLM 包办一切更可靠？换成小模型还成立吗？

## 功能

| 功能 | 做什么 | 主要模块 |
|---|---|---|
| 对话式新建行程 | 一段话（日期、酒店区域、用文字说的航班和预订、必去和不去的地方、兴趣、节奏）先读回给旅行者，可以用一句话纠正；然后规划器生成每日行程，预订锁定，并留出用餐时段。 | `planb/trip_request.py`、`planb/planner.py` |
| 聊天修改 | “不想去 X 了”“推荐一个动漫相关的地方”“周五晚饭去 Y”“午饭不用安排”“我喜欢安静的地方”。引擎最多给 3 个选项，每个都经过校验器检查。 | `planb/edits.py` |
| 突发情况重规划 | 天气、闭馆、交通延误、延长或缩短行程、预约变更。在保持 / 平移 / 换天 / 替换 / 删除之间做有限束搜索，然后分析订单影响和费用。无解时给出可以放宽的条件。 | `planb/events.py`、`planb/repair.py`、`planb/booking_impact.py`、`planb/cost_engine.py` |
| 共用核心 | 数据模型、约束校验器、预览 → 批准 → 提交（带版本号检查）、LLM 适配器（任意 OpenAI 兼容接口，带回复缓存和 mock 模式）、Agent 编排。 | `planb/models.py`、`planb/validator.py`、`planb/store.py`、`planb/llm.py`、`planb/agent.py` |

设计决策和理由见 `docs/decisions.md`（中文版 `zh/docs/decisions.md` 是旧版翻译）。所有数据都是模拟的（东京行程、47 个地点、交通时间矩阵、航班、酒店、门票和预约，带改签和退款规则），见 `data/README.md`。

## 怎么运行

需要 Python 3.11 以上（开发时用的是 3.13）。

```bash
pip install -r requirements.txt
```

运行单元测试（73 个，不需要 LLM）：

```bash
python -m pytest -q
```

启动演示应用。不需要 API key：mock 模式下用规则读取器。

```bash
streamlit run app/streamlit_app.py
```

要用真实模型，把 `.env.example` 复制成 `.env`，填好 `LLM_BASE_URL`、`LLM_MODEL`、`LLM_API_KEY`。可选：`LLM_TIMEOUT`（慢的本地模型用）和 `LLM_MIN_MAX_TOKENS`（推理模型需要更大的输出预算）。

## 怎么复现评测

- 管道测试（不需要模型，数字不是结果）：`python evaluation/run_eval.py --mock --split heldout --run-name mock-test`
- 开发集改计划，四种方法：`python evaluation/run_eval.py --run-name my-model`
- 留出集改计划，加 A1/A2 消融：`python evaluation/run_eval.py --split heldout --methods direct,structured,planb,planb_gold,planb_gold_novalid,planb_gold_norepair --run-name my-model-heldout`
- 新建行程和聊天修改：`python evaluation/trip_eval.py --methods direct,structured,planb,planb_gold --run-name trip-my-model`（留出集加 `--split heldout` 和 `planb_xcheck`）
- A3（让 LLM 根据 PlanB 的正确方案算费用）：`python evaluation/run_eval.py --methods planb_gold,planb_gold_llmcost --run-name a3-my-model`

每次运行会在 `evaluation/results/<run-name>/` 写出 `summary.md`、`summary.csv`、`per_case.csv` 和 `raw_outputs.jsonl`。每个已记录运行的模型设置写在它的 `NOTES.md` 里；模型的原始回答都在 `raw_outputs.jsonl` 里，所以不用再调用模型就能核对每个数字。

## 结果

两个免费的开源权重模型：Qwen2.5-3B-Instruct（4-bit，在笔记本 CPU 上用 llama.cpp 跑），以及 Nemotron 3 Ultra（总参数 5500 亿、激活 550 亿，OpenRouter 免费层）。

**开发集**（10 个改计划、8 个新建行程、5 个修改）：

| 方法 | 改计划 3B | 改计划 550B | 新建 3B | 新建 550B | 修改 3B | 修改 550B |
|---|---|---|---|---|---|---|
| 直接用 LLM | 2/10 | 6/10 | 0/8 | 4/8 | 0/5 | 4/5 |
| LLM + 规则 | 1/10 | 8/10 | 0/8 | 8/8 | 0/5 | 5/5 |
| **PlanB** | **8/10** | **10/10** | **2/8** | **8/8** | **4/5** | **5/5** |
| PlanB + 正确请求 | 10/10 | 10/10 | 8/8 | 8/8 | 5/5 | 5/5 |

**留出集**（4 + 4 + 4，在跑任何模型之前写好并核对过）：

| 方法 | 改计划 3B | 改计划 550B | 新建 3B | 新建 550B | 修改 3B | 修改 550B |
|---|---|---|---|---|---|---|
| 直接用 LLM | 0/4 | 1/4 | 0/4 | 2/4 | 0/4 | 3/4 |
| LLM + 规则 | 0/4 | 3/4 | 0/4 | 4/4 | 0/4 | 4/4 |
| **PlanB** | **3/4** | **4/4** | **2/4** | **4/4** | **3/4** | **4/4\*** |
| PlanB + 交叉核对 | – | – | 3/4 | 4/4 | 3/4 | 4/4\* |
| PlanB + 正确请求 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4\* | 4/4\* |

\* he04（删除已订的返程航班）因为什么都没删所以算成功，但 PlanB 的回复没有说明航班是已订项目。这是已知缺口，报告里有说明。

**主要发现**
- 大模型包办一切时也会算错钱：漏掉改签费，或把 ¥0 说成“未知”。开发集费用完全正确：直接用 LLM 3/7、LLM + 规则 6/7、PlanB 7/7。
- 请求读对时，PlanB 的代码每个案例都能解决；PlanB 的失败几乎都是读错请求，主要是小模型。
- PlanB 只用约五分之一的 token；小模型在 CPU 上每个请求约 45 秒，而不是约 8 分钟。
- 消融（用正确请求，不调用 LLM）：去掉校验器，开发集只解决 4/10、留出集 2/4；去掉局部修复，删掉 9 项活动而不是 2 项。
- A3，让 LLM 根据 PlanB 的正确方案算费用：大模型 7/7 和 3/3，小模型 0/7 和 0/3。

每次运行的 `NOTES.md` 逐个解释失败案例（英文在 `evaluation/results/`，中文在 `zh/evaluation/results/`）。`*-v1-no-takeoff-time` 文件夹是第一次有输入错误的 A3 运行，只作记录，不使用。

## 局限
- 案例集小（开发集 23、留出集 12），标准答案都由作者编写。
- 数据是模拟的，只有一个城市。
- 只测了两个模型，大模型用的是免费层，延迟数字仅供参考。
- PlanB 不会在现实中预订或改动任何东西，只会提醒旅行者需要改签什么。
