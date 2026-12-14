export const recall = {
  prompt:'Compare DSSM with the YouTube candidate generator. Show how to train a two-tower retriever using other diners’ orders.',
  followups:['Which scores compete in sampled softmax?', 'What happens when two diners order noodles?', 'Which column gets the larger log correction?', 'How would you distinguish sampling bias from exposure bias?'],
  checks:[
    {key:'architecture',label:'Compared text similarity and next-item classification, including what can be indexed.'},
    {key:'matrix',label:'Drew the batch matrix and distinguished sampled softmax from binary negative sampling.'},
    {key:'correction',label:'Computed both adjusted logits and used raw scores for serving.'},
    {key:'diagnosis',label:'Addressed false negatives, exposure bias and time-split recall by popularity.'}
  ],
  aiPrompt:'Run a principal retrieval interview, one question per turn. Wait for my answer. Start with “How would you train a retriever over a million dishes?” Probe DSSM, YouTube candidate generation, sampled softmax versus binary noise examples, in-batch matrix shape, repeated targets and Yi et al. sampling correction. Give me logits 2 and 1 and sampling probabilities 0.8 and 0.2. Ask which scores go into the index search. After five follow-ups grade architecture, matrix, correction and diagnosis from 0 to 3 using my answers, then give one corrected explanation and a drill.'
};
