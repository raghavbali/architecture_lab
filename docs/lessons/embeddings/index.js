import {trace, experiment, fmt} from './lab.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/1603.04259';
const mf = 'https://gwern.net/doc/ai/tabular/2009-koren.pdf';
const skip = 'https://arxiv.org/pdf/1310.4546';

export function compare(scale, angle) {
  const radians = angle * Math.PI / 180;
  const x = scale * Math.cos(radians);
  const y = scale * Math.sin(radians);
  // A diner and a seed dish each happen to point along the first axis.
  return {x, y, affinity:x, similarity:x / Math.hypot(x,y)};
}

function learn(root) {
  const {affinity, similarity} = compare(2, 60);
  root.innerHTML = `<section class="walkthrough embeddings">
    <h2>1. Decide what counts as a pair</h2>
    <p>A diner orders noodles and tea. Should we learn that this person likes tea or that tea belongs beside noodles? A bestseller list gives everyone the same result. A learned embedding table lets the answer depend on the diner or the dish they selected.</p>
    <div class="board"></div>
    <p class="cite">The trace adapts <a href="${source}#page=3">Barkan &amp; Koenigstein, Item2Vec · PDF p. 3</a> to food baskets. All vectors below are illustrative.</p>
    <h2>2. Start with a diner and a dish</h2>
    <p>Matrix factorization approximates an M × N ratings matrix as P Vᵀ. Each of M diners has a row of d numbers in P. Each of N dishes has a row in V. Their dot product predicts a rating in the simplest model. One diner’s tea rating updates tea’s vector, changing estimates for other diners with similar vectors.</p>
    <p>Fit the observed ratings by minimizing squared error plus a penalty on large vectors. A missing rating contributes no error. Binary order logs need an explicit choice of how to treat unseen dishes. <a href="${mf}#page=3">Koren et al. · PDF p. 3, Eqs. 1–2</a>.</p>
    <h2>3. Replace diners with context</h2>
    <p>Word2Vec’s skip-gram variant takes a center word and learns to predict nearby words. In “hot noodle soup”, a window of one produces (noodle, hot) and (noodle, soup). Each word has separate input and context vectors. With negative sampling, training increases the log sigmoid of the observed dot product and the log sigmoid of each negated noise score. Each pair gets its own binary decision. <a href="${skip}#page=3">Mikolov et al. · PDF pp. 2–3, §§2–2.2</a>.</p>
    <p>Item2Vec replaces the window with the rest of an unordered basket. Noodles, tea and dumplings produce six directed pairs. A persistent diner ID is optional. Training pairs an input vector with a context vector. For similar-item retrieval the paper compares learned item vectors by cosine. Two dishes can have similar neighbors without ever sharing a basket. <a href="${source}#page=3">Item2Vec · PDF pp. 2–3</a>.</p>
    <h2>4. Which score should the index use?</h2>
    <div class="worked"><strong>cos(a, b) = (a · b) / (‖a‖ ‖b‖)</strong>
    <p>Isolate the scoring rule. Give a diner in one example and a noodle seed in a separate example the same coordinates [1, 0]. Use identical toy candidate coordinates for both. Real models learn separate spaces.</p>
    <ol><li>Tea has length 2 at 60°, giving [1, √3]. The raw dot product is ${fmt(affinity)}. Divide by 1 × 2 for cosine ${fmt(similarity)}.</li>
    <li>Dumplings have vector [0.8, 0.6], length 1. Both scores are 0.80.</li>
    <li>The dot product picks tea. Cosine picks dumplings. Doubling tea’s length doubles its raw score and preserves its direction.</li></ol></div>
    <h2>5. Explain the decision</h2>
    <p>Sketch the two lookup tables for each objective. For “often bought together”, test whether a hidden basket item appears in the top K, using later baskets and a popularity baseline. For substitutes, use replacement choices instead. Tea might accompany noodles yet make a poor replacement. What changes if the store launches a new dish with no orders?</p>
  </section>`;
  trace(root, [
    ['Basket','Start with an order','Take noodles, tea and dumplings from a single basket. The basket boundary defines the context.','Order within the basket is ignored.'],
    ['Directed pairs','Choose noodles as the seed','Tea and dumplings are positive contexts. Repeat with each dish as seed to get six pairs.','Three choices of seed × two contexts each.'],
    ['Two lookup tables','Fit one pair at a time','Look up the noodle input row and tea context row. Reward a high dot product for this pair and low products with sampled noise items.','Each table has one row of d values per item.'],
    ['Cosine neighbors','Retrieve similar items','Keep the item vectors and normalize them to unit length. Look up noodles and search for high inner products, excluding the seed itself.','Similarity depends on how baskets were collected.']
  ]);
}

function play(root) {
  experiment(root, {id:'embeddings',title:'Move the tea vector',context:'The reference is [1, 0]. Dumplings score 0.80 under both rules.',
    controls:[['Length',0.5,3,0.1,2],['Angle in degrees',0,90,5,60]],
    question:'At 60°, find the length where the raw score ties dumplings. Can length alone change cosine?',
    compute(length,angle) {
      const {x,y,affinity,similarity} = compare(length,angle);
      const winner = n => Math.abs(n-0.8)<1e-9 ? 'tie' : n>0.8 ? 'tea' : 'dumplings';
      return [[['Tea vector',`[${fmt(x)}, ${fmt(y)}]`],['Dot product',fmt(affinity)],['Cosine',fmt(similarity)]],
        `Dot product · ${winner(affinity)}. Cosine · ${winner(similarity)}.`];
    }
  });
}
export default {id:'embeddings',title:'Embeddings',source,recall,stages:[
  {id:'learn',label:'Learn',title:'What does a dish vector mean?',intro:'An embedding maps an ID to a short learned vector. Matrix factorization learns from user–item pairs. Word2Vec and Item2Vec show how to learn from neighboring words or items instead.',render:learn},
  {id:'play',label:'Playground',title:'Can length reverse the ranking?',intro:'Keep the query fixed. Compare two ways of scoring the same candidate vectors.',render:play},
  {id:'practice',label:'Practice',title:'Explain embeddings from memory',intro:'Take two minutes to compare training signals and three to sketch the lookup tables and scoring rules.'}
]};
