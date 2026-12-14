export const recall = {
  prompt: 'A diner has never seen this noodle dish. Explain how DeepFM can still estimate their chance of clicking it at dinner. Walk a colleague from the three fields to a probability.',
  followups: [
    'How does an unseen pair differ from a dish ID that has never been trained?',
    'With m active fields and k factors, what is the deep input width? How would you compute all pair contributions in O(mk)?',
    'If one diner coordinate changes, which terms and gradients are affected?',
    'How does the explicit interaction path differ from DCNv2? Design an ablation that would change your choice.',
    'How would you measure calibration for rare combinations and account for position bias?'
  ],
  checks: [
    {key:'fields', label:'Mapped sparse IDs to scalar weights and shared vectors, distinguishing new pairs from new IDs.'},
    {key:'pairs', label:'Computed one dot product and summed unique pairs plus the linear term.'},
    {key:'sharing', label:'Traced the concatenated embeddings through a nonlinear network, summed both scores and applied a sigmoid. Explained both gradient paths.'},
    {key:'decision', label:'Proposed a time-based comparison with branch ablations, rare-pair metrics and a latency budget.'}
  ],
  aiPrompt: `Run a 12-minute senior ML interview on DeepFM. Ask one question and wait each turn. Start with “A diner has never seen a particular noodle dish. How does DeepFM predict a click at dinner?” Let me sketch the whole model. Probe sparse fields, shared parameters, unique pair dot products, the deep input shape and gradient flow. Ask me to calculate the pairs for [0.5, 0.2], [0.6, 0.4], [0.2, 0.5] and turn a linear term of −1.6 and deep score of 0.2 into a click probability. Probe unseen IDs, DCNv2, latency and one experiment. Withhold answers until the end. Score mechanics, arithmetic, intuition and experimental judgment from 0 to 3 with evidence and give one corrected explanation. Use Guo et al., https://arxiv.org/pdf/1703.04247, PDF pp. 2–3, §2.1.`
};
