export const recall = {
  prompt:'For a shopper searching for red boots, explain LightGCN, CLIP and ColBERT. Which would you deploy for a catalog with high turnover?',
  followups:['What reaches a shopper after two graph hops?', 'Why is CLIP trained in both directions?', 'Can two query tokens choose the same document token?', 'Can a reranker recover an item missing from its shortlist?'],
  checks:[
    {key:'graph',label:'Traced degree-normalized aggregation and layer combination without leaking future edges.'},
    {key:'alignment',label:'Described paired image and text encoders, normalization and the symmetric training loss.'},
    {key:'tokens',label:'Computed the sum of row maxima and explained the storage cost.'},
    {key:'decision',label:'Compared alternatives under matching budgets with a cold-start slice and a latency guardrail.'}
  ],
  aiPrompt:'Interview me at principal ML level. Begin with “How would you retrieve red boots from purchase history, photos and product text?” Ask one question per turn and wait. Probe LightGCN propagation, CLIP contrastive training and ColBERT late interaction. Ask me to compute MaxSim for rows [0.8,0.1] and [0.2,0.9]. Challenge my serving architecture on cold start, storage and evaluation. After five follow-ups grade graph, alignment, token scoring and decision quality from 0 to 3 using evidence, then provide an improved answer and a drill.'
};
