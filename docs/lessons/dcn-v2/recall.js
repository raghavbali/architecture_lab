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
    { key: 'mechanics', label: 'Explained explicit feature crosses and their relationship to the deep branch.' },
    { key: 'tradeoffs', label: 'Discussed low-rank experts, capacity, latency, and serving cost.' },
    { key: 'evaluation', label: 'Covered leakage-safe offline evaluation and an online experiment.' },
    { key: 'judgment', label: 'Compared alternatives and identified failure modes and segments.' }
  ],
  aiPrompt: 'Act as a principal ML interviewer. Interview me about DCNv2 for food-delivery or e-commerce ranking. Ask one question at a time, wait for my answer, and probe my reasoning before moving on. Cover cross-layer mechanics, low-rank mixture of experts, tradeoffs, evaluation, and production failure modes. At the end, give a concise rubric with strengths, gaps, and an improved answer.'
};
