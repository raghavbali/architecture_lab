export const recall = {
  prompt:'Translate “hot tea” into German. Suppose the decoder has just emitted “heißer”. Walk a colleague from both inputs to the probability of “Tee”.',
  followups:[
    'How do the query, key and value sources differ across the three attention mechanisms?',
    'Why divide by the square root of the key dimension? Which axis does each softmax normalize?',
    'What happens if you double one value but keep all keys and queries fixed?',
    'Why do we need both shifted decoder inputs and a causal mask?',
    'How would you adapt this architecture to predict the next item and evaluate a shorter history window?'
  ],
  checks:[
    {key:'flow',label:'Traced the source and shifted target through self-attention, cross-attention and the vocabulary head.'},
    {key:'math',label:'Derived the score shape and scaling, then distinguished matching weights from retrieved values and token probabilities.'},
    {key:'blocks',label:'Explained position signals, multiple heads, feed-forward layers, residuals and normalization.'},
    {key:'mask',label:'Showed the forbidden positions and explained parallel training versus sequential generation.'},
    {key:'transfer',label:'Proposed a next-item baseline, a time split and a quality versus latency comparison.'}
  ],
  aiPrompt:`Act as a principal ML interviewer. Ask one question and wait each turn. Start with “How would the original Transformer translate hot tea into German, given the prefix heißer?” Give me two minutes to trace the architecture. Ask for a sketch of both stacks and probe the weakest explanation. Cover the three attention mechanisms, projections and dimensions, scaling, position signals, masking and shifted labels, multi-head outputs, residuals and vocabulary prediction. Ask me to compute one head for query [2,0], keys [0,1] and [1,0] and values equal to the keys. Then double only the second value. Ask how I would adapt the model to next-item prediction and test history truncation. After five follow-ups or when I stop, score data flow, math, blocks, masking and transfer from 0 to 3 with evidence. Correct mistakes and give one drill. Use Vaswani et al., Attention Is All You Need, https://arxiv.org/pdf/1706.03762, Fig. 1, Eq. 1 and Table 1.`
};
