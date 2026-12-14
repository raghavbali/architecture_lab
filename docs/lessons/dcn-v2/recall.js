export const recall = {
  prompt: 'Explain DCNv2 to a principal ML interviewer. How would you use it to rank food-delivery restaurants or e-commerce products, and how would you know it helped?',
  followups: [
    'What does a cross layer compute, and what interactions can it represent?',
    'How does the low-rank mixture-of-experts version change the capacity and cost?',
    'How would you prevent leakage and evaluate ranking quality offline and online?',
    'When would you choose DCNv2 over a deep MLP or another interaction model?',
    'How would you debug regressions across new users, merchants, and inventory?'
  ],
  checks: [
    { key: 'mechanics', label: 'Traced one dish from embeddings to score, explained the mix, original input and residual, and sketched both layouts.' },
    { key: 'tradeoffs', label: 'Discussed low-rank experts, capacity, latency, and serving cost.' },
    { key: 'evaluation', label: 'Covered leakage-safe offline evaluation and an online experiment.' },
    { key: 'judgment', label: 'Compared alternatives and identified failure modes and segments.' }
  ],
  aiPrompt: `Act as a Principal ML interviewer. Run a 12-minute DCNv2 architecture mock. Ask one question per turn and wait. Start only with “How would you rank dishes for a delivery app using DCNv2? Walk me from the inputs to the score.” Give me two minutes to explain. Do not reveal a solution or the checklist in advance.
Ask me to sketch parallel and stacked designs on paper or describe the wiring. Probe the weakest part of each answer. Cover how each cross layer mixes current features, multiplies by the original vector and adds the current residual. Ask why this differs from DCN v1 and an MLP, what a second cross layer adds, and how low rank and gated experts affect cost.
Use a concrete follow-up with spice and closeness as features. Then ask about training labels, leakage, latency and an offline and online evaluation. Transfer one question to e-commerce. After 5 follow-ups or when I say stop, score mechanics, tradeoffs, evaluation and judgment from 0 to 3 with evidence from my answers. Correct mistakes and give a stronger two-minute answer and one drill. Reference Wang et al., DCN V2, https://arxiv.org/abs/2008.13535v2, Fig. 1 and Eq. 1.`
};
