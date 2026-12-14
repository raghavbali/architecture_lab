export const recall = {
  prompt:'Explain TIGER to a ranking engineer. How would a diner’s two past orders become a shortlist of dishes? Show what changes between training and serving.',
  followups:[
    'Which components are frozen before sequence training, and why does the mapping have to be reversible?',
    'What does each attention mechanism see as you predict the second code?',
    'A starts at 0.60 and B at 0.40. Their strongest continuations have probabilities 0.55 and 0.90. Which path survives greedy decoding? What does a beam of two buy?',
    'How do you distinguish a code collision, an invalid ID and an unavailable dish?',
    'How would you decide between wider beams and approximate nearest-neighbor retrieval?'
  ],
  checks:[
    {key:'ids',label:'Separated offline residual quantization and collision handling from the retrieval model.'},
    {key:'model',label:'Traced the user token and history through the encoder and explained teacher forcing and causal decoding.'},
    {key:'beam',label:'Multiplied conditional probabilities to explain why greedy A1 at 0.33 loses to B1 at 0.36.'},
    {key:'serving',label:'Covered invalid codes, eligibility, fallback retrieval and a recall versus latency experiment.'}
  ],
  aiPrompt:`Act as a principal ML interviewer. Ask me to explain TIGER, the generative retrieval model in https://arxiv.org/pdf/2305.05065, to a food delivery team. Ask one question at a time and wait. Start with how two past orders yield a shortlist. Ask me to sketch the offline semantic ID pipeline, history encoder and autoregressive decoder. Probe teacher forcing versus serving. Give me prefixes A and B at 0.60 and 0.40, with best conditional continuations 0.55 and 0.90, and ask for greedy and width-two results. Ask how I would handle invalid IDs and compare with two-tower retrieval under a latency budget. After five follow-ups or when I say stop, grade offline IDs, sequence modeling, search and serving from 0 to 3 with evidence. Give a corrected verbal answer and one targeted exercise.`
};
