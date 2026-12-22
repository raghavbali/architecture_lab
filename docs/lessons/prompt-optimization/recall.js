export const recall = {
  prompt:'A support bot makes unauthorized refund promises. Describe a prompt optimization experiment without fine-tuning the model; sketch the full data flow and decision loop.',
  followups:[
    'How do you isolate retrieval failures from generation failures?',
    'What is few-shot prompting and how does it differ from a weight update?',
    'Why might the highest utility candidate still be rejected?',
    'How do you keep repeated prompt searches from leaking into the final evaluation?',
    'How would you validate and roll back a new prompt in production?'
  ],
  checks:[
    {key:'flow',label:'Separated instructions, evidence, demonstration, request, frozen model and rubric.'},
    {key:'diagnosis',label:'Distinguished evidence availability, grounding, formatting and action control failures.'},
    {key:'search',label:'Compared candidate instructions and examples using fixed evaluation and cost.'},
    {key:'gate',label:'Computed the utility and selected only feasible candidates.'},
    {key:'release',label:'Explained untouched test data, repeatability, randomized online metrics and rollback.'}
  ],
  aiPrompt:'Act as a principal ML interviewer. Ask me one question at a time about a policy-grounded support bot. Probe failure diagnosis, assembling a few-shot prompt, frozen weights, search over demonstrations, paired evaluation, leakage and guardrail deployment. Ask me to choose among A (7/10 correct, 2 unsupported, 100 tokens), B (8/10, 0, 170) and C (9/10, 1, 350) at penalty 0.02 per 100 tokens and zero unsupported allowed; ask why a ten-ticket gate is not proof of safety. Score flow, diagnosis, search, gate and release 0–3 with evidence; correct errors and suggest one drill.'
};
