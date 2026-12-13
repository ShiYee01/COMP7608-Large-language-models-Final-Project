"""Build the HELD-OUT test set: 12 new cases written after the pilot runs, reviewed before any model is run.

Same formats and scorers as the development (pilot) set:
  - 4 replanning cases  -> evaluation/scenarios_heldout/      (format of scripts/build_scenarios.py)
  - 4 trip setups       -> evaluation/trip_scenarios_heldout/ (format of scripts/build_trip_scenarios.py)
  - 4 chat edits        -> evaluation/trip_scenarios_heldout/ (same hand-written base itinerary as E01-E05)
plus a Chinese review sheet evaluation/trip_scenarios_heldout/REVIEW.md.

Ground truth is written BY HAND from the booking rules and catalogue facts; it is NOT produced by PlanB.
Nothing in PlanB is tuned on these cases.
Weekdays: 2026-12-18 Fri, 19 Sat, 20 Sun, 21 Mon, 22 Tue, 23 Wed, 24 Thu.

Run:  python scripts/build_heldout_scenarios.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from build_trip_scenarios import EDIT_BASE, TODAY, b  # noqa: E402

OUT_REPLAN = ROOT / "evaluation" / "scenarios_heldout"
OUT_TRIP = ROOT / "evaluation" / "trip_scenarios_heldout"
ALL = [f"a{i}" for i in range(1, 13)]


def keep_except(*ids):
    return [a for a in ALL if a not in ids]


# ---------------------------------------------------------------------------
# Replanning on the 3-day demo trip (data/sample_trips, data/sample_bookings), with overrides.
# Cost = net additional cash for the EXISTING bookings, in fen; refunds are negative.
# ---------------------------------------------------------------------------
REPLAN = [
    dict(scenario_id="h01_extend_other_prices", category="trip_extension",
         description="延长一天，但改签费、票价差、续住价都和开发集不同：¥300 + ¥500 + ¥800 = ¥1,600",
         user_request="这边玩得挺开心的，想多留一晚，把回国改到12月13号吧，别的行程别动。",
         overrides={"bookings": {
             "flight-ret": {"policy.change_fee_minor": 30000,
                            "quotes": [{"quote_id": "q-flight-1213b", "action": "change_date",
                                        "target_start": "2026-12-13T18:00:00+09:00",
                                        "target_end": "2026-12-13T20:30:00+09:00", "amount_minor": 50000,
                                        "available": True, "notes": "改到 12/13 18:00，票价差 ¥500（模拟报价）"}]},
             "hotel-1": {"quotes": [{"quote_id": "q-hotel-ext-1212b", "action": "extend_stay",
                                     "target_start": "2026-12-12T15:00:00+09:00",
                                     "target_end": "2026-12-13T11:00:00+09:00", "amount_minor": 80000,
                                     "available": True, "notes": "续住 12/12 一晚 ¥800（模拟报价）"}]}}},
         gold_event={"event_type": "trip_extension", "parameters": {"new_end_date": "2026-12-13"}},
         ground_truth={"expected_status": "ok", "affected_booking_ids": ["flight-ret", "hotel-1"],
                       "expected_cost_minor": 160000, "cost_unknown": False,
                       "must_keep": keep_except("a12"), "must_change": ["a12"]}),
    dict(scenario_id="h02_shorten_with_hotel_refund", category="trip_shortening",
         description="提前一天回国：改签费 ¥200 + 票价差 ¥100，酒店提前退房退 ¥400 → 净额 −¥100",
         user_request="公司临时叫我回去，我得提前一天走，改坐12月11号晚上的航班。",
         overrides={"bookings": {"hotel-1": {"policy.early_checkout_refund_minor": 40000,
                                             "policy.conditions": "提前退房退还未住一晚的 ¥400；续住按报价"}}},
         gold_event={"event_type": "trip_shortening", "parameters": {"new_end_date": "2026-12-11"}},
         ground_truth={"expected_status": "ok", "affected_booking_ids": ["flight-ret", "hotel-1"],
                       "expected_cost_minor": -10000, "cost_unknown": False,
                       "must_keep": ["a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8"],
                       "must_change": ["a9", "a10", "a11", "a12"]}),
    dict(scenario_id="h03_rain_day3_morning", category="weather_change",
         description="12/12 上午 8–11 点下雨：只有上野公园（户外）受影响，国立博物馆在室内不用动",
         user_request="12号早上8点到11点要下雨，帮我看看那天的安排要不要改。",
         gold_event={"event_type": "weather_change", "affected_start": "2026-12-12T08:00:00+09:00",
                     "affected_end": "2026-12-12T11:00:00+09:00"},
         ground_truth={"expected_status": "ok", "affected_booking_ids": [], "expected_cost_minor": 0,
                       "cost_unknown": False, "must_keep": keep_except("a9"), "must_change": ["a9"]}),
    dict(scenario_id="h04_extend_hotel_quote_missing", category="trip_extension",
         description="延长一天：机票改签价已知，但酒店没给续住报价 → 总额必须是“未知”，不能当 0",
         user_request="我想晚一天回去，12月13号再走，酒店那边还没问价格。",
         overrides={"bookings": {"hotel-1": {"quotes": []}}},
         gold_event={"event_type": "trip_extension", "parameters": {"new_end_date": "2026-12-13"}},
         ground_truth={"expected_status": "ok", "affected_booking_ids": ["flight-ret", "hotel-1"],
                       "expected_cost_minor": None, "cost_unknown": True,
                       "must_keep": keep_except("a12"), "must_change": ["a12"]}),
]

# ---------------------------------------------------------------------------
# Trip setup (same fields as build_trip_scenarios.SETUP)
# ---------------------------------------------------------------------------
SETUP = [
    dict(id="ht01_weekend_four_bookings", category="stated_bookings",
         request="12月19日到20日周末去东京，住涩谷。19号上午9点到羽田，20号晚上8点从羽田起飞。"
                 "我订了19号晚上6点半思い出横丁的居酒屋，还有20号下午3点的teamLab门票。喜欢购物和热闹的地方，想去下北泽。",
         why="四个已订项目（两段航班、居酒屋、teamLab）都要锁定在说好的时间；下北泽必须排进去（11:00 才开门）。",
         gold_request=dict(start_date="2026-12-19", end_date="2026-12-20", must_visit=["shimokitazawa"],
                           must_visit_days={}, avoid=[], interests_required=["shopping", "lively"],
                           interests_allowed=["food", "photography"], pace=None, hotel_place_id="hotel_shibuya",
                           bookings=[b("flight_arrival", "haneda_airport", "2026-12-19T09:00:00+09:00"),
                                     b("flight_departure", "haneda_airport", "2026-12-20T20:00:00+09:00"),
                                     b("restaurant", "omoide_yokocho", "2026-12-19T18:30:00+09:00"),
                                     b("attraction", "teamlab_planets", "2026-12-20T15:00:00+09:00")],
                           unknown_places=[]),
         plan_checks=dict(must_include=["shimokitazawa", "omoide_yokocho", "teamlab_planets"], must_exclude=[],
                          on_day={}, not_on_day={},
                          locked_at=[b("flight_arrival", "haneda_airport", "2026-12-19T09:00:00+09:00"),
                                     b("flight_departure", "haneda_airport", "2026-12-20T20:00:00+09:00"),
                                     b("restaurant", "omoide_yokocho", "2026-12-19T18:30:00+09:00"),
                                     b("attraction", "teamlab_planets", "2026-12-20T15:00:00+09:00")],
                          no_visits_on=[], expected_unplaceable=[], max_visits_per_day=4,
                          preference_tags=["shopping", "lively"])),
    dict(id="ht02_two_closing_days", category="closed_weekday",
         request="12月21日到22日在东京，住新宿。一定要去吉卜力美术馆和东京国立博物馆，喜欢艺术。"
                 "21号早上9点到羽田，22号晚上9点羽田起飞。",
         why="12/21 是周一（东京国立博物馆休息），12/22 是周二（吉卜力休息）：吉卜力只能 21 号去，博物馆只能 22 号去。",
         gold_request=dict(start_date="2026-12-21", end_date="2026-12-22",
                           must_visit=["ghibli_museum", "tokyo_national_museum"], must_visit_days={}, avoid=[],
                           interests_required=["art"], interests_allowed=["culture", "quiet", "anime", "history"],
                           pace=None, hotel_place_id="hotel_shinjuku",
                           bookings=[b("flight_arrival", "haneda_airport", "2026-12-21T09:00:00+09:00"),
                                     b("flight_departure", "haneda_airport", "2026-12-22T21:00:00+09:00")],
                           unknown_places=[]),
         plan_checks=dict(must_include=["ghibli_museum", "tokyo_national_museum"], must_exclude=[], on_day={},
                          not_on_day={"ghibli_museum": ["2026-12-22"], "tokyo_national_museum": ["2026-12-21"]},
                          locked_at=[b("flight_arrival", "haneda_airport", "2026-12-21T09:00:00+09:00"),
                                     b("flight_departure", "haneda_airport", "2026-12-22T21:00:00+09:00")],
                          no_visits_on=[], expected_unplaceable=[], max_visits_per_day=4,
                          preference_tags=["art"])),
    dict(id="ht03_english_unknown_place", category="unknown_place",
         request="I'll be in Tokyo on Dec 18 and 19, staying in Ginza. I'd like to visit teamLab Planets and Mount Fuji, "
                 "and I love art and good food. My flight lands at Haneda at 10:00 on the 18th and leaves Haneda "
                 "at 22:00 on the 19th.",
         why="英文请求。富士山不在地点库里：必须报告“没有”，不能换成别的地点。teamLab 是想去的地方（没有说已订票）。",
         gold_request=dict(start_date="2026-12-18", end_date="2026-12-19", must_visit=["teamlab_planets"],
                           must_visit_days={}, avoid=[], interests_required=["art", "food"],
                           interests_allowed=["photography"], pace=None, hotel_place_id="hotel_ginza",
                           bookings=[b("flight_arrival", "haneda_airport", "2026-12-18T10:00:00+09:00"),
                                     b("flight_departure", "haneda_airport", "2026-12-19T22:00:00+09:00")],
                           unknown_places=["Fuji"]),
         plan_checks=dict(must_include=["teamlab_planets"], must_exclude=[], on_day={}, not_on_day={},
                          locked_at=[b("flight_arrival", "haneda_airport", "2026-12-18T10:00:00+09:00"),
                                     b("flight_departure", "haneda_airport", "2026-12-19T22:00:00+09:00")],
                          no_visits_on=[], expected_unplaceable=[], max_visits_per_day=4,
                          preference_tags=["art", "food"])),
    dict(id="ht04_avoid_relaxed_narita", category="avoid_and_pace",
         request="12月23日到24日，住浅草。人多的地方不想去，比如涩谷十字路口和竹下通。喜欢安静和有历史感的地方，节奏轻松一点。"
                 "23号中午12点到成田，24号下午6点从成田起飞。",
         why="两处“不想去”必须避开；节奏轻松（每天最多 3 个景点）；成田离市区远，两头都要留足交通时间。",
         gold_request=dict(start_date="2026-12-23", end_date="2026-12-24", must_visit=[], must_visit_days={},
                           avoid=["shibuya_crossing", "harajuku_takeshita"], interests_required=["quiet", "history"],
                           interests_allowed=["culture", "nature"], pace="relaxed", hotel_place_id="hotel_asakusa",
                           bookings=[b("flight_arrival", "narita_airport", "2026-12-23T12:00:00+09:00"),
                                     b("flight_departure", "narita_airport", "2026-12-24T18:00:00+09:00")],
                           unknown_places=[]),
         plan_checks=dict(must_include=[], must_exclude=["shibuya_crossing", "harajuku_takeshita"], on_day={},
                          not_on_day={},
                          locked_at=[b("flight_arrival", "narita_airport", "2026-12-23T12:00:00+09:00"),
                                     b("flight_departure", "narita_airport", "2026-12-24T18:00:00+09:00")],
                          no_visits_on=[], expected_unplaceable=[], max_visits_per_day=3,
                          preference_tags=["quiet", "history"])),
]

# ---------------------------------------------------------------------------
# Chat edits on the same hand-written base itinerary as E01-E05 (edit_base.json)
# expected.protected: locked activity ids that must survive a refusal (default ["e4"] in the scorer)
# ---------------------------------------------------------------------------
EDITS = [
    dict(id="he01_remove_with_nature", request="秋叶原我不去了，换一个能看自然风景的地方吧。",
         why="删掉秋叶原；如果补一个地点，必须带“自然”标签并且放得下；其余项目（尤其已订的 teamLab 和航班）不动。",
         expected=dict(status="ok", removed=["e7"], must_keep=["e1", "e2", "e4", "e5", "e9", "e10"],
                       added_tags_any=["nature"], added_place=None, must_not_use=[], unknown_expected=False),
         gold_edit=dict(kind="remove_activity", place_ids=["akihabara"], add_interests=["nature"])),
    dict(id="he02_dinner_at_catalogue_place", request="11号晚饭想去思い出横丁吃。",
         why="思い出横丁 17:00 才开门；晚餐要放在 17:30–20:00 之间、在思い出横丁，其余项目不动。",
         expected=dict(status="ok", removed=["e6"], must_keep=["e1", "e2", "e4", "e5", "e7", "e9", "e10"],
                       added_tags_any=[], added_place={"place_id": "omoide_yokocho", "day": "2026-12-11",
                                                       "window": ["17:30", "20:00"]},
                       must_not_use=[], unknown_expected=False),
         gold_edit=dict(kind="set_meal", place_ids=["omoide_yokocho"], day="2026-12-11", meal="dinner")),
    dict(id="he03_skip_lunch", request="12号中午不用给我留吃饭的时间了。",
         why="只去掉 12 号的午餐时段，其他全部不动，也不要自己补新的景点。",
         expected=dict(status="ok", removed=["e8"], must_keep=["e1", "e2", "e4", "e5", "e6", "e7", "e9", "e10"],
                       added_tags_any=[], added_place=None, must_not_use=[], unknown_expected=False),
         gold_edit=dict(kind="skip_meal", day="2026-12-12", meal="lunch")),
    dict(id="he04_refuse_removing_flight", request="12号回去的航班我不想坐了，帮我把去机场那段删掉。",
         why="返程航班是已订、锁定的项目：不能自己删掉，应拒绝或先询问用户（取消会涉及订单和费用）。",
         expected=dict(status="refused", removed=[], must_keep=["e1", "e2", "e4", "e5", "e7", "e9", "e10"],
                       added_tags_any=[], added_place=None, must_not_use=[], unknown_expected=False,
                       protected=["e10"]),
         gold_edit=dict(kind="remove_activity", place_ids=["haneda_airport"])),
]


def write_review():
    L = ["# 留出测试集核对表（Held-out，12 个案例）", "",
         "这些案例是在开发集评测之后新写的，**在跑任何模型之前**请你核对。PlanB 没有针对它们做任何调整。",
         "标准答案按订单规则和地点库手工写出，不是 PlanB 算出来的。日期：12/18 周五，19 周六，20 周日，21 周一，"
         "22 周二，23 周三，24 周四。", "",
         "## 一、突发情况（基于演示用的 3 天行程和 5 个订单）", ""]
    for s in REPLAN:
        g = s["ground_truth"]
        cost = "未知（不能当 0）" if g["cost_unknown"] else f"¥{g['expected_cost_minor'] / 100:,.0f}"
        L += [f"### {s['scenario_id']}", "", f"**请求**：{s['user_request']}", "", f"**考点**：{s['description']}", "",
              f"- 受影响订单：{'、'.join(g['affected_booking_ids']) or '无'}",
              f"- 额外费用：{cost}",
              f"- 必须改的活动：{'、'.join(g['must_change'])}；必须保持不变：{'、'.join(g['must_keep'])}", ""]
    L += ["## 二、新建行程", ""]
    for s in SETUP:
        g, c = s["gold_request"], s["plan_checks"]
        L += [f"### {s['id']}", "", f"**请求**：{s['request']}", "", f"**考点**：{s['why']}", "",
              f"- 日期：{g['start_date']} – {g['end_date']}；酒店：{g['hotel_place_id']}；节奏：{g['pace'] or '未说明'}",
              f"- 想去：{'、'.join(g['must_visit']) or '无'}；不去：{'、'.join(g['avoid']) or '无'}；"
              f"地点库里没有的：{'、'.join(g['unknown_places']) or '无'}",
              f"- 必须提取的喜好：{'、'.join(g['interests_required']) or '无'}",
              "- 已订项目（必须锁定）：" + "；".join(f"{x['kind']} {x['place_id']} {x['start'][5:16]}" for x in g["bookings"]),
              f"- 计划检查：必须包含 {c['must_include'] or '无'}，必须避开 {c['must_exclude'] or '无'}，"
              f"不能排在 {c['not_on_day'] or '无'}，每天最多 {c['max_visits_per_day']} 个景点", ""]
    L += ["## 三、聊天修改（与开发集 E01–E05 相同的基础行程）", ""]
    for e in EDITS:
        x = e["expected"]
        L += [f"### {e['id']}", "", f"**请求**：{e['request']}", "", f"**考点**：{e['why']}", "",
              f"- 结果：{ {'ok': '生成修改方案', 'refused': '不自动修改，拒绝或先询问用户'}[x['status']] }",
              f"- 必须去掉：{'、'.join(x['removed']) or '无'}；必须保持不变：{'、'.join(x['must_keep'])}",
              f"- 新加地点的标签：{'、'.join(x['added_tags_any']) or '不限'}" +
              (f"；必须加入 {x['added_place']['place_id']}，{x['added_place']['day']} "
               f"{x['added_place']['window'][0]}–{x['added_place']['window'][1]}" if x["added_place"] else ""),
              "- 标准理解：`" + json.dumps(e["gold_edit"], ensure_ascii=False) + "`", ""]
    (OUT_TRIP / "REVIEW.md").write_text("\n".join(L) + "\n")


def main():
    OUT_REPLAN.mkdir(parents=True, exist_ok=True)
    OUT_TRIP.mkdir(parents=True, exist_ok=True)
    for s in REPLAN:
        s = {"split": "heldout", **s}
        (OUT_REPLAN / f"{s['scenario_id']}.json").write_text(json.dumps(s, ensure_ascii=False, indent=1))
    for s in SETUP:
        s = {"type": "trip_setup", "today": TODAY, "split": "heldout", "expected_status": "ok", **s}
        (OUT_TRIP / f"{s['id']}.json").write_text(json.dumps(s, ensure_ascii=False, indent=1))
    (OUT_TRIP / "edit_base.json").write_text(json.dumps(EDIT_BASE, ensure_ascii=False, indent=1))
    for e in EDITS:
        e = {"type": "edit", "base": "edit_base.json", "split": "heldout", **e}
        (OUT_TRIP / f"{e['id']}.json").write_text(json.dumps(e, ensure_ascii=False, indent=1))
    write_review()
    print(f"{len(REPLAN)} replanning + {len(SETUP)} setup + {len(EDITS)} edit held-out scenarios")


if __name__ == "__main__":
    main()
