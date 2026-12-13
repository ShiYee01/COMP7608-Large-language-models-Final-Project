// Held-out, A3 and cross-check paragraphs. They quote numbers.json only; the prose that interprets the
// held-out run is written after reading its raw outputs (see the result folders' NOTES.md).
const MN = { direct: 'Direct LLM', structured: 'LLM + rules', planb: 'PlanB', planb_xcheck: 'PlanB + cross-check',
  planb_gold: 'PlanB + correct request' };

exports.abstractSentence = (N) => '';

exports.heldoutSection = (R) => [R.P('[held-out text pending]')];

exports.ablationA3 = (R) => {
  const { N, P } = R;
  const a = N.ablation;
  if (!a.llmcost_550b_dev && !a.llmcost_3b_dev) return [P('**A3: the LLM computes the cost.** [pending]')];
  return [P('**A3: the LLM computes the cost.** [pending]')];
};

exports.crossCheck = (R) => [R.P('**Reading cross-check.** [pending]')];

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
];
