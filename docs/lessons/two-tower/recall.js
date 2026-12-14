export const recall = {
  prompt: 'A diner opens the app. You have a million dishes and a ranker that can score 100. Explain how two towers turn this request into a shortlist. What happens when the diner changes their mind?',
  followups: [
    'Trace the two feature sets. Where can you use a live route estimate for this diner and restaurant?',
    'If a batch has 256 distinct orders of different dishes, what is the size of the logit matrix? What does each row predict?',
    'Why might one popular dish become a negative too often? Which logits would you correct, and when?',
    'Exact retrieval finds the ordered dish but production misses it. How would you isolate the cause?',
    'How would you retrieve a new product with no engagement history?'
  ],
  checks: [
    {key:'architecture', label:'Sketched separate encoders, same-width vectors, an offline item index, an online query and the top-K handoff.'},
    {key:'score', label:'Computed one dot product and explained how changing K differs from changing the query.'},
    {key:'training', label:'Explained joint training, the diagonal positives, false negatives and the purpose of subtracting log sampling probability.'},
    {key:'evaluation', label:'Separated model recall from index recall and proposed a latency-aware experiment with a fixed ranker.'}
  ],
  aiPrompt: `Act as a principal ML interviewer. Ask one question per turn and wait. Begin with “You have a million dishes and a ranker that can score 100. Draw and explain your two-tower retriever.” Give me two minutes. Keep the rubric private. Ask five follow-ups guided by gaps in my responses. Probe how query and item features are split, independent inference versus joint training, a numerical inner product, in-batch negatives and sampling correction, then model recall versus approximate search quality. Transfer one question to cold-start shopping recommendations. After five follow-ups or when I say stop, grade architecture, scoring, training and evaluation from 0 to 3 with evidence. Give a corrected answer and a targeted drill. Use Yi et al., Sampling-Bias-Corrected Neural Modeling for Large Corpus Item Recommendations, RecSys 2019, Fig. 1, §3 and §5.3 as the reference.`
};
