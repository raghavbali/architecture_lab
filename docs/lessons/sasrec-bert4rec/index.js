import {sas, bert, compare, fmt, play} from './play.js';
import {recall} from './recall.js';

const steps = [
  ['Order history', 'Add order to the embeddings', 'One item ID per event selects a learned vector. Add a learned position vector to each. For n positions and width d the result is n × d. A simple average would lose the distinction between tea followed by toast and the reverse.'],
  ['Shift target', 'SASRec trains on transitions', 'For the inputs tea, toast, rice, use the labels toast, rice, soup. The row at toast must predict rice even though rice is present one position later in the input.'],
  ['Hide item', 'BERT4Rec trains on gaps', 'Replace rice with a special mask token. Keep soup in this training sequence. The label at the masked position is the original rice ID.'],
  ['Causal attention', 'Block every path from the future', 'At the toast row, only tea and toast are legal keys. In every self-attention block, set scores for later keys to negative infinity before softmax. This also keeps earlier rows from carrying future information forward.'],
  ['Two-way attention', 'Read around the missing event', 'The mask row can read tea, toast, the mask itself and soup. Other rows can exchange information in both directions. The original rice token is absent from the input.'],
  ['Score after toast', 'Read the final observed row', 'At serving time the input ends at toast. Compare its final hidden vector with each candidate embedding by dot product and rank the scores.'],
  ['Score at mask', 'Append an empty slot', 'At serving time give the encoder tea, toast and a final mask. Transform the mask row and project it onto the item vocabulary. The top scores now estimate what might come next.']
];

function learn(root) {
  const rows = compare();
  const button = (i,cls) => `<button class="${cls}">${steps[i][0]}</button>`;
  const level = i => `<div>${button(i,'cross')}${button(i+1,'deep')}</div>`;
  const rails = '<div class="rails"><i></i><i></i></div>';
  root.innerHTML = `<section class="walkthrough sequential">
    <h2>1. Predict the third order</h2>
    <p>A diner orders tea, toast, rice and soup in that order. Suppose we want the model to predict rice. Can it use soup? Follow SASRec on the left and BERT4Rec on the right. The first two levels below the fork show training. The last shows serving.</p>
    <div class="board"><div class="network">
      ${button(0,'wide')}
      <svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0V12H24V24M50 12H76V24" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
      ${level(1)}${rails}${level(3)}${rails}${level(5)}
    </div><div class="note"><div aria-live="polite"></div><button></button></div></div>
    <p class="cite">Comparison based on <a href="${sas}#page=3">Kang and McAuley, SASRec · PDF pp. 3–5</a> and <a href="${bert}#page=5">Sun et al., BERT4Rec · PDF p. 5, §§3.6–3.7</a>. Each path represents a separate model.</p>
    <h2>2. Which mask changes the computation?</h2>
    <p>Both models stack <a href="#transformer/learn">self-attention</a> and position-wise feed-forward layers. In one head, an n × n matrix holds each query’s scores against the keys. Softmax normalizes each row and the resulting weights mix value vectors. Feed-forward layers then transform each row separately.</p>
    <p><b>SASRec masks connections.</b> At row t, set scores in columns j &gt; t to −∞. This lower-triangular visibility lets us train many next-item predictions in parallel. Without the restriction, the row at toast could simply read its answer from the row at rice.</p>
    <p><b>BERT4Rec masks item identities.</b> During training it hides some items and reconstructs them using the remaining context. The mask is a learned input embedding. It still participates in attention. At inference the mask goes at the end, so no later order is available. The authors also include training examples with just the last item masked. <a href="${bert}#page=5">PDF p. 5 · training and test</a></p>
    <h2>3. Can soup change the ranking?</h2>
    <div class="worked">
      <strong>h = sum of visible values / number visible</strong>
      <p>Isolate visibility. Give all allowed keys equal logits, so softmax assigns them equal weight. Choose one-dimensional values of −1 for tea and toast, 0 for the mask and +3 for soup. Our toy head scores rice with h and cake with −h.</p>
      <ol>
        <li><b>SASRec at toast.</b> (−1 − 1) / 2 = ${fmt(rows[0].score)}. Cake wins.</li>
        <li><b>BERT4Rec during reconstruction.</b> (−1 − 1 + 0 + 3) / 4 = ${fmt(rows[1].score)}. Rice wins because soup contributes evidence.</li>
        <li><b>BERT4Rec at serving.</b> (−1 − 1 + 0) / 3 ≈ ${fmt(rows[2].score)}. Cake wins again. The mask still occupies a position.</li>
      </ol>
      <p>These are hand-picked scores. We omit learned projections, positional effects, residuals, normalization, feed-forward layers and the real prediction heads. The example isolates access to evidence and says nothing about which trained model wins.</p>
    </div>
    <h2>4. What receives a gradient?</h2>
    <p>For SASRec, a hidden row of width d scores an item via a dot product with its d-dimensional embedding. The paper uses binary cross-entropy for the next observed item and a sampled negative. Each valid transition contributes a prediction loss. <a href="${sas}#page=4">PDF pp. 4–5 · Prediction Layer and Network Training</a></p>
    <p>BERT4Rec transforms each masked row, then uses a vocabulary projection with shared item embeddings and a bias. It minimizes the negative log probability of the hidden items under softmax. Only selected positions contribute direct labels, but visible item embeddings also receive gradients through attention. <a href="${bert}#page=4">PDF pp. 4–5 · output and Cloze objective</a></p>
    <h2>5. Evaluate at the decision time</h2>
    <p>Set a training cutoff. Replay later orders one at a time, keeping only history and eligible items available before each order. Compare Recall@20, NDCG@20 and p95 latency against a recent-popularity baseline. Use the same candidate pool, history length and repeat-order policy. Report short histories separately.</p>
    <p>A random interior gap measures reconstruction. Using its right context for a next-order benchmark leaks future events. As a diagnostic, freeze the model and edit all events after the prediction cutoff. Neither serving ranking should move.</p>
    <h2>Explain it to a colleague</h2>
    <p>Draw both attention grids. Shade the legal keys, circle the row used for scoring and write its label. Now replace orders with fashion clicks. How would a delayed click log affect your replay?</p>
  </section>`;
  const nodes = [...root.querySelectorAll('.network button')];
  const next = root.querySelector('.note button');
  function select(index) {
    const [label,title,text] = steps[index];
    nodes.forEach((node,i)=>node.setAttribute('aria-pressed',String(i===index)));
    root.querySelector('.note div').innerHTML = `<small>${index+1} / ${steps.length} · ${label}</small><h2>${title}</h2><p>${text}</p>`;
    next.textContent = index===steps.length-1 ? 'Restart trace ↺' : 'Next · '+steps[index+1][0]+' →';
    next.onclick = () => select((index+1)%steps.length);
  }
  nodes.forEach((node,i)=>node.onclick=()=>select(i));
  select(0);
}

export default {
  id:'sasrec-bert4rec',title:'SASRec vs BERT4Rec',source:sas,recall,
  stages:[
    {id:'learn',label:'Learn',title:'Which orders can the model see?',intro:'SASRec and BERT4Rec turn ordered item histories into ranked recommendations. SASRec predicts the next item from a prefix. BERT4Rec learns to reconstruct hidden items, then fills a final blank to recommend the next one.',render:learn},
    {id:'play',label:'Playground',title:'Change a future order',intro:'Which of the three rankings should change when a later event changes? Trace the difference between training and serving.',render:play},
    {id:'practice',label:'Practice',title:'Explain both masks from memory',intro:'Use two minutes to explain the objectives and three to draw the training and serving inputs. Mark every possible path from a future item.'}
  ]
};
