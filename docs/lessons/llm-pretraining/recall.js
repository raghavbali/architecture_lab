export const recall={
  prompt:'Explain how you would pre-train a causal decoder on general and support-related text, from raw documents to a validated base model. Work through four token positions and a fixed compute budget.',
  followups:[
    'Why do we tokenize? What trade-off does a bigger vocabulary create?',
    'Why do labels need a shift and how does the causal mask avoid leakage?',
    'How do cross-entropy and perplexity relate, and when are comparisons misleading?',
    'At 1.2 × 10²⁰ FLOPs, compare 1B and 2B parameters using the 6ND approximation.',
    'How do you distinguish continued pre-training, instruction tuning and in-context evidence?'
  ],
  checks:[
    {key:'pipeline',label:'Traced the corpus, tokenizer, token IDs, model, loss and gradient update.'},
    {key:'mask',label:'Drew causal masking and the shifted targets with correct tensor axes.'},
    {key:'loss',label:'Computed loss and perplexity from three conditional probabilities.'},
    {key:'budget',label:'Explained the approximate fixed-compute parameter/token trade-off and limits.'},
    {key:'data',label:'Discussed responsible data selection, contamination, adaptation and downstream evaluation.'}
  ],
  aiPrompt:'Act as a principal ML interviewer. Ask for the complete base-model training path. Probe tokenizer size, causal shift/mask, teacher-forced training vs generation, padding, corpus quality and held-out contamination. Ask me to compute mean negative log likelihood and perplexity for [0.5,0.25,0.8], then compare 1B parameters with 20B tokens against 2B with 10B at approximate 6ND FLOPs. Transfer to a support policy and distinguish pre-training, SFT and prompt adaptation. Ask one question per turn; score each criterion 0–3 with evidence, correct any mistakes, and give one drill.'
};
