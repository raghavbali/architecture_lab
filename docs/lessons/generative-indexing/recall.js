export const recall = {
  prompt:'For a cooking site with recipe search and personalized video feeds, sketch DSI, OneRec-V2 and Gryphon. Where is each final candidate decision made?',
  followups:[
    'Why train DSI on both documents and queries? What would you measure after adding recipes?',
    'How does the OneRec-V2 decoder access a long history, and which work remains as the history grows?',
    'How does the original OneRec session target differ from the newest-impression target?',
    'Compare TIGER’s suffix with Gryphon’s collision expansion. What happens when beam search excludes the right ID?',
    'How would you isolate item ranking quality from candidate recall?'
  ],
  checks:[
    {key:'index',label:'Traced document and query supervision to a common DSI identifier.'},
    {key:'context',label:'Explained shared context keys and values, target-side computation and remaining cross-attention cost.'},
    {key:'score',label:'Distinguished ID membership from item ordering, including collisions, shared states and the two training losses.'},
    {key:'compare',label:'Compared TIGER and OneRec and named a measurable failure mode for each proposed design.'}
  ],
  aiPrompt:`Run a principal ML interview on DSI (arXiv 2202.06991), OneRec-V2 (2508.20900) and Gryphon (2606.08604). Ask one question per turn and wait. Begin with a recipe search engine and a short-video feed. Have me sketch inputs, representations, training objectives and outputs. Probe DSI indexing versus retrieval, shared context in OneRec-V2, and Gryphon’s two losses. Give two IDs A and B at 0.60 and 0.30 with item scores [0.42, 0.70] and [0.83]. Ask how the winner changes when B is pruned. Compare with TIGER and the original OneRec session model. After five follow-ups or when I say stop, score indexing, context, item scoring and judgment from 0 to 3 with evidence. Give a corrected verbal answer and one drill.`
};
