import {trace, fixed, percent, play} from './play.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/1511.06939';
const bst = 'https://arxiv.org/pdf/1905.06874';
const ti = 'https://cseweb.ucsd.edu/~jmcauley/pdfs/wsdm20b.pdf';
const routes = {
  GRU4Rec:[
    ['Session clicks','Start a session','Read one clicked item at a time, for example as a one-hot vector over the catalog. Start with a zero hidden state.'],
    ['GRU update','Keep or rewrite','A reset gate controls how much of the old state helps form a new proposal. An update gate then blends the proposal into the state. Repeat for every click.'],
    ['Session state','Summarize the prefix','Keep one vector of hidden width h. The same items in another order can leave a different vector, even without timestamps.'],
    ['Next-item scores','Rank possible next clicks','Map the state to one preference score per item. During training, the next item in each session supplies the positive example. Reset state at a session boundary.']
  ],
  BST:[
    ['History + candidate','Include the offer','Build a row for each of the three clicks and one for the espresso offer. The candidate is known at scoring time. Its click outcome is hidden.'],
    ['Item and age features','Measure age at the request','Include item and category features with a position feature derived from the time between the request and each click. The offer has age zero.'],
    ['Self-attention + FFN','Contextualize the offer','The candidate row can attend to history and itself. Multi-head attention mixes positions, then a feed-forward network transforms features within each row.'],
    ['Click probability','Score this impression','Combine the transformed candidate row with other user, item and context features. Dense layers followed by a sigmoid predict the probability of clicking the offer.']
  ],
  TiSASRec:[
    ['Timed clicks','Compare pairs of events','Embed each item and build a matrix of time gaps between observed clicks. The next item is still unknown.'],
    ['Interval lookups','Encode distance in time','Scale and clip the gaps. Look up separate key and value embeddings for each interval, alongside embeddings for absolute sequence positions.'],
    ['Causal attention + FFN','Read a prefix','Each query can read its own row and earlier rows. A gap can change both which rows matter and what they contribute. A feed-forward network transforms each result.'],
    ['Next-item scores','Match the final state','Take the final prefix representation and dot it with each candidate item embedding to rank possible next items. The same prefix can serve many candidates.']
  ]
};

function learn(root) {
  const s = trace();
  root.innerHTML = `<section class="walkthrough sequences">
    <h2>1. One session, two prediction tasks</h2>
    <p>A shopper clicks coffee beans, a grinder and then tea. Without knowing the next click, we could rank every possible continuation. Alternatively, if we already intend to show an espresso offer, we could estimate the chance of a click on that impression. Switch models to see where espresso enters each computation.</p>
    <div class="board">
      <div class="routes">${Object.keys(routes).map(name=>'<button>'+name+'</button>').join('')}</div>
      <div class="network"></div>
      <div class="note"><div aria-live="polite"></div><button></button></div>
    </div>
    <p class="cite">Simplified paths from <a href="${source}#page=3">Hidasi et al. · GRU4Rec, PDF pp. 3–4</a>, <a href="${bst}#page=2">Chen et al. · BST, PDF pp. 2–3</a> and <a href="${ti}#page=4">Li et al. · TiSASRec, PDF pp. 3–5</a>. FFN means feed-forward network.</p>
    <h2>2. GRU4Rec remembers order</h2>
    <p>A simple average gives the same score for beans, grinder, tea as for tea, grinder, beans. A gated recurrent unit (GRU) updates its memory after each event. Its update gate z is a vector between zero and one, learned from the item and previous state. Each coordinate decides how much to replace.</p>
    <div class="worked">
      <strong>hₜ = (1 − zₜ) ⊙ hₜ₋₁ + zₜ ⊙ proposalₜ</strong>
      <p>Reduce the hidden state to one number. Supply fixed proposals [0.8, 0.4, −0.4] for beans, grinder and tea, skipping the learned reset and proposal functions. Let z = 0.5.</p>
      <ol>
        <li>Beans write half of 0.8 into an empty state, giving ${fixed(s.states[0])}.</li>
        <li>The grinder agrees with the current state, so the state stays at ${fixed(s.states[1])}.</li>
        <li>Tea pulls in the opposite direction. Half of 0.4 plus half of −0.4 gives ${fixed(s.h)}.</li>
      </ol>
      <p>With a unit output weight and no bias, espresso gets a raw preference score of ${fixed(s.h)}. Raise z to 1 and the last proposal wins. Pausing between clicks has no effect on this item-only model.</p>
      <a href="${source}#page=3">GRU4Rec · PDF p. 3, Eqs. 2–5 and §3.1</a>
    </div>
    <h2>3. BST asks about a specific offer</h2>
    <p>The Behavior Sequence Transformer (BST) includes the candidate as a row in the sequence. With n clicks, a head has an (n + 1) × (n + 1) score matrix. This lets the espresso row gather a different mix of history than a tea offer would. The position feature measures elapsed time at recommendation.</p>
    <div class="worked">
      <strong>Offer at minute 3 · clicks at 0, 1, 2</strong>
      <p>Take only the offer row of one scalar attention head. For illustration, choose query 1 and a key of −age × ln 2. Softmax exponentiates each score, so one additional minute halves its unnormalized weight. This decay is a teaching choice. BST learns its projections.</p>
      <ol>
        <li>The four ages are [3, 2, 1, 0]. The weights before normalization are [⅛, ¼, ½, 1]. Divide by their sum to get [1, 2, 4, 8] / 15.</li>
        <li>Reuse the three numbers as values and assign the offer value zero. The weighted sum is (0.8 + 0.8 − 1.6 + 0) / 15 = ${fixed(s.bst.output)}.</li>
        <li>Skip the other heads, remaining transformations and side features. Taking this sum as a logit gives sigmoid(0) = <b>${percent(s.click)}</b> for espresso.</li>
      </ol>
      <a href="${bst}#page=2">BST · PDF pp. 2–3, §§2.1–2.3</a>
    </div>
    <h2>4. TiSASRec compares times between clicks</h2>
    <p>Time Interval Aware Self-Attention for Sequential Recommendation (TiSASRec) uses an n × n interval matrix. Divide gaps by the user sequence’s shortest nonzero interval and clip large values. Separate interval embeddings modify the key and value for each pair. A gap can therefore affect the match and the content retrieved. Absolute positions still distinguish events with identical timestamps.</p>
    <div class="worked">
      <strong>Query at the third click · gaps [2, 1, 0]</strong>
      <p>For this single causal attention row, the shortest nonzero gap is one minute. Cap normalized gaps at 3. Use a scalar query of 1, zero content keys and zero position terms. Set the interval key to −gap × ln 2 and the interval value to 0.1 × gap. These handcrafted lookups replace learned tables.</p>
      <ol>
        <li>Exponentiating gives [¼, ½, 1], which normalizes to [1, 2, 4] / 7. There is no offer row.</li>
        <li>Add the interval values to [0.8, 0.4, −0.4] to get [1, 0.5, −0.4]. The mix is (1 + 1 − 1.6) / 7 ≈ ${fixed(s.ti.output)}.</li>
        <li>Use this mix directly as the final state, skipping the rest of the block. Dot it with a scalar espresso embedding of 1 to get a next-item score of <b>${fixed(s.ti.output)}</b>.</li>
      </ol>
      <a href="${ti}#page=3">TiSASRec · PDF pp. 3–4, Eqs. 1–2, 6–8 and 12</a>
    </div>
    <h2>5. Pick a model for the serving task</h2>
    <p>GRU4Rec can update a cached state once per new click. TiSASRec can reuse its history representation across items but full attention needs a quadratic number of pair scores. BST includes the candidate in the input, so budget for candidate-specific work on a shortlist.</p>
    <p>Evaluate GRU4Rec and TiSASRec on the next held-out event with the same candidate set and Recall@20. Evaluate BST on logged impressions with log loss and calibration. Split chronologically, use only gaps known at scoring time and compare latency across history lengths. A click probability and a raw next-item score cannot establish which system is better.</p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch where espresso enters each model. Stretch only the pause before tea. Which representations change? How would you adapt the evaluation if the next visit happens a month later?</p>
  </section>`;
  const tabs = root.querySelectorAll('.routes button');
  const network = root.querySelector('.network');
  const next = root.querySelector('.note button');
  function select(tab) {
    tabs.forEach(el=>el.setAttribute('aria-pressed',String(el===tab)));
    const steps = routes[tab.textContent];
    const colors = ['', 'cross', 'deep', 'score'];
    network.innerHTML = steps.map(([label],i)=>`<button class="${colors[i]}">${label}</button>`).join('<i></i>');
    const nodes = network.querySelectorAll('button');
    function show(i) {
      nodes.forEach((node,j)=>node.setAttribute('aria-pressed',String(i===j)));
      const [,title,text] = steps[i];
      root.querySelector('.note div').innerHTML = `<small>${tab.textContent} · ${i+1} / ${steps.length}</small><h2>${title}</h2><p>${text}</p>`;
      next.textContent = i===steps.length-1 ? 'Restart trace ↺' : 'Next · '+steps[i+1][0]+' →';
      next.onclick = ()=>show((i+1)%steps.length);
    }
    nodes.forEach((node,i)=>node.onclick=()=>show(i));
    show(0);
  }
  tabs.forEach(tab=>tab.onclick=()=>select(tab));
  select(tabs[0]);
}

export default {
  id:'sequence-models',title:'GRU4Rec, BST & TiSASRec',source,recall,
  stages:[
    {id:'learn',label:'Learn',title:'What does a pause between clicks mean?',intro:'GRU4Rec updates a recurrent state to predict the next item. BST uses a Transformer to score a known candidate in context. TiSASRec uses time gaps inside attention to predict the next item.',render:learn},
    {id:'play',label:'Playground',title:'Delay the tea click',intro:'Keep item order fixed. Predict which scores will change as the pause grows, and which one will stop changing at the clipping threshold.',render:play},
    {id:'practice',label:'Practice',title:'Explain three sequence models',intro:'Take two minutes to compare their prediction tasks and three to sketch the state update and two attention paths. Mark every input that depends on the clock.'}
  ]
};
