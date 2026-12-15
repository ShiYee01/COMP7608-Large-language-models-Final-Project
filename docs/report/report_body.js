// Text of the final report. Tables are filled from numbers.json by the helpers in make_report.js.
// Held-out and ablation sentences that quote numbers also read numbers.json, so no figure is typed twice.
exports.build = (R) => {
  const { N, P, H1, H2, bullet, figure, successTable, costTable, tripCostTable, ablationTable, s, caption } = R;
  const d3 = s(N, 'dev', '3b', 'replan'), d5 = s(N, 'dev', '550b', 'replan');
  const t3 = s(N, 'dev', '3b', 'trip'), t5 = s(N, 'dev', '550b', 'trip');
  const g = N.ablation.gold_dev;
  const heldReady = s(N, 'heldout', '3b', 'replan') && s(N, 'heldout', '550b', 'replan')
    && s(N, 'heldout', '3b', 'trip') && s(N, 'heldout', '550b', 'trip');
  const HO = require('./report_heldout.js');

  return [
    // ------------------------------------------------------------------ Abstract
    H1('Abstract'),
    P('Travel plans often break: it rains, a museum is closed, a train is late, or the traveller wants to stay one more day. ' +
      'Fixing the plan touches bookings and money, so a wrong answer has a real cost. A common idea is to give the whole problem ' +
      'to a large language model (LLM). This project tests a different split. In PlanB, the LLM only reads the traveller\'s ' +
      'message and turns it into a small structured request. Ordinary code then checks the plan, repairs it locally, works out ' +
      'which bookings are affected, and computes the extra cost exactly. The traveller sees a preview and approves it. ' +
      'I compare PlanB with two LLM-only baselines on a simulated Tokyo trip, using a small model (Qwen2.5-3B on a laptop CPU) ' +
      'and a large model (Nemotron 3 Ultra, 550B parameters). On the 23 development cases, PlanB solved ' +
      `${d3.planb.success} replanning cases with the small model, against ${d3.direct.success} and ${d3.structured.success} for the baselines, ` +
      `and ${d5.planb.success} with the large model, against ${d5.direct.success} and ${d5.structured.success}. ` +
      `It used about one fifth of the tokens. Even the large model forgot a change fee in its own cost answers, while PlanB's cost was exact in every case it read correctly. ` +
      (heldReady ? HO.abstractSentence(N) + ' ' : '') +
      (s(N, 'ablation', 'llmcost_550b_dev') ? `When the LLM was given a correct plan and asked only for the cost, the large model got every known cost right, but the small model got none (${s(N, 'ablation', 'llmcost_3b_dev', 'planb_gold_llmcost')} and ${s(N, 'ablation', 'llmcost_3b_heldout', 'planb_gold_llmcost')}). ` : '') +
      'Almost every remaining PlanB error came from the LLM misreading the request, which suggests where the next effort should go.'),

    // ------------------------------------------------------------------ 1 Introduction
    H1('1. Introduction'),
    P('A trip plan is a set of activities with times, places and bookings. When something changes during the trip, the plan has ' +
      'to change too, and the traveller wants three answers quickly: what should I do now, which of my bookings must I change, and ' +
      'how much extra will it cost? The first answer needs common sense and language. The other two need exact facts: fees, fare ' +
      'differences, refund rules and opening hours.'),
    P('LLMs are good at the first part and can also produce a plausible plan. But plausible is not the same as correct. In this ' +
      'project\'s first evaluation, a traveller said "I want to stay one more day and come back on 13 December". The correct extra ' +
      'cost was ¥1,150: a ¥200 flight change fee, a ¥350 fare difference and ¥600 for one more hotel night. Both LLM-only baselines ' +
      'with the 550B model answered ¥950. They forgot the change fee, although it was written in the booking data they were given. ' +
      'The plan itself was fine; the money was wrong. A traveller who trusts that answer is surprised at the airline counter.'),
    P('The question of this project is therefore: **if the LLM does only the language part and code does the checking and the ' +
      'arithmetic, is the result more reliable than asking the LLM to do everything, and does this still hold with a small model?** ' +
      'To answer it I built PlanB, a working travel copilot with three features (setting up a trip from a paragraph, editing it by ' +
      'chat, and replanning after a disruption), and evaluated it against two LLM-only baselines on two models.'),
    P('The project makes four contributions. First, a design that gives the LLM one small job (parsing) and keeps every check and ' +
      'every number in code, with "unknown" kept as unknown instead of being guessed. Second, an evaluation with 35 hand-written ' +
      'cases: 23 used during development and 12 held-out cases written and frozen before any model was run on them. Third, ' +
      'ablations that remove the validator, the local repair and the cost engine one at a time. Fourth, an error analysis that ' +
      'shows where the remaining errors come from, and a small cross-check that targets them.'),

    // ------------------------------------------------------------------ 2 Related work
    H1('2. Related Work'),
    P('**Travel planning with LLMs.** TravelPlanner (Xie et al., 2024) is a benchmark for multi-day travel planning with tools ' +
      'and many constraints. Its authors report that even GPT-4 reached a final pass rate of only 0.6%, mainly because the model ' +
      'lost track of constraints. PlanB looks at a smaller but common part of the same problem: changing an existing plan with ' +
      'real bookings, where the cost has to be exact.'),
    P('**Letting code do the exact part.** PAL (Gao et al., 2022) asks the LLM to write a program and lets a Python interpreter ' +
      'compute the answer, which removes many arithmetic mistakes. Toolformer (Schick et al., 2023) teaches a model to call tools ' +
      'such as a calculator. LLM+P (Liu et al., 2023) uses the LLM to translate a planning problem into a formal language (PDDL) and ' +
      'lets a classical planner solve it. PlanB follows the same idea as LLM+P: the LLM translates natural language into a typed ' +
      'request, and deterministic code plans and computes.'),
    P('**LLM agents.** ReAct (Yao et al., 2023) lets the model reason and act in turns, calling tools as it goes. PlanB is ' +
      'deliberately less flexible: the control flow is fixed in code and the LLM is called once per request. This costs some ' +
      'generality but makes every step checkable, and it keeps the number of LLM calls and tokens small, which matters for a ' +
      'small local model. PlanB also adds a step that these works do not focus on: the user sees a preview and must approve it ' +
      'before anything is saved.'),

    // ------------------------------------------------------------------ 3 System design
    H1('3. System Design'),
    P('Figure 1 shows how the work is split. The LLM has two small jobs: it turns the traveller\'s message into a typed request, ' +
      'and it may phrase the final explanation. Everything that has a right or wrong answer is done by code: checking a plan ' +
      'against opening hours, travel times, bookings and the event; repairing the plan; finding the affected bookings; and ' +
      'computing the cost. The traveller makes the decisions: they confirm the read-back of their request and approve a change ' +
      'before it is committed.'),
    ...figure('fig1_architecture.png', 560, 215, 'Figure 1. PlanB splits the work between the LLM (reading), code (checking, repairing, costing) and the traveller (approving).'),
    P('**Trip setup.** The traveller writes one paragraph, for example dates, hotel area, flights, two bookings and places they ' +
      'want to see. The LLM fills a `TripRequest` object. PlanB shows a read-back, including anything it could not read, and the ' +
      'planner then builds a day plan that keeps every booking at its time, fits the must-see places, leaves meal slots and adds ' +
      'suggestions that match the stated interests.'),
    P('**Chat edits.** Messages such as "I don\'t want to go to Senso-ji any more" or "add dinner at Omoide Yokocho on Friday" ' +
      'become an edit request. The edit engine returns up to three options, each checked by the validator. If the day is full it ' +
      'asks with concrete choices, and it refuses to remove a booked item such as a flight.'),
    P('**Replanning.** A message such as "heavy rain from 8 am to 1 pm tomorrow" becomes a `DisruptionEvent` with a type and a ' +
      'time window. The repair module runs a bounded beam search (width 6) over local actions for each affected activity: keep, ' +
      'shift, move to another day, replace with a similar place, or remove. Candidates are ranked by the number of hard violations ' +
      'first and by how much they disturb the original plan second. The booking-impact module lists the bookings the traveller ' +
      'has to act on, and the cost engine adds up the fees, fare differences and refunds from the booking policies and quotes. If ' +
      'a needed price is missing, the cost is "unknown" and the missing item is named. A plan that cannot be fixed without ' +
      'breaking a locked booking is reported as infeasible, together with what the traveller could relax.'),

    // ------------------------------------------------------------------ 4 Implementation
    H1('4. Implementation'),
    P('PlanB is written in Python 3.13 with Pydantic models for every object that crosses the LLM boundary, so a malformed reply ' +
      'is caught at once. The core package has about 3,500 lines and 73 unit tests. The demo is a Streamlit app. The LLM adapter ' +
      'speaks the OpenAI-compatible API, so the same code runs against a local llama-cpp server or a hosted model, and every reply ' +
      'is cached so that the evaluation can be re-scored without new calls.'),
    P('The world is a simulated Tokyo: 47 places (24 of them in the base catalogue used for replanning) with opening hours, closing days and tags, a travel-time matrix, and sample ' +
      'flights, hotels, restaurants and tickets with change fees, refund rules and price quotes. All data is simulated and ' +
      'marked as such in the app.'),
    P('Three implementation rules matter for reliability. Money is stored as integers in the smallest currency unit, so there is ' +
      'no rounding. A missing price is `None`, never 0, and any sum that includes `None` is unknown. The cost metric is the extra ' +
      'cash the traveller pays because existing bookings change; money lost on a non-refundable booking is shown separately as ' +
      '"forfeited". Finally, changes go through preview, approve and commit with a revision check, and approving never changes a ' +
      'real booking: PlanB only reminds the traveller what to rebook.'),

    // ------------------------------------------------------------------ 5 Experimental setup
    H1('5. Experimental Setup'),
    P('**Cases.** The development set has 23 cases: 10 replanning cases (rain, closures, delays, a longer or shorter trip, a ' +
      'conflicting reservation; two of them are infeasible and one has an unknown cost), 8 trip setups and 5 chat edits. I wrote ' +
      'them while building the system, so the system may be tuned to them. The held-out set has 12 new cases (4 of each kind) ' +
      'that I wrote and checked after the system was frozen and before any model saw them. They use new dates, areas and ' +
      'bookings and lean towards cost: several fees together, a hotel refund, an unknown hotel price, a place outside the ' +
      'catalogue, and a request to remove a flight that must be refused. Every case has hand-written ground truth.'),
    P('**Methods.** All four methods get the same facts: the trip, the bookings with their policies and quotes, the place ' +
      'catalogue and the request. _Direct LLM_ also gets the travel matrix and returns the whole new plan, the affected bookings ' +
      'and the cost. _LLM + rules_ is the same, plus the full list of booking and cost rules and a checklist in the prompt. ' +
      '_PlanB_ makes one LLM call to parse the request and does the rest in code. _PlanB + correct request_ runs PlanB\'s code ' +
      'on the hand-written correct request; it uses no LLM and shows what the code part can do on its own.'),
    P(`**Models.** Qwen2.5-3B-Instruct (4-bit, run with llama-cpp on 4 CPU threads of a laptop) and Nemotron 3 Ultra (550B ` +
      'total, 55B active parameters, a reasoning model) through the OpenRouter free tier. Temperature is 0 for both. For the ' +
      'large model the output budget was raised to 16,000 tokens for every method, because its hidden reasoning counts against it.'),
    P('**Metrics.** A replanning case succeeds only if the status is right, the plan has no hard violation, every activity that ' +
      'should stay is unchanged, the set of affected bookings is exact, and the cost is correct to ¥1 (or "unknown" when it is ' +
      'unknown). An infeasible case succeeds if the method refuses to give an unsafe plan. A trip setup succeeds only if every ' +
      'check passes: the request was read correctly and the plan is feasible, keeps the bookings at their times and respects ' +
      'must-see, avoid and pace. A chat edit succeeds if every option is feasible, keeps the locked items and at least one does ' +
      'what was asked. I also report the exact-cost rate over cases with a known cost, tokens per case and time per case. The ' +
      'same scorer and the same validator judge every method.'),

    // ------------------------------------------------------------------ 6 Results
    H1('6. Results'),
    H2('6.1 Development set'),
    P('Table 1 gives the success counts on the development set. With the small model, both baselines almost always failed: ' +
      `${d3.direct.success} and ${d3.structured.success} replanning cases, ${t3.direct.setup.success} trip setups and ${t3.direct.edit.success} edits. ` +
      'Their plans broke opening hours and travel times, and adding the rules did not help, because a long rule list in a ' +
      `20,000-token prompt is too much for a 3B model. PlanB reached ${d3.planb.success}, ${t3.planb.setup.success} and ${t3.planb.edit.success} with the same model. ` +
      `With the large model the baselines became good planners: ${d5.structured.success} replanning cases and every setup and edit ` +
      `for LLM + rules. PlanB solved ${d5.planb.success}, ${t5.planb.setup.success} and ${t5.planb.edit.success}.`),
    caption('Table 1. Development set: cases solved out of 10 replanning cases, 8 trip setups and 5 chat edits, for each model. PlanB + correct request uses no LLM, so its numbers do not depend on the model.'),
    successTable('dev', ['direct', 'structured', 'planb', 'planb_gold']),
    P(''),
    P(`**Money is where the large model still fails.** Table 2 shows the exact-cost rate on the 7 replanning cases with a known cost. ` +
      `With the 550B model, Direct LLM got ${s(N, 'dev', '550b', 'cost', 'direct')} right and LLM + rules ${s(N, 'dev', '550b', 'cost', 'structured')}. ` +
      'The errors were not random: in 3 of the 4 baseline answers where a change fee applied, the fee was missing. Direct LLM also ' +
      'answered "unknown" twice when the right answer was ¥0. PlanB\'s cost engine was exact whenever the request was read ' +
      `correctly: ${s(N, 'dev', '550b', 'cost', 'planb')} with the large model and ${s(N, 'dev', '3b', 'cost', 'planb')} with the small one, where the one miss was a case in which it asked for more information instead of answering.`),
    caption('Table 2. Replanning on the development set: exact cost (cases with a known cost), average tokens and time per case.'),
    costTable(),
    P(''),
    P('PlanB is also much cheaper, because its LLM does not need to read the travel matrix or write a whole plan. It used about ' +
      'one fifth of the tokens of a baseline for replanning, and between a fifth and an eighth for trip setup and edits (Table 3). On the laptop ' +
      'CPU this is the difference between about 45 seconds and 8 minutes per request (Figure 2).'),
    caption('Table 3. Trip setup and chat edits on the development set: average tokens per case.'),
    tripCostTable(),
    ...figure('fig3_small_model_cost.png', 520, 186, 'Figure 2. Tokens and seconds per request for each method with the small model on a laptop CPU (development set).'),

    H2('6.2 Held-out set'),
    ...(heldReady ? HO.heldoutSection(R) : [P('[Held-out results are added when both runs have finished.]')]),

    // ------------------------------------------------------------------ 7 Ablations
    H1('7. Ablations'),
    P('Each ablation removes one part of PlanB and keeps the scorer the same. A1 and A2 run on the correct requests, so they ' +
      'need no LLM and show the effect of the code alone.'),
    P(`**A1: no validator.** The beam search no longer ranks candidates by hard violations and the final check is skipped. ` +
      `Success fell from ${g.planb_gold.success} to ${g.planb_gold_novalid.success}, with ${g.planb_gold_novalid.violations.toFixed(2)} hard violations per plan. ` +
      'The search still finds good plans, but without the validator it cannot tell them from bad ones, and the cost of the ' +
      'chosen plan can also become wrong because a different set of bookings is touched.'),
    P(`**A2: no local repair.** Every affected activity is simply removed. Success stayed at ${g.planb_gold_norepair.success}, because a plan with ` +
      'fewer activities is still feasible and our success metric does not punish deletion. To show what repair adds, I counted ' +
      `the original activities missing from the new plan: ${Math.round(g.planb_gold_norepair.dropped * 8)} on the 8 solvable cases without repair, against ` +
      `${Math.round(g.planb_gold.dropped * 8)} with repair. This count was added after the runs and is descriptive only.`),
    ...(N.ablation.gold_heldout_550b ? [P(`On the held-out set the picture was the same: without the validator ` +
      `${N.ablation.gold_heldout_550b.planb_gold_novalid.success} cases were solved (one plan kept activities after the shortened trip, one left an ` +
      `outdoor activity in the rain), and without repair ${Math.round(N.ablation.gold_heldout_550b.planb_gold_norepair.dropped * 4)} activities ` +
      `were deleted against ${Math.round(N.ablation.gold_heldout_550b.planb_gold.dropped * 4)} with repair.`)] : []),
    caption('Table 5. Ablations A1 and A2 on the development replanning cases, using the correct request (no LLM).'),
    ablationTable(),
    ...figure('fig4_ablation.png', 480, 171, 'Figure 4. Removing the validator breaks plans; removing local repair keeps plans feasible but deletes many more activities.'),
    ...HO.ablationA3(R),
    ...HO.crossCheck(R),

    // ------------------------------------------------------------------ 8 Error analysis
    H1('8. Error Analysis'),
    P('I read every failed PlanB case in the raw outputs. With the correct request, PlanB\'s code solved every development case ' +
      '(Table 1, last row), so every PlanB failure on the development set started with the LLM misreading the request. ' +
      'The same holds on the held-out set, with one exception: the request to delete a booked flight (he04, Section 6.2), which ' +
      'is a gap in PlanB\'s design rather than a reading error.'),
    P('**The small model misread times and flights.** In the replanning set it read "heavy rain from 8 am to 1 pm" as 8 to 12, ' +
      'so the repair left one activity in the last hour of rain. In another case it returned no end time for "I cannot arrive ' +
      'before 10:30", so PlanB asked for more information; this is safe but counted as a failure. In trip setup, the most ' +
      'common error was a missed departure flight (4 of 8 cases). It also read November instead of December, took "arrive at ' +
      'Haneda at 15:30" as the time of a sushi booking, and added landmarks the traveller never named. In one edit it mapped the ' +
      'traveller\'s own tempura restaurant to Senso-ji, a temple in the catalogue.'),
    P('**The small model also found a bug in my planner.** After a misread departure time, the planner put one of its own ' +
      'suggestions right before the lunch slot. When the lunch slot was later dropped, there was not enough time left to reach the ' +
      'airport. Correct requests never trigger this, so the large model\'s run did not show it. I fixed it by removing any ' +
      'PlanB-suggested stop that causes a hard violation (the traveller\'s own places and bookings are never removed), added a ' +
      'regression test, and re-scored both runs from the cache; no success count changed.'),
    P('**The rule-based reader has limits too.** The cross-check uses a simple pattern reader as a second opinion. It only ' +
      'recognises a flight when the message uses words such as "land" or "take off"; "arrive at Narita" alone is not enough. ' +
      'It can add a missed flight or fix the dates, but it cannot catch every error, and it always asks the traveller to confirm ' +
      'rather than silently changing the request.'),

    // ------------------------------------------------------------------ 9 Limitations
    H1('9. Limitations'),
    P('The evaluation is small. With 23 development and 12 held-out cases, a difference of one or two cases is not statistically ' +
      'meaningful, and I report counts rather than claiming significance. All cases and their ground truth were written by me, ' +
      'the system author; the held-out set reduces but does not remove this bias. The world is a simulated Tokyo with synthetic ' +
      'travel times and prices, and only Chinese and English requests were tested. Only two models were used, and the large one ' +
      'ran on a free tier whose availability and speed change over time, so its latency numbers are only indicative. Finally, ' +
      'PlanB handles the six event types it was built for; a request outside them is turned into a question, not a plan. ' +
      'The held-out set also showed that a chat request to delete a booked item is not routed to the edit engine and not ' +
      'explained to the traveller; this is left for future work.'),

    // ------------------------------------------------------------------ 10 Lessons and conclusion
    H1('10. Lessons Learned and Conclusion'),
    P('**LLMs are not always right, even large ones.** The 550B model wrote good plans, but still forgot fees that were written ' +
      'in its input. When the answer is a sum of money, a plausible answer is not good enough, and the only way to be sure is to ' +
      'compute it.'),
    P('**Prompt rules are not enough.** Writing the cost rules and a checklist into the prompt helped the large model a lot, but ' +
      'it still missed a fee, and it did not help the small model at all. A rule in a prompt is a request; a rule in code is a ' +
      'guarantee.'),
    P('**Give the LLM a small job.** When the LLM only reads the request, a 3B model on a laptop gets most cases right, at a fifth ' +
      'of the tokens, and every remaining error is in one place, the reading, where it can be shown to the traveller and ' +
      'corrected. This also tells me where to improve next: a better reader, a read-back the traveller confirms, and cross-checks ' +
      'like the one in Section 7. The A3 ablation points the same way from the other side: the large model, which made money ' +
      'errors when it did everything at once, computed every cost correctly when the cost was its only job.'),
    P('In short, combining the LLM with code worked better than either alone. The LLM handles the language, the code handles the ' +
      'facts, and the traveller keeps the final say.'),

    // ------------------------------------------------------------------ References
    H1('References'),
    ...[
      'Gao, L., Madaan, A., Zhou, S., et al. (2022). PAL: Program-aided Language Models. arXiv:2211.10435.',
      'Liu, B., Jiang, Y., Zhang, X., et al. (2023). LLM+P: Empowering Large Language Models with Optimal Planning Proficiency. arXiv:2304.11477.',
      'Schick, T., Dwivedi-Yu, J., Dessì, R., et al. (2023). Toolformer: Language Models Can Teach Themselves to Use Tools. arXiv:2302.04761.',
      'Xie, J., Zhang, K., Chen, J., et al. (2024). TravelPlanner: A Benchmark for Real-World Planning with Language Agents. ICML 2024. arXiv:2402.01622.',
      'Yao, S., Zhao, J., Yu, D., et al. (2023). ReAct: Synergizing Reasoning and Acting in Language Models. ICLR 2023. arXiv:2210.03629.',
    ].map(R.ref),

    // ------------------------------------------------------------------ Appendix
    H1('Appendix A. Changes Made After Seeing Results'),
    P('To keep the evaluation honest, every change made after a model run is listed here. Each one was applied to all methods, ' +
      'and the affected runs were re-scored from cached replies.'),
    ...HO.postHocList(R).map(bullet),
    H1('Appendix B. Example Case'),
    P('Development case s01, "I want to stay one more day and come back on 13 December". Ground truth: status ok; affected ' +
      'bookings: the return flight and the hotel; extra cost ¥1,150 (¥200 change fee + ¥350 fare difference + ¥600 one more ' +
      'night); every activity before the old return day must stay unchanged. PlanB\'s LLM returned one event, ' +
      '`trip_extension` with the new end date. The code moved only the return flight, flagged both bookings, computed ¥1,150 ' +
      'with its three parts, and showed a reminder that the traveller must rebook with the airline and the hotel themselves.'),
    P('The code, all cases, raw model outputs and notes for every run are in the repository linked on the first page.'),
  ];
};
