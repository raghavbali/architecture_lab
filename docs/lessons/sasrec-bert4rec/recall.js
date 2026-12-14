export const recall = {
  prompt:'For the order sequence tea, toast, rice, soup, explain how SASRec and BERT4Rec learn to predict rice. What can each read when we actually serve a recommendation after toast?',
  followups:[
    'Why is shifting labels insufficient without an attention mask?',
    'How do the query position and target position differ between the models?',
    'Why might interior reconstruction accuracy fail to predict next-item recall?',
    'Which rows receive direct losses, and how do visible items get gradients?',
    'How would you detect future information in replayed features?'
  ],
  checks:[
    {key:'flow',label:'Traced item and position vectors through attention to a candidate score.'},
    {key:'visibility',label:'Drew both training examples and identified which row sees soup.'},
    {key:'loss',label:'Distinguished sampled binary loss from masked vocabulary prediction.'},
    {key:'serve',label:'Used only historical items for serving and appended the BERT4Rec mask.'},
    {key:'test',label:'Designed a chronological replay with identical candidate sets and a future-edit check.'}
  ],
  aiPrompt:`Act as a principal recommender systems interviewer. Ask one question at a time and wait. Begin with “How would SASRec and BERT4Rec learn to predict rice from tea, toast, rice, soup?” Ask me to draw both training sequences and identify the visible keys, scoring rows and labels. Probe causal versus item masking, the original training losses, serving after toast, time leakage and evaluation. Have me predict which outputs change if soup is replaced. After five follow-ups or when I stop, score data flow, visibility, loss, serving and validation from 0 to 3 with evidence. Correct mistakes and give one drill. Refer to https://arxiv.org/pdf/1808.09781 pp. 3–5 and https://arxiv.org/pdf/1904.06690 p. 5.`
};
