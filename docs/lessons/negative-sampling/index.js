import {trace, experiment, fmt} from '../embeddings/lab.js';
import {recall} from './recall.js';

const source = 'https://storage.googleapis.com/gweb-research2023-media/pubtools/5716.pdf';
const dssm = 'https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/cikm2013_DSSM_fullversion.pdf';
const youtube = 'https://csmeyns.github.io/propaganda-everyday/pdf/covington-et-al-2016-deep-neural-networks-for-youtube-recommendations.pdf';

export function sample(score, p) {
  const positive = score - Math.log(p);
  const negative = 1 - Math.log(1-p);
  const raw = 1 / (1 + Math.exp(1-score));
  const corrected = 1 / (1 + Math.exp(negative-positive));
  return {positive, negative, raw, corrected, loss:-Math.log(corrected)};
}

function learn(root) {
  const ex = sample(2, 0.8);
  root.innerHTML = `<section class="walkthrough negative-sampling">
    <h2>1. Build a competition for each query</h2>
    <p>A diner searches for “spicy lunch” and orders noodles. A retriever should put noodles ahead of alternatives. Increasing every dish score together would tell us nothing. A softmax makes the score of noodles compete with the other scores.</p>
    <div class="board"></div>
    <p class="cite">Food adaptation of <a href="${source}#page=3">Yi et al. · PDF p. 3, Eqs. 3–4</a>. All scores and sampling rates are illustrative.</p>
    <h2>2. Which network supplies the scores?</h2>
    <p><b>DSSM.</b> A Deep Structured Semantic Model maps a query and a document into the same space. It hashes words into letter trigrams, transforms those features through dense layers and computes cosine similarity. A scaled softmax compares the clicked document with randomly chosen alternatives. In menu search, this could connect “spicy lunch” with a description mentioning chili. <a href="${dssm}#page=3">Huang et al. · PDF pp. 2–4, §§3.1–3.3</a>.</p>
    <p><b>YouTube DNN.</b> Covington et al. average history embeddings, concatenate context and use a deep network to produce a user vector. Each video has a learned output weight vector. Its dot product with the user gives a logit. This turns next-watch prediction into classification over video IDs. At serving time the vectors support nearest-neighbor retrieval before a separate ranker. <a href="${youtube}">Covington et al. · §3.1 and Fig. 3</a>.</p>
    <h2>3. Who gets into the denominator?</h2>
    <p>Full softmax gives noodles probability exp(s₊) divided by the sum of exp(sⱼ) over the catalog. For N items of width d that requires O(Nd) scoring per example. Taking the negative log penalizes the model when a rival scores highly.</p>
    <p><b>Sampled softmax</b> keeps the observed target and draws a subset of other classes. The YouTube model uses importance weighting to account for how it draws them. Skip-gram negative sampling uses separate binary decisions instead of one shared denominator. <a href="https://arxiv.org/pdf/1310.4546#page=3">Mikolov et al. · §2.2</a>.</p>
    <p><b>In-batch negatives</b> reuse the other examples’ targets. Multiply B × d query vectors by the transposed B × d item matrix. Each row of the B × B result has one positive on the diagonal if targets are distinct. You encode B items once, even though you compute B² scores. With repeated orders, mask duplicate positives or use a multi-positive loss.</p>
    <h2>4. Why correct for popularity?</h2>
    <p>Popular dishes occur frequently as other diners’ targets. That generates extra chances to penalize them as negatives. Yi et al. estimate item sampling rates and adjust every sampled logit during training. These rates describe the sampler, distinct from a diner’s order probability.</p>
    <div class="worked"><strong>adjusted score = sⱼ − ln pⱼ</strong>
    <p>Consider one row with two distinct items, conditioned on seeing both. Suppose their underlying per-draw sampling probabilities are 0.80 and 0.20.</p>
    <ol><li>Noodles, the positive, score 2. Salad scores 1. The raw two-way softmax gives noodles ${fmt(ex.raw)}.</li>
    <li>Noodles receive 2 − ln 0.80 = ${fmt(ex.positive)}. Salad receives 1 − ln 0.20 = ${fmt(ex.negative)}. The rarer dish gets a larger adjustment when sampled.</li>
    <li>The corrected softmax gives noodles ${fmt(ex.corrected)}. Its loss is −ln(${fmt(ex.corrected)}) ≈ ${fmt(ex.loss)} using unrounded values. This creates a stronger update toward noodles in this row.</li></ol>
    <p>One row cannot establish whether the correction improves recall. Across batches, salad appears less often. At serving, search by the original scores. Noodles still lead 2 to 1.</p>
    <a href="${source}#page=3">Yi et al. · PDF pp. 3–4, Algorithm 1</a></div>
    <h2>5. Explain the decision</h2>
    <p>Sketch where a sampled class table and an item encoder differ. Compare corrected and uncorrected models on later orders against the same eligible catalog. Break Recall@K down by item popularity, then test online with latency held in check. If a click model changes the display policy, why might correcting the sampler alone leave position bias intact?</p>
  </section>`;
  trace(root,[
    ['Two orders','Construct a batch','One diner ordered noodles, another ordered salad. Use the context just before each order as the corresponding query.','Two observed query–item pairs.'],
    ['Score matrix','Reuse item vectors','The first row contains the first diner’s scores for noodles and salad. In the next row, salad is the positive.','Two query vectors × two item vectors → four logits.'],
    ['Sampling correction','Account for repeated negatives','Subtract the log sampling rate for each item column. The rarer candidate gets a larger increase when present.','Training only · apply to both positive and negative columns.'],
    ['Row softmax','Reward the observed match','Normalize the corrected scores across each row. Minimize the average negative log probability of the diagonal entries.','Equal weights in this example. Serving uses raw similarity.']
  ]);
}

function play(root) {
  experiment(root,{id:'negative-sampling',title:'Change the training distribution',
    context:'Noodles are the positive. Salad’s raw score is 1 and its sampling rate is 1 − p.',
    controls:[['Noodle score',0,3,0.1,2],['Noodle sampling rate p',0.05,0.95,0.05,0.8]],
    question:'Set p to 0.50. Why do both softmax values match even though both logits changed?',
    compute(score,p) {
      const row = sample(score,p);
      return [[['Raw softmax · noodles',fmt(row.raw)],['Adjusted noodles',fmt(row.positive)],['Adjusted salad',fmt(row.negative)],['Corrected softmax · noodles',fmt(row.corrected)],['Training loss',fmt(row.loss)]],
        `Training assigns noodles ${fmt(row.corrected)} in this row. Serving by raw score yields ${score===1?'a tie':score>1?'noodles first':'salad first'}.`];
    }
  });
}
export default {id:'negative-sampling', title:'Negative sampling',source,recall,stages:[
  {id:'learn',label:'Learn',title:'How a retriever learns from alternatives',intro:'A neural retriever scores query–item pairs. DSSM and the YouTube candidate generator illustrate how to train that scorer at scale by comparing an observed match with a small set of alternatives.',render:learn},
  {id:'play',label:'Playground',title:'Can the sampler flip the logits?',intro:'Keep raw scores fixed and change how often each candidate appears in training. Predict what happens at serving.',render:play},
  {id:'practice',label:'Practice',title:'Explain the training objective',intro:'Use two minutes to explain the sampling problem and three to sketch the batch and serving paths.'}
]};
