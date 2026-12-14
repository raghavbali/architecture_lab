import {play} from './play.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/2008.13535v2';
const blocks = {
  input:['Input · x₀','Build one row per candidate','Look up embeddings for categories like cuisine, then join them with numbers such as travel time. Keep this vector. Every cross layer will need the original values.'],
  cross:['Cross network','Make combinations explicit','For each feature, learn a weighted mix of the current values. Multiply that mix by the corresponding original feature, then add the current value back. A nearby restaurant can get an extra boost when it also matches your tastes.'],
  deep:['Deep network','Learn nonlinear patterns','Dense layers with nonlinear activations can learn patterns like a steep drop in orders beyond a delivery-time threshold. An MLP can learn interactions too. The cross network gives products a direct route to the score.'],
  join:['Concatenate','Keep both representations','Place the two output vectors side by side. The final linear layer learns how much to use from each branch. The stacked version skips this join.'],
  score:['Order probability','Score each candidate','Project to one number, then apply a sigmoid for this binary example. Sort the available dishes by the resulting estimate. The next exercise isolates the cross branch and uses a raw score.']
};
function learn(root) {
  root.innerHTML = `
  <section class="dcn">
    <div class="board">
      <div class="switch"><button>Parallel</button><button>Stacked</button></div>
      <div class="network"></div>
      <div class="note" aria-live="polite"></div>
    </div>
    <p class="cite">Adapted from <a target="_blank" rel="noopener" href="${source}#page=3">Wang et al., DCN V2, v2 · p. 3, Fig. 1<span></span></a>. Consecutive layers are grouped. The prediction target is illustrative.</p>
    <h2>Why multiply features?</h2>
    <p>A linear model gives closeness the same weight for every spice level. Add a spice × closeness term and the value of being nearby can change with the dish. DCNv2 learns many such combinations without an engineer listing every pair.</p>
    <details><summary>What changes from DCN to DCNv2?</summary>
    <p>Original DCN uses one shared scalar mix per layer to scale every input coordinate. V2 uses a matrix so each coordinate can use its own mix. One cross layer can produce pairs, two can produce triples. Adding the previous representation back keeps simpler terms available.</p>
    <p><b>Optional equation</b> · xₗ₊₁ = x₀ ⊙ (Wₗ xₗ + bₗ) + xₗ. The ⊙ symbol means multiply matching entries. Only at layer one is the residual x₀. <a href="${source}#page=3">Page 3, Eq. 1 and Fig. 2</a>.</p></details>
    <details><summary>How do you control cost?</summary><p>A full matrix for 512 features has 262,144 weights. Factor it through 32 dimensions and the two matrices have 32,768 weights combined. That saves compute but limits rank. A gated mixture can combine several specialised low-rank experts per example. Benchmark the extra work at serving batch size. <a href="${source}#page=4">Page 4, §3.5</a>.</p></details>
    <details><summary>How would you train and serve this ranker?</summary><p>For each displayed dish, record only features available at impression time. Label an order within a fixed window as positive. Wait for the window to close before using negatives. Train embeddings, both networks and the prediction head together with binary cross-entropy.</p><p>Evaluate on later traffic using NDCG@10 by request and check calibration. Logged impressions reflect the old ranking, so confirm order lift in a randomised test with latency and cancellations as guardrails.</p><p>Retrieve a shortlist first. Cache static item features, then compute user–item crosses at request time. A two-tower dot product buys fast retrieval but cannot directly use every joint feature in its independent encoders.</p></details>
    <details><summary>Transfer it to e-commerce</summary><p>Would a 15% discount matter equally to every shopper? Try crossing discount with historical coupon use. Compare against a model with the same inputs and only the deep branch. Check new shoppers separately because their history is sparse.</p></details>
  </section>`;
  const network = root.querySelector('.network');
  const modes = root.querySelectorAll('.switch button');
  const block = id=>`<button class="${id}" data-id="${id}">${blocks[id][0]}</button>`;
  const fork = flip=>`<svg aria-hidden="true" class="${flip?'flip':''}" viewBox="0 0 100 24" preserveAspectRatio="none"><path d="M50 0V12H24V24M50 12H76V24" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="2"/></svg>`;
  function draw(stacked) {
    modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===stacked)));
    root.querySelector('.cite span').textContent = stacked?'a':'b';
    network.innerHTML = stacked ? ['input','cross','deep','score'].map(block).join('<i></i>') :
      block('input')+fork(false)+'<div>'+block('cross')+block('deep')+'</div>'+fork(true)+block('join')+'<i></i>'+block('score');
    const nodes = network.querySelectorAll('button');
    function inspect(node) {
      nodes.forEach(b=>b.setAttribute('aria-pressed',String(b===node)));
      const [label,title,text] = blocks[node.dataset.id];
      root.querySelector('.note').innerHTML = `<small>${label}</small><h2>${title}</h2><p>${text}</p><p><b>${stacked?'Stacked':'Parallel'}</b> · ${stacked?'The deep network reads the crossed features.':'Both networks read the same input independently.'}</p>`;
    }
    nodes.forEach(b=>b.onclick=()=>inspect(b));
    inspect(nodes[1]);
  }
  modes.forEach((b,i)=>b.onclick=()=>draw(i));
  draw(0);
}
export default {
  id:'dcn-v2', title:'DCNv2', source, recall,
  stages:[
    {id:'learn',label:'Learn',title:'When features work together',intro:'Should a nearby dish get a bigger boost if it’s also spicy? Explore how a Deep & Cross Network learns combinations. Select a block to trace the prediction.',render:learn},
    {id:'play',label:'Playground',title:'Can you flip the ranking?',intro:'Predict what happens if you lower the spice level. Then move the sliders to see which part of the score changes fastest.',render:play},
    {id:'practice',label:'Practice',title:'Explain DCNv2 from memory',intro:'Use two minutes to explain the model and three to sketch both layouts in tldraw or on paper. Label the original input, the residual and the score.'}
  ]
};
