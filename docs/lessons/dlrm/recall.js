export const recall = {
  prompt:'Explain DLRM to a ranking engineer. Trace a user ID, a restaurant ID and proximity from impression to click probability.',
  followups:[
    'Why must the bottom MLP and tables agree on width?',
    'What is the head input size for 26 categorical fields and 64-dimensional vectors?',
    'If two impressions have equal dot products, can predictions differ?',
    'Where might a DCNv2 cross retain information that DLRM loses?',
    'How do field count and table cardinality stress different parts of serving?'
  ],
  checks:[
    {key:'paths',label:'Drew both input paths and the direct dense connection to the head.'},
    {key:'pairs',label:'Calculated distinct pairs without diagonals or duplicates and derived the head width.'},
    {key:'head',label:'Separated dot products, top MLP, logit and probability.'},
    {key:'tradeoffs',label:'Compared DCNv2 and discussed memory, latency and unseen IDs.'}
  ],
  aiPrompt:`Run a principal ML interview on Naumov et al., DLRM, https://arxiv.org/pdf/1906.00091, Fig. 1 and §2.2. Ask one question per turn and wait. Begin with a restaurant click prediction using proximity and two IDs. Ask for the diagram and dimensions, then a trace using d = [0.6, 0.4], u = [1, 0], v = [0.8, 0.2]. Probe the dense bypass, pair count, top MLP, the difference from DCNv2 and embedding traffic at serving time. Do not volunteer answers. After five follow-ups or when I say stop, score paths, pair math, prediction and tradeoffs from 0 to 3 with evidence. Correct errors and give a stronger two-minute answer.`
};
