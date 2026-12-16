import {play, scoreDish} from './play.js';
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
  const example = scoreDish(0.8, 0.4);
  const pair = key => "[" + example[key].map(x => x.toFixed(2)).join(", ") + "]";
  root.innerHTML = `
  <section class="walkthrough dcn-v2">
    <h2>1. Follow one dish through the ranker</h2>
    <p>Imagine we have already retrieved 100 dishes. For each one, concatenate user and dish embeddings with numeric features into a vector x₀ of length d. We want one score per dish. Start at the top and select each block to follow the data.</p>
    <div class="board">
      <div class="switch"><button>Parallel</button><button>Stacked</button></div>
      <div class="network"></div>
      <div class="note" aria-live="polite"></div>
    </div>
    <p class="cite">Adapted from <a target="_blank" rel="noopener" href="${source}#page=3">Wang et al., DCN V2, v2 · p. 3, Fig. 1<span></span></a>. Consecutive layers are grouped. The prediction target is illustrative.</p>
    <h2>2. What does multiplication buy us?</h2>
    <p>For a diner who likes spicy food, suppose proximity matters more when the dish is spicy. Strip the input down to spice <b>s</b> and closeness <b>c</b>, both between 0 and 1. In a linear score a·s + b·c, moving any dish 0.1 closer adds exactly 0.1b. There is no way for spice to change that gain.</p>
    <p>Add <b>w·s·c</b>. Now the same move adds 0.1(b + w·s). The model can learn whether spice amplifies or dampens the effect of closeness. An MLP can approximate this too. A cross layer builds products directly, without requiring us to choose each pair by hand.</p>
    <h2>3. Open one cross layer</h2>
    <p>Each output coordinate keeps its current value and adds a product. One factor is always the corresponding original input. The other is a learned combination of the current layer’s values.</p>
    <div class="worked">
      <strong>xₗ₊₁ = xₗ + x₀ ⊙ (Wₗ xₗ + bₗ)</strong>
      <p>Start with chili noodles, x₀ = ${pair('input')}. We chose W = [[0, 1], [0.5, 0]] and zero bias for easy arithmetic. A trained model learns these weights.</p>
      <ol>
        <li><b>Mix.</b> Each row of the d × d matrix picks a combination. Here the first selects closeness and the second takes half the spice. We get ${pair('mixed')}.</li>
        <li><b>Multiply.</b> The ⊙ operator pairs matching entries. Multiply 0.8 × 0.4 and 0.4 × 0.4 to get ${pair('crossed')}. Both entries contain the product s·c with different weights.</li>
        <li><b>Add back.</b> Add the current vector xₗ, which equals x₀ on this first layer. The result is ${pair('output')}. Even if the product vanishes, the residual carries the existing features forward.</li>
      </ol>
      <p>For the playground, sum those two entries. That gives s + c + 1.5·s·c = <b>${example.score.toFixed(2)}</b>. This raw score isolates the cross layer. It can exceed 1.</p>
      <a href="${source}#page=3">PDF p. 3 · Eq. 1 and Fig. 2 ↗</a>
    </div>
    <h2>4. Why keep the original input?</h2>
    <p>On layer two, mix x₁, multiply by <b>x₀</b> again and add <b>x₁</b>. If a mixture contains spice × closeness and the original coordinate represents the diner’s spice preference, their product can express a three-way interaction. Each standard cross layer raises the maximum polynomial degree by one while the vector stays d entries wide.</p>
    <p>Original DCN scales every input coordinate by the same learned scalar mix. DCNv2 gives each coordinate its own row of W. That is why the noodles example can send closeness to one coordinate and half the spice to another. <a href="${source}#page=3">PDF p. 3 · §3.2</a></p>
    <h2>5. Turn the features into a prediction</h2>
    <p>In <b>parallel</b>, the MLP sees x₀ directly. Its h outputs can capture patterns such as a sharp drop beyond a delivery-time threshold. Join them with the d cross outputs. A learned linear head maps those d + h numbers to one logit, and a sigmoid converts it to an order probability.</p>
    <p>In <b>stacked</b> DCNv2, the MLP receives the crossed vector. It can apply nonlinearities to the products before the head scores its h outputs. Try both layouts against an MLP alone using identical features, time splits and a serving latency budget. <a href="${source}#page=3">PDF p. 3 · §§3.3–3.4</a></p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch the two paths from memory. Then explain why moving the noodles closer changes their score more than moving a milder dish the same distance. How do both matrix rows contribute? What would you lose by removing the cross branch?</p>
    <details><summary>How do you control cost?</summary><p>A full matrix for 512 features has 262,144 weights. Factor it through 32 dimensions and the two matrices have 32,768 weights combined. That saves compute but limits rank. A gated mixture can combine several specialised low-rank experts per example. Benchmark the extra work at serving batch size. <a href="${source}#page=4">PDF pp. 3–4, §3.5</a>.</p></details>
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
      const index = [...nodes].indexOf(node);
      const note = root.querySelector('.note');
      note.innerHTML = `<small>${index+1} / ${nodes.length} · ${label}</small><h2>${title}</h2><p>${text}</p><p><b>${stacked?'Stacked':'Parallel'}</b> · ${stacked?'The deep network reads the crossed features.':'Both networks read the same input independently.'}</p>`;
      const next = document.createElement('button');
      const target = nodes[(index+1)%nodes.length];
      next.textContent = index===nodes.length-1 ? 'Restart trace ↺' : 'Next · '+target.textContent+' →';
      next.onclick = () => { inspect(target); note.querySelector('button').focus({preventScroll:true}); };
      note.append(next);
    }
    nodes.forEach(b=>b.onclick=()=>inspect(b));
    inspect(nodes[0]);
  }
  modes.forEach((b,i)=>b.onclick=()=>draw(i));
  draw(0);
}
// The illustrative single-layer score is linear in spice at fixed closeness.
function illustrate(root) {
  const x = spice => 46 + 276 * spice;
  const y = score => 170 - score * 42;
  const lines = [0.8, 0.2].map((distance,i) => {
    const start = scoreDish(0,distance).score;
    const end = scoreDish(1,distance).score;
    return `<g fill="${i?'var(--muted)':'var(--teal)'}">
      <path d="M${x(0)} ${y(start)}L${x(1)} ${y(end)}" fill="none" stroke="${i?'var(--muted)':'var(--teal)'}" stroke-width="2"/>
      <circle cx="${x(1)}" cy="${y(end)}" r="3.5"/>
      <text x="334" y="${y(end)+5}">${i?'Far':'Near'} · ${end.toFixed(1)}</text>
    </g>`;
  });
  root.innerHTML = `<svg viewBox="0 0 432 216" role="img" aria-label="Toy cross-layer score versus spice from zero to one. At closeness 0.8 the score rises from 0.8 to 3.0. At closeness 0.2 it rises from 0.2 to 1.5.">
    <g fill="var(--muted)">
      <text x="46" y="21">Toy score</text>
      ${[0,1,2,3].map(n=>`<path d="M46 ${y(n)}H322" stroke="var(--line)"/><text x="24" y="${y(n)+5}">${n}</text>`).join('')}
      <text x="46" y="198">0</text><text x="322" y="198" text-anchor="end">1</text>
      <text x="184" y="198" text-anchor="middle">Spice</text>
    </g>
    ${lines.join('')}
  </svg>`;
}

export default {
  id:'dcn-v2', title:'DCNv2', source, recall,
  stages:[
    {id:'learn',illustrate,label:'Learn',title:'How DCNv2 ranks a dish',intro:'DCNv2 is a Deep & Cross Network. It combines a cross network that explicitly multiplies features with a deep neural network that learns nonlinear patterns. Together they predict how likely a user is to order each dish in our example.',render:learn},
    {id:'play',label:'Playground',title:'Can you flip the ranking?',intro:'Predict what happens if you lower the spice level. Then move the sliders to see which part of the score changes fastest.',render:play},
    {id:'practice',label:'Practice',title:'Explain DCNv2 from memory',intro:'Use two minutes to explain the model and three to sketch both layouts in tldraw or on paper. Label the original input, the residual and the score.'}
  ]
};
