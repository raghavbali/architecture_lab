import {interview} from '../../guided.js';
export const recall=interview(
  'How would you measure whether a new LLM support assistant is better than the existing one?',
  'Draw a request plus a versioned policy, retrieval and generation traces, independent grading, paired comparison, release gates and online feedback. Explain one counterexample where average quality improves but an important slice regresses.',
  ['How would you create representative development and locked test sets? How would you prevent leakage?',
   'What is the difference between policy correctness, retrieval sufficiency and grounding? How would oracle context help diagnose a failure?',
   'Design a human rubric. When does a deterministic check beat a model judge? How would you detect order bias, verbosity bias, false passes and label disagreement?',
   'Suppose A passes 78 of 100 cases and B 82, with 13 wins and 9 losses on the same 100. Compute the difference and approximate paired uncertainty. Is the effect established? What if exceptions fell from 70% to 50%?',
   'Which guardrails would prevent deployment despite a positive average? How would you measure true resolution, cost and latency in an online randomized experiment?'],
  {dataset:'Specified representative slices, grouped splits, versioned evidence, and a locked holdout.',
   diagnosis:'Separated correctness, grounding, retrieval sufficiency, tools, and safe abstention; proposed a controlled comparison.',
   grading:'Designed explicit rubrics, deterministic checks and independent human audits; calibrated judge false passes and order bias.',
   paired:'Computed paired differences, uncertainty and slice regression; distinguished absence of evidence from proof of equality.',
   deployment:'Prespecified gates, guardrails and randomized outcome measurement beyond offline accuracy.'},
  'https://arxiv.org/pdf/2306.05685 and https://aclanthology.org/2024.naacl-long.20.pdf');
