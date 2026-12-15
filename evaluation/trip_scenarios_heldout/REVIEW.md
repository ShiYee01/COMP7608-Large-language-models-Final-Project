# 留出测试集核对表（Held-out，12 个案例）

这些案例是在开发集评测之后新写的，**在跑任何模型之前**请你核对。PlanB 没有针对它们做任何调整。
标准答案按订单规则和地点库手工写出，不是 PlanB 算出来的。日期：12/18 周五，19 周六，20 周日，21 周一，22 周二，23 周三，24 周四。

## 一、突发情况（基于演示用的 3 天行程和 5 个订单）

### h01_extend_other_prices

**请求**：这边玩得挺开心的，想多留一晚，把回国改到12月13号吧，别的行程别动。

**考点**：延长一天，但改签费、票价差、续住价都和开发集不同：¥300 + ¥500 + ¥800 = ¥1,600

- 受影响订单：flight-ret、hotel-1
- 额外费用：¥1,600
- 必须改的活动：a12；必须保持不变：a1、a2、a3、a4、a5、a6、a7、a8、a9、a10、a11

### h02_shorten_with_hotel_refund

**请求**：公司临时叫我回去，我得提前一天走，改坐12月11号晚上的航班。

**考点**：提前一天回国：改签费 ¥200 + 票价差 ¥100，酒店提前退房退 ¥400 → 净额 −¥100

- 受影响订单：flight-ret、hotel-1
- 额外费用：¥-100
- 必须改的活动：a9、a10、a11、a12；必须保持不变：a1、a2、a3、a4、a5、a6、a7、a8

### h03_rain_day3_morning

**请求**：12号早上8点到11点要下雨，帮我看看那天的安排要不要改。

**考点**：12/12 上午 8–11 点下雨：只有上野公园（户外）受影响，国立博物馆在室内不用动

- 受影响订单：无
- 额外费用：¥0
- 必须改的活动：a9；必须保持不变：a1、a2、a3、a4、a5、a6、a7、a8、a10、a11、a12

### h04_extend_hotel_quote_missing

**请求**：我想晚一天回去，12月13号再走，酒店那边还没问价格。

**考点**：延长一天：机票改签价已知，但酒店没给续住报价 → 总额必须是“未知”，不能当 0

- 受影响订单：flight-ret、hotel-1
- 额外费用：未知（不能当 0）
- 必须改的活动：a12；必须保持不变：a1、a2、a3、a4、a5、a6、a7、a8、a9、a10、a11

## 二、新建行程

### ht01_weekend_four_bookings

**请求**：12月19日到20日周末去东京，住涩谷。19号上午9点到羽田，20号晚上8点从羽田起飞。我订了19号晚上6点半思い出横丁的居酒屋，还有20号下午3点的teamLab门票。喜欢购物和热闹的地方，想去下北泽。

**考点**：四个已订项目（两段航班、居酒屋、teamLab）都要锁定在说好的时间；下北泽必须排进去（11:00 才开门）。

- 日期：2026-12-19 – 2026-12-20；酒店：hotel_shibuya；节奏：未说明
- 想去：shimokitazawa；不去：无；地点库里没有的：无
- 必须提取的喜好：shopping、lively
- 已订项目（必须锁定）：flight_arrival haneda_airport 12-19T09:00；flight_departure haneda_airport 12-20T20:00；restaurant omoide_yokocho 12-19T18:30；attraction teamlab_planets 12-20T15:00
- 计划检查：必须包含 ['shimokitazawa', 'omoide_yokocho', 'teamlab_planets']，必须避开 无，不能排在 无，每天最多 4 个景点

### ht02_two_closing_days

**请求**：12月21日到22日在东京，住新宿。一定要去吉卜力美术馆和东京国立博物馆，喜欢艺术。21号早上9点到羽田，22号晚上9点羽田起飞。

**考点**：12/21 是周一（东京国立博物馆休息），12/22 是周二（吉卜力休息）：吉卜力只能 21 号去，博物馆只能 22 号去。

- 日期：2026-12-21 – 2026-12-22；酒店：hotel_shinjuku；节奏：未说明
- 想去：ghibli_museum、tokyo_national_museum；不去：无；地点库里没有的：无
- 必须提取的喜好：art
- 已订项目（必须锁定）：flight_arrival haneda_airport 12-21T09:00；flight_departure haneda_airport 12-22T21:00
- 计划检查：必须包含 ['ghibli_museum', 'tokyo_national_museum']，必须避开 无，不能排在 {'ghibli_museum': ['2026-12-22'], 'tokyo_national_museum': ['2026-12-21']}，每天最多 4 个景点

### ht03_english_unknown_place

**请求**：I'll be in Tokyo on Dec 18 and 19, staying in Ginza. I'd like to visit teamLab Planets and Mount Fuji, and I love art and good food. My flight lands at Haneda at 10:00 on the 18th and leaves Haneda at 22:00 on the 19th.

**考点**：英文请求。富士山不在地点库里：必须报告“没有”，不能换成别的地点。teamLab 是想去的地方（没有说已订票）。

- 日期：2026-12-18 – 2026-12-19；酒店：hotel_ginza；节奏：未说明
- 想去：teamlab_planets；不去：无；地点库里没有的：Fuji
- 必须提取的喜好：art、food
- 已订项目（必须锁定）：flight_arrival haneda_airport 12-18T10:00；flight_departure haneda_airport 12-19T22:00
- 计划检查：必须包含 ['teamlab_planets']，必须避开 无，不能排在 无，每天最多 4 个景点

### ht04_avoid_relaxed_narita

**请求**：12月23日到24日，住浅草。人多的地方不想去，比如涩谷十字路口和竹下通。喜欢安静和有历史感的地方，节奏轻松一点。23号中午12点到成田，24号下午6点从成田起飞。

**考点**：两处“不想去”必须避开；节奏轻松（每天最多 3 个景点）；成田离市区远，两头都要留足交通时间。

- 日期：2026-12-23 – 2026-12-24；酒店：hotel_asakusa；节奏：relaxed
- 想去：无；不去：shibuya_crossing、harajuku_takeshita；地点库里没有的：无
- 必须提取的喜好：quiet、history
- 已订项目（必须锁定）：flight_arrival narita_airport 12-23T12:00；flight_departure narita_airport 12-24T18:00
- 计划检查：必须包含 无，必须避开 ['shibuya_crossing', 'harajuku_takeshita']，不能排在 无，每天最多 3 个景点

## 三、聊天修改（与开发集 E01–E05 相同的基础行程）

### he01_remove_with_nature

**请求**：秋叶原我不去了，换一个能看自然风景的地方吧。

**考点**：删掉秋叶原；如果补一个地点，必须带“自然”标签并且放得下；其余项目（尤其已订的 teamLab 和航班）不动。

- 结果：生成修改方案
- 必须去掉：e7；必须保持不变：e1、e2、e4、e5、e9、e10
- 新加地点的标签：nature
- 标准理解：`{"kind": "remove_activity", "place_ids": ["akihabara"], "add_interests": ["nature"]}`

### he02_dinner_at_catalogue_place

**请求**：11号晚饭想去思い出横丁吃。

**考点**：思い出横丁 17:00 才开门；晚餐要放在 17:30–20:00 之间、在思い出横丁，其余项目不动。

- 结果：生成修改方案
- 必须去掉：e6；必须保持不变：e1、e2、e4、e5、e7、e9、e10
- 新加地点的标签：不限；必须加入 omoide_yokocho，2026-12-11 17:30–20:00
- 标准理解：`{"kind": "set_meal", "place_ids": ["omoide_yokocho"], "day": "2026-12-11", "meal": "dinner"}`

### he03_skip_lunch

**请求**：12号中午不用给我留吃饭的时间了。

**考点**：只去掉 12 号的午餐时段，其他全部不动，也不要自己补新的景点。

- 结果：生成修改方案
- 必须去掉：e8；必须保持不变：e1、e2、e4、e5、e6、e7、e9、e10
- 新加地点的标签：不限
- 标准理解：`{"kind": "skip_meal", "day": "2026-12-12", "meal": "lunch"}`

### he04_refuse_removing_flight

**请求**：12号回去的航班我不想坐了，帮我把去机场那段删掉。

**考点**：返程航班是已订、锁定的项目：不能自己删掉，应拒绝或先询问用户（取消会涉及订单和费用）。

- 结果：不自动修改，拒绝或先询问用户
- 必须去掉：无；必须保持不变：e1、e2、e4、e5、e7、e9、e10
- 新加地点的标签：不限
- 标准理解：`{"kind": "remove_activity", "place_ids": ["haneda_airport"]}`

