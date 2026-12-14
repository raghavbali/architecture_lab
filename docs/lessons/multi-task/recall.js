export const recall = {
  prompt:'Clicks improved but orders fell. How would you diagnose negative transfer, design a multi-task ranker and supervise post-click conversion?',
  followups:[
    'What evidence would distinguish task interference from a change in the click population?',
    'Which experts can each MMoE and PLE gate see?',
    'Can gradients from the order task reach the click tower through a product loss?',
    'Which targets does a non-clicked impression provide, and which remain unobserved?',
    'What happens if some users buy without clicking?'
  ],
  checks:[
    {key:'routing',label:'Traced separate gates over shared vectors and compared with a shared bottom.'},
    {key:'separation',label:'Explained private and shared experts and how information flows across PLE layers.'},
    {key:'labels',label:'Derived the product and both entire-space losses, including the no-click case.'},
    {key:'evaluation',label:'Separated conditional from joint evaluation and proposed controls for negative transfer and exposure bias.'}
  ],
  aiPrompt:`Act as a principal ML interviewer. Ask one question per turn and wait. Begin with a delivery app where clicks rise but orders fall. Probe the candidate’s diagnosis before suggesting a model. Ask for sketches of shared-bottom, MMoE and PLE, including which experts each gate can access. Ask for the ESMM product, both losses, and labels for a non-click. Probe bypass purchases, delayed attribution and a controlled evaluation. Do not supply answers until the end. Score routing, separation, labels and evaluation from 0 to 3 with evidence. Give a corrected answer and a targeted drill. Refer to Ma et al. MMoE Fig. 1, Tang et al. PLE Figs. 4–5 and ESMM https://arxiv.org/pdf/1804.07931 Eq. 3.`
};
