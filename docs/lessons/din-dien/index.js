import {interest, pair, percent, play} from './play.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/1706.06978';
const dien = 'https://arxiv.org/pdf/1809.03672';
const steps = [
  ['Two clicks, one candidate','Embed pizza and tea in chronological order. Embed the proposed meal separately. Only prior behavior is available at impression time.','Each candidate gets its own history summary.'],
  ['DIN · Match events','A small network compares each event embedding with the candidate. A meal could strongly activate pizza and barely activate tea.','One scalar per event. DIN does not require the weights to sum to one.'],
  ['DIN · Pool a vector','Scale each historical embedding by its activation and sum. Matching multiple similar events can increase the magnitude of the result.','With no time or position features, reordering events leaves this sum unchanged.'],
  ['DIEN · Extract interests','A gated recurrent unit (GRU) reads the clicks in order. At each step its hidden state represents what the user might want after seeing that prefix.','This first pass can run before the candidate is known.'],
  ['DIEN · Evolve interests','Compare the candidate with each extracted state. Normalize these scores across time. Use them to modulate the update gates of a second GRU.','The final state depends on the candidate and the order of the updates.'],
  ['Score one candidate','Use the summary from the chosen architecture alongside candidate, user and context features. Dense layers predict a click logit, which yields a probability through a sigmoid.','DIN and DIEN are alternative rankers. Each has its own prediction head.']
];

function learn(root) {
  const s = interest();
  const fork = flip => `<svg class="${flip?'flip':''}" aria-hidden="true" viewBox="0 0 100 24" preserveAspectRatio="none"><path d="M50 0V12H24V24M50 12H76V24" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="2"/></svg>`;
  const block = (i,label,cls='') => `<button data-index="${i}" class="${cls}">${label}</button>`;
  root.innerHTML = `<section class="walkthrough interests">
    <h2>1. Should we show a meal or a drink?</h2>
    <p>A diner clicked pizza and then tea. A fixed average represents the same diner identically for every offer. Both models ask which parts of that history matter for this particular offer. Follow either column down to its own prediction.</p>
    <div class="board">
      <div class="network">
        ${block(0,'History + target','wide')}
        ${fork(false)}
        <div>${block(1,'DIN · Match','cross')}${block(3,'DIEN · Extract','deep')}</div>
        <div class="links"><i></i><i></i></div>
        <div>${block(2,'Weighted sum','cross')}${block(4,'AUGRU','deep')}</div>
        ${fork(true)}
        ${block(5,'Click head per model','wide score')}
      </div>
      <div class="note"><div aria-live="polite"></div><button></button></div>
    </div>
    <p class="cite">Alternative paths adapted from <a href="${source}#page=4">Zhou et al. · DIN, PDF p. 4, Fig. 2</a> and <a href="${dien}#page=3">Zhou et al. · DIEN, PDF pp. 3–5</a>. Candidate inputs to the DIEN evolution and both heads are implicit.</p>
    <h2>2. DIN changes the summary for every target</h2>
    <p>Write the history as T vectors eₜ of width d. A learned activation network takes each eₜ, the candidate q and interaction features, and returns a scalar aₜ. The weighted sum Σₜ aₜ eₜ has width d regardless of history length.</p>
    <div class="worked">
      <strong>Pizza [1, 0] · Tea [0, 1]</strong>
      <p>Let the coordinates stand for meals and drinks. For easy arithmetic, replace the activation network with aₜ = 2(q · eₜ). The candidate is q = [x, 1 − x].</p>
      <ol>
        <li>For a meal, x = 1. The activations are 2 and 0. The pooled vector is <b>${pair(s.pooled)}</b>.</li>
        <li>For a drink, x = 0. The weights reverse and we get [0, 2]. The same user can look very different to each candidate.</li>
        <li>Repeat the pizza click for the meal offer. The sum becomes [4, 0]. Normalizing across clicks would bound the first coordinate by 1. DIN leaves this intensity available to the head.</li>
      </ol>
      <a href="${source}#page=4">DIN · PDF pp. 4–5, Eq. 3</a>
    </div>
    <h2>3. DIEN learns what changed</h2>
    <p>Pizza followed by tea might signal a switch to drinks. The reverse order could suggest dinner. A permutation-invariant sum cannot tell these stories apart. DIEN first turns the T events into T ordered interest states hₜ. A GRU uses a reset gate to control what old information enters its proposal and an update gate to blend that proposal with its previous state.</p>
    <p>During training, an auxiliary classifier compares hₜ with the actual next click and a sampled alternative. This gives intermediate states a learning signal alongside the final click loss. The future click is a training label. Feeding it into hₜ would leak the answer. <a href="${dien}#page=4">DIEN · PDF p. 4, Eqs. 6–7</a></p>
    <h2>4. Let the candidate control how much to write</h2>
    <p>Compute one match logit hₜᵀWq per extracted state. W maps the candidate into the state space. Softmax over the T logits gives attention αₜ. In the second GRU, called AUGRU, multiply every coordinate of the learned update gate uₜ by αₜ. This preserves the gate’s per-coordinate preferences while limiting the influence of a weak match.</p>
    <div class="worked">
      <strong>New state = (1 − g) ⊙ old state + g ⊙ proposal</strong>
      <p>Here g = αₜ uₜ, and ⊙ multiplies corresponding entries. To isolate the update, supply match logits [x ln 3, (1 − x) ln 3] and fixed proposals [0.8, 0] and [0, 0.8]. We skip the extractor and the learned proposal calculation. Use a base gate of 0.8 for both coordinates.</p>
      <ol>
        <li><b>Match a meal.</b> At x = 1, exponentiating the logits gives [3, 1]. Divide by 4 to get ${pair(s.attention)}. The two effective gates are ${pair(s.updates)}.</li>
        <li><b>Write pizza.</b> Start at zero. Write 0.6 × [0.8, 0] to get ${pair(s.first)}.</li>
        <li><b>Write tea.</b> Keep 80% of the previous vector and add 20% of [0, 0.8]. The result is <b>${pair(s.evolved)}</b>.</li>
      </ol>
      <a href="${dien}#page=5">DIEN · PDF p. 5, Eqs. 8 and 11–12</a>
    </div>
    <h2>5. From interest to a click</h2>
    <p>Replace each dense prediction head with the illustrative rule sigmoid(q · summary − 0.4). DIN gives sigmoid(2 − 0.4) = ${percent(s.din)}. DIEN gives sigmoid(0.384 − 0.4) = ${percent(s.dien)}. These are untrained examples. Switch to a drink and the last DIEN update now gets a gate of 0.6, writing 0.48 into the drink coordinate.</p>
    <p>DIN can evaluate its event matches in parallel. DIEN can reuse extracted states across candidates, but each candidate still needs a sequential evolution pass. Compare both on a chronological split. Shuffle histories as a diagnostic, check log loss after category switches and measure p95 latency across shortlist sizes.</p>
    <h2>Explain it to a colleague</h2>
    <p>Draw both models and point to the first place the candidate is needed. Why does DIN preserve repeated clicks while DIEN can distinguish their order? Transfer the example to a shopper browsing running shoes and then formal shoes.</p>
  </section>`;
  const nodes = root.querySelectorAll('.network button');
  const next = root.querySelector('.note button');
  function show(index) {
    nodes.forEach(node=>node.setAttribute('aria-pressed',String(+node.dataset.index===index)));
    const [title,body,result] = steps[index];
    root.querySelector('.note div').innerHTML = `<small>${index+1} / ${steps.length}</small><h2>${title}</h2><p>${body}</p><p>${result}</p>`;
    next.textContent = index===steps.length-1 ? 'Restart trace ↺' : 'Next · '+steps[index+1][0]+' →';
    next.onclick=()=>show((index+1)%steps.length);
  }
  nodes.forEach(node=>node.onclick=()=>show(+node.dataset.index));
  show(0);
}

export default {
  id:'din-dien', title:'DIN & DIEN', source, recall,
  stages:[
    {id:'learn', label:'Learn', title:'How interests change with the candidate', intro:'The Deep Interest Network (DIN) pools the past clicks most relevant to an offer. The Deep Interest Evolution Network (DIEN) learns a sequence of interests and lets the offer guide their evolution. Both estimate click probability.', render:learn},
    {id:'play', label:'Playground', title:'Keep the diner, change the offer', intro:'Predict how replacing a meal with a drink changes each summary. Then vary the update gate to isolate the effect of memory.', render:play},
    {id:'practice', label:'Practice', title:'Explain DIN and DIEN from memory', intro:'Use two minutes to explain the rankers and three to sketch them. Label the auxiliary loss, the candidate inputs and the two different uses of attention.'}
  ]
};
