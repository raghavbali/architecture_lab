import {interview} from '../../guided.js';

export const recall=interview(
  'A ramen search returns grades [2, 1, 0] with scores [0.5, 1, 0]. How would you train a ranker to correct the order?',
  'Trace a request through scoring and sorting. Work through one pair, then show where a listwise signal or a boosted tree changes the training loop.',
  [
    'Why is exact NDCG flat within a fixed ordering?',
    'How do RankNet and LambdaRank differ for two pairs with equal margins?',
    'How does LambdaMART turn per-item corrections into leaf values?',
    'How do top-one ListNet and ApproxNDCG differ in their use of relevance labels?',
    'What happens as sharpness increases, and how would you compare models on biased click logs?'
  ],
  {
    slate:'Explained query grouping, grades, gains, discounts and normalization.',
    pair:'Computed a pairwise correction and weighted it by swap impact with the correct sign.',
    tree:'Distinguished the training signal from tree fitting and explained a leaf update.',
    list:'Contrasted distribution matching with soft ranks and proposed a fair evaluation.'
  },
  'Burges, From RankNet to LambdaRank to LambdaMART, Eq. 6 and PDF p. 17, Cao et al. on ListNet, Theorem 6, and Qin et al. on ApproxNDCG, Eqs. 19–21'
);
