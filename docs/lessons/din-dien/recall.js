export const recall = {
  prompt:'A diner clicked pizza and then tea. Explain how DIN and DIEN turn the same history into different evidence for a meal offer and a drink offer.',
  followups:[
    'How do the size and order of a history affect DIN when events have no time features?',
    'Which representation can DIEN compute before retrieval supplies a candidate?',
    'What supervises the first GRU at each step? What would leak a future click?',
    'How does AUGRU differ from multiplying the GRU input by attention or replacing the gate entirely?',
    'How would you justify the extra latency of evolving a separate state per candidate?'
  ],
  checks:[
    {key:'activation',label:'Traced the target-dependent sum and explained why DIN leaves activation weights unnormalized.'},
    {key:'extract',label:'Explained the ordered states and auxiliary next-click discrimination with sampled negatives.'},
    {key:'evolve',label:'Multiplied normalized attention by a vector gate and traced the retained state plus the new proposal.'},
    {key:'decision',label:'Connected both summaries to click heads and proposed a comparison on category switches with latency guardrails.'}
  ],
  aiPrompt:`Conduct a 12-minute senior ML interview on DIN and DIEN. Start with “A diner clicked pizza then tea. Walk me from those events to a meal offer’s click probability in both models.” Ask one question per turn and wait. Ask for a sketch, then switch the candidate to a drink and reverse the history. Probe DIN activation normalization, DIEN auxiliary supervision, GRU extraction, AUGRU and serving costs. Have me work through attention [0.75,0.25], base gate 0.8, initial state zero and proposals [0.8,0] then [0,0.8]. Ask how to test the extra recurrence. After five follow-ups or when I stop, score architecture, math, data leakage and evaluation from 0 to 3 with evidence. Give a corrected answer and a transfer exercise. Consult https://arxiv.org/pdf/1706.06978 Eq. 3 and https://arxiv.org/pdf/1809.03672 Eqs. 6–12.`
};
