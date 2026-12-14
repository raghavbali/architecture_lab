import {guided} from '../../guided.js';
import {recall} from './recall.js';

const papers='https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/';
const source=papers+'MSR-TR-2010-82.pdf';
const labels=[2,1,0];
const gain=labels.map(y=>2**y-1);
const discount=r=>1/Math.log2(1+r);
const dcg=ranks=>ranks.reduce((total,rank,i)=>total+gain[i]*discount(rank),0);
const ideal=dcg([1,2,3]);
const sigmoid=x=>1/(1+Math.exp(-x));
const fmt=x=>x.toFixed(3);
function softmax(values){
  const exp=values.map(x=>Math.exp(x));
  const sum=exp.reduce((a,b)=>a+b,0);
  return exp.map(x=>x/sum);
}

export function compute(a,b,alpha){
  const scores=[a,b,0];
  const order=[0,1,2].sort((i,j)=>scores[j]-scores[i]||i-j);
  const ranks=scores.map((_,i)=>order.indexOf(i)+1);
  const ndcg=dcg(ranks)/ideal;
  const pairLoss=Math.log1p(Math.exp(b-a));
  const lambda=[0,0,0];
  const curvature=[0,0,0];
  const swaps=[];
  // Earlier indices have strictly higher relevance. Positive lambda raises a score.
  for(const [i,j] of [[0,1],[0,2],[1,2]]){
    const delta=Math.abs((gain[i]-gain[j])*(discount(ranks[i])-discount(ranks[j])))/ideal;
    const error=sigmoid(scores[j]-scores[i]);
    swaps.push(delta);
    lambda[i]+=error*delta;
    lambda[j]-=error*delta;
    curvature[i]+=error*(1-error)*delta;
    curvature[j]+=error*(1-error)*delta;
  }
  // Illustrative unregularized leaf containing A alone, learning rate 0.1.
  const increment=0.1*lambda[0]/curvature[0];
  const target=softmax(labels);
  const predicted=softmax(scores);
  const listLoss=-target.reduce((sum,p,i)=>sum+p*Math.log(predicted[i]),0);
  const softRanks=scores.map((s,i)=>1+scores.reduce((total,t,j)=>
    i===j?total:total+sigmoid(alpha*(t-s)),0));
  const approx=dcg(softRanks)/ideal;
  const ranking=order.map(i=>'ABC'[i]).join(' → ');
  return {ranking,ndcg,pairLoss,swaps,lambda,curvature,increment,target,predicted,listLoss,softRanks,approx,
    rows:[
      ['Hard NDCG@3',fmt(ndcg)],
      ['RankNet loss · A over B',fmt(pairLoss)],
      ['|ΔNDCG| · swap A and B',fmt(swaps[0])],
      ['LambdaRank · total λ for A',fmt(lambda[0])],
      ['LambdaMART · example step for A','+'+fmt(increment)],
      ['ListNet · cross-entropy',fmt(listLoss)],
      ['Soft rank of A',fmt(softRanks[0])],
      ['ApproxNDCG',fmt(approx)]
    ],
    answer:`${ranking} · A has ${fmt(predicted[0])} predicted top-one probability against a ListNet target of ${fmt(target[0])}.`,
    why:'We break ties alphabetically here. Soft ranks count a tied competitor as half a position. Move A within a gap to change losses without reordering. Only ApproxNDCG uses the sharpness control. The tree step assumes a leaf containing A alone.'};
}

export default guided({
  id:'learning-to-rank',title:'Learning to rank',source,recall,
  heading:'How should a ranker learn from a bad order?',
  intro:'A ranker scores each candidate for a request and sorts the results. During training, a ranking objective turns the mistakes in that ordered list into updates. We’ll compare five approaches on one three-item slate.',
  steps:[
    ['One request','Group candidates together','A diner searches for ramen. Three restaurants A, B and C have judged relevance grades 2, 1 and 0. Compare candidates within that request. A grade of 2 for a different query tells us little about this one.'],
    ['Shared scorer','Map three rows to three scores','A model reads one feature row per request–restaurant pair. For a 3 × d feature matrix it returns three raw scores. Higher means better. Scores need no probability calibration for sorting.'],
    ['Current order','Find the costly mistake','A scores 0.5, B scores 1 and C scores 0. Sorting gives B, A, C. The best match is second. We want training to favor A over B.'],
    ['Training signal','Choose what to compare','Compare score differences, weight updates by swap impact, match a distribution over the list, or smooth the ranks. These are alternative learning rules.'],
    ['Model update','Change the next prediction','A neural scorer can backpropagate score gradients. A boosted ranker can fit a new tree to correction signals. At serving time the trained scorer only needs features, followed by sorting.']
  ],
  reference:`Illustrative training loop. See <a href="${source}#page=2">Burges, From RankNet to LambdaRank to LambdaMART · PDF pp. 2–4, §2</a>. All numbers below use invented judgments and scores.`,
  story:r=>`<h2>1. Measure the error before choosing a loss</h2>
    <p>For A, B and C, grades [2, 1, 0] give gains [3, 1, 0] using 2 raised to the grade minus one. Divide each gain by log₂(1 + rank), with rank starting at 1. Add the results to get discounted cumulative gain (DCG). Normalize by the best possible DCG for this request to get NDCG.</p>
    <div class="worked"><strong>Where did the best match land?</strong>
      <ol><li>Ideal A, B, C gives 3 + 1/log₂(3) = ${fmt(ideal)}.</li>
      <li>Current ${r.ranking} gives 1 + 3/log₂(3) = ${fmt(r.ndcg*ideal)}.</li>
      <li>NDCG@3 is <b>${fmt(r.ndcg)}</b>. Swapping A and B recovers ${fmt(r.swaps[0])}.</li></ol>
      <p>Raise A from 0.5 to 0.9. Its score improves, yet the order and metric stay fixed. Ordinary differentiation through the hard ranking gives zero almost everywhere.</p>
      <a href="${papers}tr-2008-164.pdf#page=9">Qin et al. · PDF p. 9, Eqs. 17–20</a>
    </div>
    <h2>2. RankNet · correct a pair</h2>
    <p>Use a shared scorer on both restaurants. With unit slope, the modeled probability that A beats B is sigmoid(0.5 − 1) = ${fmt(sigmoid(-0.5))}. The judgment says A should win, so the negative log probability is <b>${fmt(r.pairLoss)}</b>. Its derivative with respect to A’s score is ${fmt(-sigmoid(0.5))}. Gradient descent pushes A up and B down.</p>
    <p>Aggregate across all three strictly ordered pairs. Two equal score gaps with the same preference get equal pressure, even if one mistake changes the first result and another occurs far down the list. <a href="${source}#page=2">Burges · PDF pp. 2–4, §2</a></p>
    <h2>3. LambdaRank · weight the correction</h2>
    <p>For each pair, multiply the RankNet correction by the absolute change in NDCG if those two positions were exchanged. Here positive λ means push the score upward. Use current ranks to compute the swap weights.</p>
    <div class="worked"><strong>Two pairs contribute to A</strong>
      <p>A versus B gives ${fmt(sigmoid(0.5))} × ${fmt(r.swaps[0])} = ${fmt(sigmoid(0.5)*r.swaps[0])}. A already beats C, but the margin is finite, so A versus C contributes ${fmt(sigmoid(-0.5))} × ${fmt(r.swaps[1])} = ${fmt(sigmoid(-0.5)*r.swaps[1])}.</p>
      <p>Total λ for A is <b>+${fmt(r.lambda[0])}</b>. Each pair contributes opposite signs to its two items. The model can now learn from swap impact without differentiating through the sort.</p>
      <a href="${source}#page=8">Burges · PDF p. 8, Eq. 6</a>
    </div>
    <h2>4. LambdaMART · fit a tree to the updates</h2>
    <p>LambdaMART uses LambdaRank signals with boosted regression trees. Fit a new tree to the per-item corrections across training queries. For a leaf, sum its corrections and divide by the summed curvature. With unit slope each pair contributes p(1 − p) × |ΔNDCG| to each item’s curvature, where p is the RankNet preference probability.</p>
    <p>Suppose a split isolates A in a leaf. With no regularization and learning rate 0.1, the addition to A’s score is 0.1 × ${fmt(r.lambda[0])} / ${fmt(r.curvature[0])} ≈ <b>${fmt(r.increment)}</b>. A rises to ${fmt(0.5+r.increment)}. This illustration computes one leaf only. Other leaves update their own scores before the next round recomputes the ranks. <a href="${source}#page=17">Burges · PDF pp. 16–17, LambdaMART algorithm</a></p>
    <h2>5. ListNet · match the distribution over first place</h2>
    <p>Take softmax across all three grades to make a target distribution. Apply the same operation to the model scores. In A, B, C order the targets are [${r.target.map(fmt).join(', ')}] and predictions are [${r.predicted.map(fmt).join(', ')}]. Raising A changes the probability assigned to every restaurant.</p>
    <p>Top-one ListNet minimizes cross-entropy, the negative sum of target probability times log predicted probability. Here it is <b>${fmt(r.listLoss)}</b>. A’s score gradient is predicted minus target, ${fmt(r.predicted[0]-r.target[0])}. The target here comes from grades. <a href="${papers}tr-2007-40.pdf#page=4">Cao et al. · PDF pp. 4–5, Theorem 6 and ListNet</a></p>
    <h2>6. ApproxNDCG · soften the positions</h2>
    <p>Rank is one plus the count of opponents ahead. Replace each hard comparison with sigmoid(α × (opponent score − own score)). At α = 4, A’s soft rank is 1 + sigmoid(2) + sigmoid(−2) = ${fmt(r.softRanks[0])}. B and C get ${fmt(r.softRanks[1])} and ${fmt(r.softRanks[2])}.</p>
    <p>Use those fractional ranks in the DCG discounts, keeping the ideal denominator fixed. This gives <b>${fmt(r.approx)}</b>. Maximize it or minimize its negative. Increasing α sharpens comparisons but can flatten gradients for well-separated scores. We use all three candidates, without a cutoff approximation. <a href="${papers}tr-2008-164.pdf#page=9">Qin et al. · PDF pp. 9–11, Eqs. 19–21 and Algorithm 1</a></p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch one scorer and swap out its training rule. Explain why the loss values above cannot tell us which method wins. For a longer product list, compare exact held-out NDCG@10 by query on the same candidates and time split. Check sparse queries and serving latency. With click labels, how would you handle position bias before trusting the offline winner?</p>`,
  exercise:'Move a score across a rank boundary',
  question:'Keep the grades [2, 1, 0] and C’s score of zero fixed. Move A past B. Watch which signals change continuously and which jump when two positions swap.',
  controls:[['Score A',-1,2,0.1,0.5],['Score B',-1,2,0.1,1],['Sharpness α',0.5,12,0.5,4]],compute
});
