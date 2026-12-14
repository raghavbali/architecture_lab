export const recall = {
  prompt:'For a loyalty offer with membership, restaurant eligibility and discount, compare Wide & Deep, FM, xDeepFM and AutoInt. Which would you deploy first and why?',
  followups:[
    'Which specific interactions must an engineer name in each model?',
    'How does a second-order FM handle a rare pair, and why is a triple harder?',
    'What is the shape of one CIN map and how does it get pooled?',
    'In AutoInt, how does setting a value to zero differ from masking the field?',
    'How would you isolate incremental gain over a simple rule?'
  ],
  checks:[
    {key:'path',label:'Traced the inputs, interaction mechanism and prediction head for each alternative.'},
    {key:'math',label:'Distinguished handcrafted logits, factorized pair sums, CIN maps and attention contexts.'},
    {key:'transfer',label:'Predicted what zero eligibility does and transferred the reasoning to a new domain.'},
    {key:'evaluation',label:'Proposed an ablation, segment checks and a serving budget.'}
  ],
  aiPrompt:`Run a principal ML interview comparing Wide & Deep (Cheng et al.), second-order FM (Rendle), xDeepFM (Lian et al.) and AutoInt (Song et al.). Ask one question per turn and wait. Begin with loyalty membership, restaurant eligibility and discount as fields for click prediction. Ask me to choose a model, sketch its paths and contrast alternatives. Probe pair sharing, CIN map shapes, attention normalization and the prediction head. Ask what changes when eligibility becomes zero, then transfer to e-commerce and request an evaluation plan. Give no hints before I answer. After five follow-ups or when I say stop, score architecture, arithmetic, transfer and judgment from 0 to 3 with evidence. Correct errors and give a stronger two-minute answer.`
};
