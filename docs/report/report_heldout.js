// Held-out, A3 and cross-check paragraphs. Counts are read from numbers.json; the descriptions of individual
// failures come from the raw outputs and are recorded in each result folder's NOTES.md.
const s = (o, ...keys) => keys.reduce((v, k) => (v == null ? v : v[k]), o);

exports.abstractSentence = (N) => {
  const r3 = s(N, 'heldout', '3b', 'replan'), r5 = s(N, 'heldout', '550b', 'replan');
  return `On 12 held-out cases written before any model run, the pattern repeated: PlanB solved ${r5.planb.success} replanning cases with the large model ` +
    `and ${r3.planb.success} with the small one, while the baselines again failed mostly on the money.`;
};

exports.heldoutSection = (R) => {
  const { N, P, caption, successTable, figure } = R;
  const r3 = s(N, 'heldout', '3b', 'replan'), r5 = s(N, 'heldout', '550b', 'replan');
  const t3 = s(N, 'heldout', '3b', 'trip'), t5 = s(N, 'heldout', '550b', 'trip');
  return [
    P('Table 4 and Figure 3 show the 12 held-out cases. The held-out set was frozen before any model saw it, and nothing in ' +
      'the code, prompts or scorer was changed for these runs. With four cases of each kind, the numbers can only show whether ' +
      'the development-set pattern repeats.'),
    caption('Table 4. Held-out set: cases solved out of 4 replanning cases, 4 trip setups and 4 chat edits. The cross-check only applies to trip setup and edits.'),
    successTable('heldout', ['direct', 'structured', 'planb', 'planb_xcheck', 'planb_gold']),
    P(''),
    ...figure('fig2_success.png', 540, 218, 'Figure 3. Cases solved by each method on the development set (23 cases) and the held-out set (12 cases), all three tasks together.'),
    P(`**The large model's baselines failed on money again.** Direct LLM solved ${r5.direct.success} replanning cases and LLM + rules ${r5.structured.success}. ` +
      'Their plans had no hard violations. In "stay one more night", Direct LLM said the flight change fee and fare difference were ' +
      '¥500 together, but ¥500 was only the fare difference, so the ¥300 fee was missing. In "leave one day early" it called the ' +
      '¥100 fare difference a change fee and left out the real ¥200 fee. For rain on the last morning, both baselines answered ' +
      '"unknown" although no booking was affected and the answer was ¥0. PlanB read all four requests correctly, so its costs were ' +
      `exact (${s(N, 'heldout', '550b', 'cost', 'planb')} known costs), at ${Math.round(r5.planb.tokens / 100) / 10}k tokens per case against ${Math.round(r5.direct.tokens / 100) / 10}k for Direct LLM.`),
    P(`**The small model's baselines did not produce a cost at all.** With Qwen2.5-3B, Direct LLM and LLM + rules solved ` +
      `${r3.direct.success} and ${r3.structured.success} replanning cases. They returned no amount in any case with a known cost, and they left activities ` +
      `after the new end of the trip or inside the rain. PlanB solved ${r3.planb.success}. Its one failure repeats a development-set error: for ` +
      '"rain from 8 to 11 on the 12th" the model gave the start time but no end time, so PlanB asked for more information instead of ' +
      `guessing. In trip setup, PlanB with the small model solved ${t3.planb.setup.success}; it again missed departure flights and bookings that ` +
      `were stated in words. The baselines solved ${t3.direct.setup.success} and ${t3.structured.setup.success}.`),
    P('**One held-out case exposed a real gap in PlanB.** In he04 the traveller asks to delete the return-flight leg. The correct ' +
      'answer is to refuse or ask, because the flight is a booking. PlanB is scored as correct with the large model, but not for the ' +
      'right reason. The message does not contain PlanB\'s edit keywords, so it went to the disruption parser, which read it as a ' +
      'reservation change and asked for "the new reservation time". With the correct request, the edit engine answered that the ' +
      'airport "is not in the trip", because it only removes visits and meals. Both answers are safe, since nothing is deleted, but ' +
      'neither tells the traveller why. With the small model it was worse: the request was read as "shorten the trip to the 12th", ' +
      'which is already the last day, and PlanB offered a plan with no changes. Judged on the message, PlanB would be 3 of 4 on ' +
      'held-out edits with the large model. I did not change the code after seeing this; it is listed as future work.'),
  ];
};

exports.ablationA3 = (R) => {
  const { N, P } = R;
  const a = N.ablation;
  const c3d = s(a, 'llmcost_3b_dev', 'planb_gold_llmcost'), c3h = s(a, 'llmcost_3b_heldout', 'planb_gold_llmcost');
  const c5d = s(a, 'llmcost_550b_dev', 'planb_gold_llmcost'), c5h = s(a, 'llmcost_550b_heldout', 'planb_gold_llmcost');
  const intro = '**A3: the LLM computes the cost.** Here PlanB runs on the correct request, so the plan and the list of ' +
    'affected bookings are right. Then, instead of the cost engine, the LLM computes the cost from those bookings and the full ' +
    'booking data, with the same cost rules that LLM + rules gets. This isolates the money part. ';
  const small = c3d && c3h ? `With the small model, A3 got ${c3d} known costs right on the development set and ${c3h} on the held-out set, ` +
    'against 7/7 and 3/3 for the cost engine. It copied amounts in fen as yuan (¥35,000 for a ¥350 fare difference), added a ' +
    '"change fee" in rain cases where no booking was affected, and gave a number when a price was missing. ' : '';
  const large = c5d && c5h ? HO_LARGE(c5d, c5h) : '[Large-model A3 results are added when the run has finished.]';
  return [P(intro + small + large)];
};

// Filled in after reading the large model's A3 outputs.
function HO_LARGE(dev, held) {
  return `With the large model, A3 got ${dev} on the development set and ${held} on the held-out set, with correct explanations ` +
    'and "unknown" exactly where a price was missing. So the same model that forgot change fees when it had to plan and cost ' +
    'everything at once made no error when it was given only the cost step and the affected bookings were already decided. ' +
    'Two things still argue for the cost engine. The small model failed this narrow job completely, and the large model was ' +
    'sensitive to its input: in the first A3 run, which by mistake gave it the time the traveller reaches the airport instead ' +
    'of the take-off time, it answered "unknown" twice (Appendix A). Each call also took about 4k tokens and 40 to 70 seconds, ' +
    'against no call for the engine.';
}

exports.crossCheck = (R) => {
  const { N, P } = R;
  const t3 = s(N, 'heldout', '3b', 'trip'), t5 = s(N, 'heldout', '550b', 'trip');
  if (!t3 || !t5 || !t3.planb_xcheck) return [P('**Reading cross-check.** [pending]')];
  return [
    P('**Reading cross-check.** The error analysis of the development set (Section 8) showed that most PlanB failures came from ' +
      'the LLM missing a flight or misreading dates. I therefore added a check in code: a simple pattern reader reads the same ' +
      'message, and if it finds dates or a flight with a time that the LLM missed or got different, PlanB adds or corrects them ' +
      'and asks the traveller to confirm in the read-back. It adds no LLM call. Because it was designed after looking at the ' +
      'development errors, I evaluate it only on the held-out set. With the small model it raised trip-setup success from ' +
      `${t3.planb.setup.success} to ${t3.planb_xcheck.setup.success}: in one case it added the missed departure flight. In another it also added a missed ` +
      'departure, but the case still failed, because the model had also missed two bookings and a must-see place, and the ' +
      'pattern reader did not recognise the arrival ("arrive at Haneda at 9", without a word such as "land"). With the large model ' +
      `the LLM read every request correctly, so the cross-check changed nothing (${t5.planb.setup.success} both ways).`),
  ];
};

exports.postHocList = () => [
  'Scoring of replanning (before the first write-up): an infeasible case counts as "detected" only for an explicit ' +
    '"infeasible"; baseline plans that re-emit an activity under a new id at the same place are mapped back to the ' +
    'original activity. Neither change affected any PlanB number.',
  'Scoring of trip setup: items of the undefined "free_time" category are ignored when judging feasibility, for every ' +
    'method. This raised Direct LLM setup success with the large model from 1/8 to 4/8 and LLM + rules from 7/8 to 8/8.',
  'Baseline prompt: one sentence saying that a flight time is the take-off time was added to the baseline schema, as ' +
    'PlanB\'s prompt already said it. It was found in a one-call smoke test whose result was discarded.',
  'Client timeout: the timeout for local model calls was raised to 2,400 s so that long baseline answers could finish. ' +
    'This only helps the baselines.',
  'Planner bug fix (Section 8): PlanB-suggested stops that cause a hard violation are removed. No success count changed.',
  'Correct edit requests for "PlanB + correct request" were written after the model runs; they do not change any check.',
  'The count of deleted activities (Section 7, A2) was added after the ablation runs. It is descriptive and is not part ' +
    'of success.',
  'A3 input: the first A3 run gave the LLM only the time the traveller reaches the airport, not the take-off time that ' +
    'the price quote is for, and the model twice answered "unknown" because of it. The input was corrected and A3 was run ' +
    'again for every case. The first run is kept in the repository but not used.',
];
