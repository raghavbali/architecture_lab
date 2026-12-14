export const recall = {
  prompt:'A new item has no clicks. How could a ranker use semantic IDs to score it, and how would you know it helped?',
  followups:[
    'Which weights come from reconstruction and which learn from engagement?',
    'How many rows do four codes with 256 choices each require for non-overlapping bigrams?',
    'When could a shared representation harm a popular item?',
    'Where does the candidate come from in TIGER and in this ranker?'
  ],
  checks:[
    {key:'pipeline', label:'Separated offline code assignment from online candidate scoring.'},
    {key:'tables', label:'Grouped four codes into two pairs, looked up position-specific rows and summed them.'},
    {key:'tradeoff', label:'Explained memory, cold-start sharing and loss of item-specific information.'},
    {key:'experiment', label:'Proposed a time split, cold and warm cohorts, and online guardrails.'}
  ],
  aiPrompt:`Act as a principal ML interviewer. Ask one question at a time and wait. Start with a new dish that has no interactions and ask how semantic IDs can improve ranking. Request a sketch. Give (3,1,2,0) and (3,1,0,2) and probe which parameters non-overlapping bigrams share. Probe table size, gradients, SentencePiece, comparison with TIGER and a leakage-safe experiment. Withhold hints until the end. Score pipeline, table reasoning, tradeoffs and evaluation from 0 to 3 each with evidence. Give a corrected answer and a follow-up drill. Use Singh et al., https://arxiv.org/pdf/2306.08121, §3.3.`
};
