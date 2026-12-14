import {recall} from './recall.js';
import {initial, predict, play, fixed, percent} from './play.js';

const source = 'https://arxiv.org/pdf/1703.04247v1';
const steps = [
  ['One row per impression', 'Take a diner, a dish and a time slot. Each field selects one category. In a one-hot encoding, each selected feature has value 1 and every other feature is zero.', 'Three active entries in a much wider sparse vector.'],
  ['Look up each feature once', 'Each active feature supplies a scalar weight for the linear term and a vector of k learned numbers. Both branches use the same vectors. Only the FM needs the linear weights.', 'Three weights and three vectors of length two in this example.'],
  ['Score the pairs', 'Multiply matching coordinates of two vectors and sum the products. Repeat for each unique pair. Add the three dot products and the three scalar weights.', 'One scalar captures individual effects and pair interactions.'],
  ['Learn a joint pattern', 'Concatenate the vectors in field order. A multilayer perceptron can use all three fields together. For example, a particular diner might prefer noodles specifically in the evening.', 'Six inputs in the toy model, one scalar output.'],
  ['Combine the evidence', 'Add the FM and deep scores to produce one logit. A positive contribution from either branch can offset a negative contribution from the other.', 'The logit can be any real number.'],
  ['Estimate a click', 'Apply a sigmoid to the combined logit. Repeat for every dish in the shortlist and sort by predicted probability if clicks are the objective.', 'The probability is between zero and one.']
];

function learn(root) {
  const {pairs, linear, fm, deep, logit, probability} = predict(initial.diner, initial.time);
  const fork = flip => `<svg aria-hidden="true" class="${flip ? 'flip' : ''}" viewBox="0 0 100 24" preserveAspectRatio="none">
    <path d="M50 0V12H24V24M50 12H76V24" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="2"/></svg>`;
  root.innerHTML = `<section class="walkthrough deepfm">
    <h2>1. Follow one impression</h2>
    <p>A diner sees chili noodles at dinner. Will they click? Begin with the three fields and follow the two paths to one prediction. Select any block to inspect its inputs and output.</p>
    <div class="board">
      <div class="network">
        <button>Fields</button><i></i><button class="lookup">Weights &amp; shared vectors</button>
        ${fork(false)}
        <div><button class="cross">FM</button><button class="deep">Deep network</button></div>
        ${fork(true)}
        <button>Add scores</button><i></i><button class="score">Click probability</button>
      </div>
      <div class="note" aria-live="polite"><small></small><h2></h2><p></p><p></p><button></button></div>
    </div>
    <p class="cite">Adapted from <a href="${source}#page=2">Guo et al. · PDF p. 2, Fig. 1 and Eq. 1</a>. The lookup groups the linear weights and embeddings. The dish and numbers are illustrative.</p>
    <h2>2. Why factorize a pair?</h2>
    <p>A linear model can learn that this diner clicks often and that noodles are popular. But its noodle coefficient adds the same amount to every diner’s logit. We want the noodle effect to depend on the diner.</p>
    <p>One approach stores a separate weight for each diner–dish pair. A pair that never appeared together gets no direct training signal. A factorization machine (FM) instead builds that weight from two vectors. The diner vector learns from other dishes and the noodle vector from other diners. Their dot product can score a first encounter.</p>
    <p>For d possible features, the vector table has d × k entries. Small k saves space but ties the pair weights together. Changing the diner vector affects many dishes. A brand-new dish ID still needs a fallback, such as a cuisine feature or an unknown-ID embedding.</p>
    <h2>3. Compute the FM score</h2>
    <div class="worked">
      <strong>FM = Σᵢ wᵢ xᵢ + Σᵢ&lt;ⱼ (vᵢ · vⱼ) xᵢ xⱼ</strong>
      <p>Each feature value xᵢ scales its weight wᵢ and embedding vᵢ. Here all active values equal one. Take the diner [0.5, 0.2], noodles [0.6, 0.4] and dinner [0.2, 0.5]. Count each pair once.</p>
      <ol>
        <li><b>Diner × noodles.</b> 0.5 × 0.6 + 0.2 × 0.4 = ${fixed(pairs[0])}.</li>
        <li><b>Diner × dinner.</b> 0.5 × 0.2 + 0.2 × 0.5 = ${fixed(pairs[1])}.</li>
        <li><b>Noodles × dinner.</b> 0.6 × 0.2 + 0.4 × 0.5 = ${fixed(pairs[2])}.</li>
      </ol>
      <p>The weights sum to −0.5 − 0.7 − 0.4 = ${fixed(linear)}. The pairs add 0.90. The FM contributes <b>${fixed(fm)}</b>.</p>
      <a href="${source}#page=3">PDF p. 3 · Eq. 2 ↗</a>
    </div>
    <h2>4. What does the deep path add?</h2>
    <p>Imagine the diner and noodles go well together only at dinner. A fixed diner–noodles term cannot switch itself on at dinner. A nonlinear unit can respond to the three fields jointly.</p>
    <p>Concatenating m field vectors of length k gives m × k inputs. Here that is [0.5, 0.2, 0.6, 0.4, 0.2, 0.5]. Our miniature network uses one ReLU unit with weights [1, 0, 1, 0, 0, 1], bias −1.4 and a unit output weight. It adds three coordinates and clips negative results to zero.</p>
    <p><b>Deep score</b> = max(0, 0.5 + 0.6 + 0.5 − 1.4) = ${fixed(deep)}. Add this to the FM score to get ${fixed(logit)}. The final sigmoid gives <b>${percent(probability)}</b> click probability. We use a linear deep readout before the combined sigmoid in Eq. 1. <a href="${source}#page=3">PDF p. 3 · Fig. 4 and Eqs. 3–4</a>.</p>
    <h2>5. Why share the embeddings?</h2>
    <p>Train on impressions with a binary click loss. Gradients reach the same embedding through its pairwise products and through the deep network. A single update to the diner vector can change both scores. Sharing saves a second table, though competing gradients may favor different representations. <a href="${source}#page=4">PDF p. 4 · §2.2, Wide &amp; Deep comparison</a>.</p>
    <p>DeepFM pools its explicit pairs into one number. <a href="#dcn-v2/learn">DCNv2</a> keeps a vector and can build higher-degree terms by stacking cross layers. Compare them with FM alone and a deep-only model on later impressions. Check log loss on rare pairs, calibration and p95 serving latency before testing click lift with an order-rate guardrail.</p>
    <details><summary>Can we avoid enumerating every pair?</summary>
      <p>For each embedding coordinate, square the sum of its active values. This counts every self-product once and every distinct pair twice. Subtract the sum of squares and halve the remainder. Sum across coordinates. For our example, we get (1.3² − 0.65) / 2 = 0.52 for the first coordinate and (1.1² − 0.45) / 2 = 0.38 for the second. The total is 0.90 with O(mk) work. This follows by expanding Eq. 2 for one active category per field.</p>
    </details>
    <h2>Explain it to a colleague</h2>
    <p>Draw both paths from a single embedding table. Explain how a first encounter can get a score, then replace the three fields with a shopper, a shoe and a sale event. Which effect would you expect to need all three fields?</p>
  </section>`;
  const nodes = [...root.querySelectorAll('.network button')];
  const [counter, heading, body, output, next] = root.querySelector('.note').children;
  function show(index) {
    nodes.forEach((node,i) => node.setAttribute('aria-pressed',String(i===index)));
    counter.textContent = (index+1)+' / '+nodes.length+' · '+nodes[index].textContent;
    [heading.textContent, body.textContent, output.textContent] = steps[index];
    next.textContent = index === nodes.length-1 ? 'Restart trace ↺' : 'Next · '+nodes[index+1].textContent+' →';
    next.onclick = () => show((index+1)%nodes.length);
  }
  nodes.forEach((node,i) => node.onclick = () => show(i));
  show(0);
}

export default {
  id:'deepfm', title:'DeepFM', source, recall,
  stages:[
    {id:'learn', label:'Learn', title:'How DeepFM predicts a click', intro:'DeepFM combines a factorization machine with a deep neural network. Both read the same feature embeddings. One scores pairs explicitly, the other learns nonlinear combinations. Their scores add up before a sigmoid turns the result into a click probability.', render:learn},
    {id:'play', label:'Playground', title:'One edit, two paths', intro:'Predict what happens to the FM and deep scores when you lower the diner’s first coordinate. Keep the time vector fixed to isolate the effect.', render:play},
    {id:'practice', label:'Practice', title:'Explain DeepFM from memory', intro:'Take two minutes to explain the model and three to draw it. Label the shared vectors, linear weights, pair products and combined score.'}
  ]
};
