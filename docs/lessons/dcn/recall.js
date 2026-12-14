export const recall = {
  prompt:'Explain the original DCN to an ML engineer ranking sponsored offers. How can one scalar generate many feature products, and what flexibility does that cost?',
  followups:[
    'Using coupon use 0.8, discount 0.4, weights [0, 1] and zero bias, compute the first cross output.',
    'Where does the bias go? Which vector do you add back at the second layer?',
    'What can a deep branch capture beyond the explicit products?',
    'When would the extra parameters of a full DCNv2 matrix be worth it?',
    'How would position bias affect your offline evaluation?'
  ],
  checks:[
    {key:'flow', label:'Traced the embeddings and numbers through parallel branches, concatenation, logit and sigmoid.'},
    {key:'cross', label:'Computed one shared dot product, scaled the original vector, then added the residual and bias.'},
    {key:'capacity', label:'Explained degree growth, linear cost and the linked coefficients in the coupon example.'},
    {key:'decision', label:'Compared an MLP and DCNv2 using predictive quality, calibration and latency.'}
  ],
  aiPrompt:`Run an interview on the original Deep & Cross Network (Wang et al., https://arxiv.org/pdf/1708.05123, PDF pp. 2–3). Ask one question per turn and wait. Begin by asking me to explain how DCN predicts a click for a sponsored restaurant offer. Give me two minutes to trace the architecture. Ask me to sketch it and label tensor shapes. Probe a weak point, then ask for one numerical cross layer with coupon use 0.8, discount 0.4, weights [0, 1] and zero bias. Challenge me on the role of the residual, shared weights, the parallel MLP and tradeoffs against DCNv2. Ask how I would evaluate logged impressions and test latency. Withhold answers until the end. After five follow-ups or when I say stop, score data flow, mechanics, capacity and deployment judgment from 0 to 3 with evidence. Correct mistakes and give a stronger verbal explanation.`
};
