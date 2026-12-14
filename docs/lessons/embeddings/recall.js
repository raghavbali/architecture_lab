export const recall = {
  prompt:'You have ratings, anonymous baskets and a new menu. Explain which pairs each model learns from and what you can retrieve.',
  followups:['What does an empty ratings cell mean?', 'How many skip-gram pairs come from four distinct items in a basket?', 'Why can two dishes be neighbors without co-occurring?', 'How do you handle a never-ordered dish?'],
  checks:[
    {key:'factors',label:'Explained the dimensions, observed entries and regularization of matrix factorization.'},
    {key:'pairs',label:'Traced the change from word windows to unordered item contexts and separate lookup tables.'},
    {key:'score',label:'Calculated a ranking reversal between cosine and dot product.'},
    {key:'evaluation',label:'Distinguished substitutes from complements and proposed a cold-start fallback.'}
  ],
  aiPrompt:'Interview me for a principal recommendation systems role. Ask one question and wait each turn. Start with “Can you build a recommender from anonymous baskets? Compare it to a ratings model.” Ask four adaptive follow-ups about Koren’s factorization, Word2Vec skip-gram, Item2Vec negative sampling, a cosine versus dot product calculation and cold start. Avoid hints. End with a 0–3 grade each for factors, pairs, scoring and evaluation, evidence from my answers, a corrected explanation and one drill.'
};
